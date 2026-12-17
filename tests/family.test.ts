import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import encoder from "@ffmpeg-installer/ffmpeg";
import {
  fundingView,
  changeFunding,
  funded,
  hasFunding,
  pendingFunding,
} from "../lib/funding";
import {
  newOrder,
  settle,
  project,
  studio,
  version,
  allowedFile,
} from "../lib/projects";
import { append, validate, type Asset } from "../lib/timeline";
import { quote } from "../lib/pricing";
import { local, day } from "../lib/db";
import { extra } from "../lib/extra";
import { normalizeClip } from "../lib/clip-media";
import type { Session } from "../lib/model";

test(
  "sandbox pledges have browser scope, a hard balance cap, expiry, refunds and idempotent checkout",
  { skip: !local },
  () => {
    const p = project();
    const guest = (actor: string): Session => ({
      pid: p.id,
      scope: "invite",
      actor,
      epoch: p.epoch,
      until: Date.now() + day,
      grant: "room",
    });
    const a = guest("alice"),
      b = guest("ben"),
      c = guest("clara"),
      d = guest("danny");
    const owner: Session = { ...a, scope: "owner", actor: undefined };
    const flag = process.env.ENABLE_GROUP_GIFTING;
    try {
      delete process.env.ENABLE_GROUP_GIFTING;
      assert.throws(() => changeFunding(p, a, "reserve", 100));
      process.env.ENABLE_GROUP_GIFTING = "1";
      assert.throws(() => changeFunding(p, owner, "reserve", 100));
      assert.throws(() =>
        changeFunding(p, { ...a, scope: "gift" }, "reserve", 100),
      );
      assert.throws(() => changeFunding(p, a, "reserve", 1.5));
      assert.throws(() => changeFunding(p, a, "reserve", 6900));
      const firstContribution = quote(p.draft).amount - 1900;
      changeFunding(p, a, "reserve", firstContribution);
      changeFunding(p, a, "reserve", firstContribution);
      assert.equal(p.funds?.length, 1);
      assert.equal(fundingView(p, b).mine, undefined);
      assert.equal(fundingView(p, b).available, 1800);
      assert.throws(() => changeFunding(p, b, "reserve", 1801));
      assert.throws(() =>
        changeFunding(p, b, "confirm", undefined, p.funds![0].id),
      );
      changeFunding(p, b, "reserve", 1800);
      assert.ok(pendingFunding(p));
      assert.equal(funded(p), 0);
      changeFunding(p, b, "confirm", undefined);
      changeFunding(p, b, "confirm", undefined);
      assert.equal(funded(p), 1800);
      changeFunding(p, b, "refund", undefined);
      assert.equal(funded(p), 0);
      changeFunding(p, c, "reserve", 1250);
      p.funds!.at(-1)!.at -= 900001;
      assert.throws(() => changeFunding(p, c, "confirm", undefined));
      assert.equal(fundingView(p, c).mine?.state, "cancelled");
      changeFunding(p, a, "confirm", undefined);
      changeFunding(p, d, "reserve", 1500);
      const order = newOrder(p);
      assert.equal(order.amount, 1900);
      assert.equal(order.funded, firstContribution);
      assert.equal(newOrder(p).id, order.id);
      assert.throws(() => changeFunding(p, a, "refund", undefined));
      assert.equal(fundingView(p, d).mine?.state, "cancelled");
      assert.equal(settle(p, order.id, "paid", 1900, "usd"), true);
      assert.equal(settle(p, order.id, "paid", 1900, "usd"), false);
      assert.equal(p.jobs.length, 1);
      settle(p, order.id, "refunded", 1900, "usd");
      assert.equal(funded(p), 0);
      assert.equal(hasFunding(p), false);
      assert.equal(fundingView(p, a).mine?.state, "refunded");
    } finally {
      if (flag === undefined) delete process.env.ENABLE_GROUP_GIFTING;
      else process.env.ENABLE_GROUP_GIFTING = flag;
    }
  },
);
test("silent WebM camera recordings become short MP4 clips with an audio track", async () => {
  const webm = execFileSync(
    process.env.FFMPEG_PATH || encoder.path,
    [
      "-nostdin",
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      "color=c=orange:s=320x240:d=1",
      "-c:v",
      "libvpx",
      "-threads",
      "2",
      "-an",
      "-f",
      "webm",
      "pipe:1",
    ],
    { windowsHide: true, timeout: 10000 },
  );
  const clip = await normalizeClip(webm);
  assert.equal(clip.hasAudio,false);
  assert.equal(clip.video.toString("ascii", 4, 8), "ftyp");
  assert.ok(clip.seconds >= 0.9 && clip.seconds <= 1.15);
});
test("video inputs normalize to a decodable MP4 and stay distinct from photographs and voice", async () => {
  const clip = await normalizeClip(await readFile("public/long-way.mp4"));
  assert.equal(clip.seconds, 15);
  assert.equal(clip.hasAudio,true);
  assert.equal(clip.video.toString("ascii", 4, 8), "ftyp");
  await assert.rejects(() => normalizeClip(Buffer.from("invalid")));
  const p = project();
  const d = append(p.draft, "photo", "We danced.");
  const assets: Asset[] = [
    { id: "photo", kind: "photo", seconds: 0, format: "image/jpeg" },
    { id: "clip", kind: "video", seconds: 15, format: "video/mp4" },
  ];
  const locked = structuredClone(d);
  locked.scenes[0].locked = true;
  const previous = version(d);
  d.scenes[0].clip = "clip";
  assert.notEqual(version(d), previous);
  assert(validate(d, assets));
  assert(!validate(d, assets, locked));
  assets[1].guest = true;
  assert(!validate(d, assets));
  assets[1].guest = false;
  d.scenes[0].voice = "clip";
  d.scenes[0].audioLength = 5;
  assert(!validate(d, assets));
});
test("a gift sees only permitted cover, approved bonus media and consented epilogue of its own revision", async () => {
  const p = project();
  const a = (id: string, guest = false): Asset => ({
    id,
    guest,
    kind: "photo",
    format: "image/jpeg",
    seconds: 0,
    actor: guest ? "never-return" : undefined,
  });
  p.assets = [
    a("cover"),
    a("not-in-film"),
    a("pending", true),
    a("bonus", true),
    a("staged", true),
    { ...a("epilogue", true), kind: "video", format: "video/mp4" },
  ];
  p.draft = append(p.draft, "cover", "At the lake.");
  const order = newOrder(p);
  order.terms!.book = true;
  order.terms!.replies = true;
  order.terms!.offline = false;
  settle(p, order.id, "paid", order.amount, order.currency!);
  const job = p.jobs[0];
  job.status = "ready";
  job.output = "movie";
  const session: Session = {
    scope: "gift",
    grant: "g",
    pid: p.id,
    actor: "viewer",
    epoch: p.epoch,
    until: Date.now() + day,
  };
  p.grants.push({
    hash: "g",
    job: job.id,
    kind: "gift",
    message: "For you",
    cover: "cover",
    download: true,
    release: 0,
    expires: Date.now() + day,
  });
  p.queue = [
    {
      kind: "memory",
      state: "pending",
      text: "Pending",
      photo: "pending",
      id: "1",
      at: 1,
    },
    {
      kind: "memory",
      state: "bonus",
      text: "Hello",
      photo: "bonus",
      id: "2",
      at: 2,
    },
    {
      kind: "thanks",
      state: "bonus",
      text: "Thank you",
      clip: "epilogue",
      id: "3",
      at: 3,
      epilogue: false,
      giftJob: job.id,
    },
  ];
  assert.equal(allowedFile(p, session, "cover", false, true), "image/jpeg");
  assert.equal(allowedFile(p, session, "bonus", false, true), "image/jpeg");
  for (const id of ["pending", "staged", "not-in-film", "epilogue"])
    assert.throws(() => allowedFile(p, session, id, false, true));
  assert.throws(() => allowedFile(p, session, "cover", true, true));
  assert.throws(() => allowedFile(p, session, "cover", false));
  assert.throws(() =>
    allowedFile(p, { ...session, scope: "owner" }, "staged", false),
  );
  const state = JSON.stringify(studio(p));
  assert(!state.includes("staged"));
  assert(!state.includes("never-return"));
  p.queue[2].epilogue = true;
  assert.equal(allowedFile(p, session, "epilogue", false, true), "video/mp4");
  const gift = await extra("view", {}, p, session);
  assert(!JSON.stringify(gift).includes("Pending"));
  assert(!JSON.stringify(gift).includes("amount"));
  assert(JSON.stringify(gift).includes("Thank you"));
  p.queue[2].giftJob = "another-film";
  assert(
    !JSON.stringify(await extra("view", {}, p, session)).includes("Thank you"),
  );
  assert.throws(() => allowedFile(p, session, "epilogue", false, true));
  p.grants.length = 0;
  assert.throws(() => allowedFile(p, session, "cover", false, true));
});
