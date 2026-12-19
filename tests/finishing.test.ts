import assert from "node:assert/strict";
import test from "node:test";
import type { Project, Session } from "../lib/model";

Object.assign(process.env, {
  REEL_MODE: "local", REEL_STAGE: "local",
  NEXT_PUBLIC_ORIGIN: "http://127.0.0.1:3210",
  REEL_DATA: "tmp/finishing-" + process.pid,
  TRIGGER_RENDER_CAP_CENTS: "19",
});
delete process.env.VERCEL;

async function buyer() {
  const { project, newOrder, settle, schedule } = await import("../lib/projects");
  const { set } = await import("../lib/db");
  const { append, fitPace } = await import("../lib/timeline");
  const { offers } = await import("../lib/pricing");
  const p = project();
  p.email = "buyer@example.test";
  p.rights = Date.now();
  p.kept = true;
  p.draft.name = "Ellie";
  p.draft.tier = "short";
  for (let i = 0; i < 5; i++) {
    const id = "paid-photo-" + i;
    p.draft = append(p.draft, id, "Our morning " + i);
    p.assets.push({ kind: "photo", id, format: "image/jpeg", seconds: 0 });
  }
  p.draft = fitPace(p.draft, offers.short)!;
  p.draft.scenes.at(-1)!.chapter = "Dedication";
  p.draft.scenes.forEach(s => s.approved = true);
  const proof = schedule(p, "proof");
  proof.status = "ready";
  proof.reviewedAt = Date.now();
  const o = newOrder(p);
  o.finishWithAI = true;
  settle(p, o.id, "paid", o.amount, o.currency!);
  assert.equal(p.jobs.length, 1);
  await set("project", p.id, p);
  await set("system", "worker", { at: Date.now() });
  const s: Session = { scope: "owner", epoch: p.epoch, pid: p.id, until: p.expires };
  return { p, s };
}

test("approved original remains exportable, even after edits, with idempotent owner-only delivery", async () => {
  const { p, s } = await buyer();
  const { exportOriginal } = await import("../lib/commerce");
  const { update } = await import("../lib/projects");
  const { get } = await import("../lib/db");
  await update(p.id, v => { v.draft.scenes[0].line = "Not yet approved"; });
  await assert.rejects(exportOriginal({ ...s, scope: "invite" }));
  await assert.rejects(exportOriginal({ ...s, epoch: 99 }));
  const a = await exportOriginal(s);
  assert.deepEqual(await exportOriginal(s), a);
  const saved = (await get<Project>("project", p.id))!;
  assert.equal(saved.jobs.length, 2);
  assert.equal(saved.jobs[1].snapshot.scenes[0].line, "Our morning 0");
  assert.equal(saved.jobs[1].order, p.orders[0].id);
  await update(p.id, v => { v.orders[0].status = "refunded"; });
  await assert.rejects(exportOriginal(s));
});

test("AI edit needs a fresh proof and becomes the first export with one order", async () => {
  const { p, s } = await buyer();
  const { checkout, exportOriginal } = await import("../lib/commerce");
  const { update, schedule, version } = await import("../lib/projects");
  const { get } = await import("../lib/db");
  const hash = await update(p.id, v => {
    v.draft.scenes[0].clip = "approved-clip";
    return version(v.draft);
  });
  await assert.rejects(checkout(s, hash), /Watch the final preview/);
  await update(p.id, v => {
    const proof = schedule(v, "proof");
    proof.status = "ready";
    proof.reviewedAt = Date.now();
  });
  await Promise.all([checkout(s, hash), checkout(s, hash)]);
  await assert.rejects(exportOriginal(s));
  const saved = (await get<Project>("project", p.id))!;
  assert.equal(saved.orders.length, 1);
  assert.equal(saved.jobs.filter(j => j.kind === "final").length, 1);
  assert.equal(saved.jobs.at(-1)!.snapshot.scenes[0].clip, "approved-clip");
});

test("finishing transfers the first export reservation at the budget boundary", async () => {
  const { holdRender, availableRenders } = await import("../lib/hosted-budget");
  await holdRender("film", "final", "original");
  await assert.rejects(holdRender("film", "final", "new"));
  await holdRender("film", "final", "new", "original");
  const fits = await availableRenders();
  assert.equal(fits("film", { kind: "final", hash: "new" }), true);
  assert.equal(fits("film", { kind: "final", hash: "original" }), false);
});

test("Director requires a single paid owner, approval of this cut and no second export", async () => {
  const { prepareDirector, acceptDirector } = await import("../lib/director");
  const { directorPlan } = await import("../lib/director-plan");
  const { references } = await import("../lib/director-bridge");
  const { get, set } = await import("../lib/db");
  const { advance, claimNext, cutFor, finish, nextJob } = await import("../lib/render-jobs");
  const { p, s } = await buyer();
  const body = {revision:p.revision,permission:true};
  const enabled = () => true;
  assert.throws(()=>prepareDirector(p,{...s,scope:"gift"},body,enabled));
  assert.throws(()=>prepareDirector({...p,orders:[]},s,body,enabled));
  assert.throws(()=>prepareDirector(p,s,{...body,permission:false},enabled));
  assert.throws(()=>prepareDirector(p,s,{...body,revision:-1},enabled));
  assert.throws(()=>prepareDirector(p,s,body,()=>false));
  const job=prepareDirector(p,s,body,enabled);
  assert.equal(job.director?.seconds,90);
  assert.equal(prepareDirector(p,s,body,enabled).id,job.id);
  assert.equal(nextJob(p),undefined);
  assert.equal(nextJob(p,true)?.id,job.id);
  const cut=cutFor(p,job);
  assert.equal(cut.directorSeconds,90);
  const refs=references(job).map(photo=>({photo,url:"https://example.invalid/"+photo}));
  const plan=directorPlan(cut.draft,refs,90);
  assert.equal(plan.script.length,5);
  assert.equal(plan.reference_images.length,5);
  assert.equal(plan.script[0].offset,0);
  assert.ok(plan.script[0].prompt.includes("Our morning 0"));
  assert.throws(()=>directorPlan(cut.draft,refs,180));
  await set("project",p.id,p);
  await assert.rejects(acceptDirector(s,job.id,true));
  const claim=await claimNext(p.id,enabled,true);
  assert.ok(claim);
  assert.equal(await claimNext(p.id,enabled,true),undefined);
  await advance(p.id,claim.key,job.total);
  await finish(p.id,claim.key,{output:"master",vtt:"captions"},500);
  const read=async()=>(await get<Project>("project",p.id))!;
  assert.ok(!(await read()).orders[0].delivered);
  await assert.rejects(acceptDirector(s,job.id,false));
  await assert.rejects(acceptDirector({...s,scope:"gift"},job.id,true));
  await Promise.all([acceptDirector(s,job.id,true),acceptDirector(s,job.id,true)]);
  const saved=await read();
  assert.equal(saved.orders.length,1);
  assert.ok(saved.orders[0].delivered);
  assert.equal(saved.jobs.length,2);
  const final=saved.jobs.find(j=>j.kind==="final")!;
  assert.equal(final.order,saved.orders[0].id);
  assert.equal(final.output,"master");
  assert.equal(final.id,job.id);
  assert.ok(final.reviewedAt);
});

test("lost Director sessions cannot silently spend twice or replace the storyboard", async () => {
  const { prepareDirector }=await import("../lib/director");
  const { get, set }=await import("../lib/db");
  const { claimNext }=await import("../lib/render-jobs");
  const { p, s }=await buyer();
  const enabled=()=>true;
  const body={permission:true,revision:p.revision};
  const job=prepareDirector(p,s,body,enabled);
  job.status="running";
  job.lease=1;
  job.attempts=1;
  job.director!.started=Date.now();
  await set("project",p.id,p);
  assert.equal(await claimNext(p.id,enabled,true),undefined);
  const failed=(await get<Project>("project",p.id))!;
  assert.equal(failed.jobs.at(-1)?.status,"failed");
  assert.throws(()=>prepareDirector(failed,s,body,enabled));
  const retry=prepareDirector(failed,s,{...body,retry:job.id},enabled);
  assert.equal(retry.id,job.id);
  assert.equal(retry.director!.started,undefined);
  retry.attempts=2;
  retry.status="failed";
  assert.throws(()=>prepareDirector(failed,s,{...body,retry:job.id},enabled));
});

test("Director covers all three runtimes with bounded references and every scene cue", async () => {
  const { directorPlan } = await import("../lib/director-plan");
  const { references } = await import("../lib/director-bridge");
  const { cutFor } = await import("../lib/render-jobs");
  const { append, empty, timeline } = await import("../lib/timeline");
  const { offers } = await import("../lib/pricing");
  const { project, schedule } = await import("../lib/projects");
  for (const tier of ["short", "family", "extended"] as const) {
    const seconds = offers[tier].from;
    const p = project();
    p.draft = empty();
    p.draft.tier = tier;
    for (let i = 0; i < offers[tier].max; i++) {
      const id = "fixture-" + i;
      p.assets.push({ id, kind:"photo", format:"image/jpeg", seconds:0 });
      p.draft = append(p.draft, id, "Line " + i);
      const n = offers[tier].max - 1;
      const at = (i: number) => Math.round(i * (seconds - 15) / n);
      if (i) p.draft.scenes[i].hold = at(i) - at(i - 1);
    }
    const job = schedule(p, "proof", p.draft, undefined, seconds);
    const cut = cutFor(p,job);
    const refs = references(job).map(photo => ({ photo, url:"https://example.invalid/" + photo }));
    const config = directorPlan(cut.draft, refs, seconds);
    assert.equal(refs.length,9);
    assert.equal(refs[0].photo,"fixture-0");
    assert.equal(refs.at(-1)?.photo,"fixture-" + (offers[tier].max - 1));
    assert.equal(cut.height,1080);
    assert.equal(cut.vertical, tier === "extended");
    assert.deepEqual(config.script.map(x=>x.offset), timeline(p.draft).map(x=>x.start));
  }
});
