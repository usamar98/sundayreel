import { hostedOrigin } from "./domain";
import { mailboxes } from "./contact";
import Stripe from "stripe";
import { quote, planName, orderTerms, brand, editionLocked } from "./catalog";
import { requireTestOwner } from "./admin-test";
import {eligible,conversion} from "./measurement-server";
import { funded } from "./funding";
import { ensure, local, cloud, get, set, digest, reserve, day, limit } from "./db";
import { bucket } from "./store";
import { cloudOnline } from "./worker-service";
import { freeWorkerMode } from "./hosted-policy";
import { filmToolsConfigured } from "./film-ai";
import { holdRender, releaseRender } from "./hosted-budget";
import {
  event,
  live,
  newOrder,
  entitledOrder,
  schedule,
  transition,
  update,
  version,
} from "./projects";
import type { Job, Order, Project, Session } from "./model";
import { projectRequirements } from "./timeline";
const origin = hostedOrigin(process.env);
function stripe() {
  const k = process.env.STRIPE_SECRET_KEY;
  ensure(
    cloud &&
      k &&
      (k.startsWith("sk_test_") || live) &&
      process.env.STRIPE_WEBHOOK_SECRET,
    "Checkout isn’t configured.",
    503,
  );
  return new Stripe(k);
}
async function workerOnline() {
  const beat = await get<{ at: number }>("system", "worker");
  return !!beat && beat.at > Date.now() - 45000;
}
// Do not spend the preview budget or queue a job no worker can pick up.
// Local development also supports running the worker manually with --once.
export async function previewService(admin = false) {
  if (local) return "ready";
  const hosted = await cloudOnline(admin).catch(() => false);
  if (hosted && (admin || freeWorkerMode())) return "ready";
  if (!hosted && !(await workerOnline().catch(() => false))) return "offline";
  const cents = Number(process.env.PREVIEW_RESERVE_CENTS);
  return Number.isFinite(cents) &&
    cents > 0 &&
    Number(process.env.DAILY_CAP_CENTS) >= cents
    ? "ready"
    : "unconfigured";
}
export async function reserveRender(
  kind: Job["kind"], admin: boolean, pid: string, hash: string, replaceFinal?: string,
) {
  const preview = kind !== "final";
  if (await cloudOnline(admin)) {
    if (admin)
      await limit("cloud-admin-" + (preview ? "preview" : "export"), preview ? 30 : 5, day);
    if (freeWorkerMode()) return holdRender(pid, kind, hash, replaceFinal);
    if (admin) return;
  }
  return reserve(Number(preview ? process.env.PREVIEW_RESERVE_CENTS : process.env.EXPORT_RESERVE_CENTS));
}
export async function ready(test = false) {
  ensure(
    (await cloudOnline(test)) || (await workerOnline()),
    "Rendering is offline. Your film is saved. Try again when the worker is available.",
    503,
  );
  if (!local) {
    if (!test) stripe();
    ensure(
      origin.startsWith("https://") &&
        process.env.SUPABASE_PUBLISHABLE_KEY &&
        (test || mailboxes().support),
      "Delivery is being configured.",
      503,
    );
    const { error } = await bucket().list("", { limit: 1 });
    ensure(!error, "Storage is not ready.", 503);
  }
}
// The buyer has already chosen the currency. Use the order snapshot even if
// the current catalog or exchange rate changes before the session is opened.
export function checkoutPricing(o: Order, de: boolean) {
  return {
    adaptive_pricing: { enabled: false },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: o.currency ?? "usd",
          unit_amount: o.amount,
          product_data: {
            name:
              brand + " · " + planName(orderTerms(o).name, de ? "de-DE" : "en-US"),
          },
        },
      },
    ],
  };
}
export async function checkout(
  s: Session,
  hash: string,
  locale = "en-US",
  expected?: unknown,
  returnOrigin = origin,
  test = false,
  finishWithAI = false,
) {
  const de = locale === "de-DE" || locale === "de-AT";
  ensure(s.scope === "owner" && !!s.verifiedAdmin === test);
  function verify(p: Project) {
    if (test) requireTestOwner(p, s);
    else ensure(!p.adminTest);
    ensure(
      p.email &&
        p.rights &&
        p.kept &&
        version(p.draft) === hash &&
        !projectRequirements(p).length,
      "Review the saved film and verify your recovery email.",
      409,
    );
    ensure(
      p.jobs.some(
        (j) =>
          j.kind === "proof" &&
          j.hash === hash &&
          j.status === "ready" &&
          j.reviewedAt,
      ),
      "Watch the final preview first.",
      409,
    );
    const completed = entitledOrder(p);
    if (completed) {
      ensure((completed.status === "test") === test);
      return;
    }
    const existing = p.orders.find((o) => o.status === "pending");
    if (finishWithAI && !existing)
      ensure(!test && !p.demo && live && filmToolsConfigured(),
        "AI finishing is unavailable. Continue with your reviewed film.", 409);
    if (test) ensure(!existing && !p.funds?.length);
    ensure(
      test || !live || (existing?.catalog !== "2026" && !p.demo),
      "This package is available in test checkout only.",
      409,
    );
    const q = existing ?? quote(p.draft);
    const amount = test ? 0 : existing ? existing.amount : q.amount - funded(p);
    // A second family member could change the remaining amount while this
    // customer was reading the review. Never issue a different checkout.
    ensure(
      !!expected &&
        typeof expected === "object" &&
        "amount" in expected &&
        "currency" in expected &&
        expected.amount === amount &&
        expected.currency === (q.currency ?? "usd"),
      "The balance has changed. Refresh your draft and review the price.",
      409,
    );
  }
  const needsExport = await update(
    s.pid,
    (p) => {
      verify(p);
      const prev = entitledOrder(p);
      if (prev) {
        const exports = p.jobs.filter((j) => j.order === prev.id);
        if (exports.some((j) => j.hash === hash)) return { reserve: false };
        ensure(
          exports.length <= orderTerms(prev).revisions &&
            exports.every((j) => j.status === "ready"),
          "No further revised export is available.",
          409,
        );
        if (prev.finishWithAI && !exports.length)
          return { reserve: true, replaceFinal: prev.hash };
      }
      // Recover an expired reservation when reopening a pending checkout.
      return { reserve: freeWorkerMode() || !p.orders.some((o) => o.hash === hash && editionLocked(o)) };
    },
    s,
  );
  await ready(test);
  if (needsExport.reserve) await reserveRender("final", test, s.pid, hash, needsExport.replaceFinal);
  const { p, o } = await update(
    s.pid,
    (p) => {
      verify(p);
      const prev = entitledOrder(p);
      if (prev) {
        ensure(
          prev.tier === p.draft.tier,
          "Keep the original edition for revisions.",
          409,
        );
        const exports = p.jobs.filter((j) => j.order === prev.id);
        if (!exports.some((j) => j.hash === hash)) {
          ensure(
            exports.length <= orderTerms(prev).revisions &&
              exports.every((j) => j.status === "ready"),
            "No further revised export is available.",
            409,
          );
          schedule(p, "final", p.draft, prev.id);
        }
        return { p, o: prev };
      }
      const pending = p.orders.some(o => o.status === "pending");
      const o = newOrder(p, test ? s : undefined);
      if (!pending && finishWithAI) o.finishWithAI = true;
      return { p, o };
    },
    s,
  );
  if (test) {
    ensure(p.adminTest && o.status === "test" && o.amount === 0);
    return { id: o.id, test: true };
  }
  if (o.status === "paid") return { id: o.id, paid: true };
  await set("orderRef", o.id, { pid: p.id });
  await event(p, "checkout", {}, o.event + "-checkout");
  if (local) return { id: o.id, local: true };
  const client = stripe();
  const session = o.session
    ? await client.checkout.sessions.retrieve(o.session)
    : await client.checkout.sessions.create(
        {
          mode: "payment",
          branding_settings: { display_name: brand },
          locale: de ? "de" : "en",
          client_reference_id: o.id,
          metadata: { order: o.id },
          payment_intent_data: { metadata: { order: o.id } },
          ...checkoutPricing(o, de),
          success_url: returnOrigin + (de ? "/de" : "") + "/studio#delivery",
          cancel_url: returnOrigin + (de ? "/de" : "") + "/studio#review",
        },
        { idempotencyKey: o.id },
      );
  await update(p.id, (p) => {
    p.orders.find((v) => v.id === o.id)!.session = session.id;
  });
  return { url: session.url, id: o.id };
}
// If AI is unavailable or the owner changes their mind, the exact paid,
// reviewed version can always be delivered without another checkout.
export async function exportOriginal(s: Session) {
  ensure(s.scope === "owner" && !s.verifiedAdmin);
  function original(p: Project) {
    const order = entitledOrder(p);
    ensure(!p.adminTest && p.rights && order?.status === "paid" && order.finishWithAI &&
      p.jobs.some(j => j.kind === "proof" && j.hash === order.hash && j.status === "ready" && j.reviewedAt));
    const final = p.jobs.find(j => j.order === order.id);
    ensure(!final || final.hash === order.hash, "The film is already in production.", 409);
    return { order, final };
  }
  const { order, final } = await update(s.pid, original, s);
  if (final) return { id: final.id };
  await ready();
  await reserveRender("final", false, s.pid, order.hash);
  return update(s.pid, p => {
    const { order } = original(p);
    return { id: schedule(p, "final", order.approval, order.id).id };
  }, s);
}
export function signedEvent(
  client: Stripe,
  body: string,
  signature: string,
  secret: string,
) {
  return client.webhooks.constructEvent(body, signature, secret);
}
export async function webhook(body: string, signature: string) {
  const client = stripe();
  let e: Stripe.Event;
  try {
    e = signedEvent(
      client,
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch {
    throw new Error("Invalid signature");
  }
  ensure(e.livemode === !!live);
  if (e.type === "charge.refunded") {
    const c = e.data.object,
      id = c.metadata.order;
    const ref =
      (await get<{ pid: string; id: string }>(
        "intent",
        digest(String(c.payment_intent)),
      )) || (await get<{ pid: string; id?: string }>("orderRef", id || "-"));
    if (ref && c.refunded)
      await transition(
        ref.pid,
        ref.id || id!,
        "refunded",
        c.amount,
        c.currency,
      );
    return;
  }
  if (
    e.type !== "checkout.session.completed" &&
    e.type !== "checkout.session.async_payment_succeeded" &&
    e.type !== "checkout.session.expired" &&
    e.type !== "checkout.session.async_payment_failed"
  )
    return;
  const cs = e.data.object,
    id = cs.metadata?.order;
  if (!id) return;
  const ref = await get<{ pid: string }>("orderRef", id);
  if (!ref) return;
  const p = await get<Project>("project", ref.pid);
  if (!p) return;
  const o = p.orders.find((order) => order.id === id);
  ensure(
    o && cs.id === o.session &&
      cs.client_reference_id === id &&
      cs.mode === "payment",
    "Checkout session not ready.",
    503,
  );
  if (cs.payment_status === "paid")
    await transition(
      p.id,
      id,
      "paid",
      cs.amount_total!,
      cs.currency!,
      String(cs.payment_intent),
    );
  else if (
    e.type === "checkout.session.expired" ||
    e.type === "checkout.session.async_payment_failed"
  ) {
    await transition(
      p.id,
      id,
      e.type === "checkout.session.expired" ? "expired" : "failed",
      cs.amount_total!,
      cs.currency!,
    );
    if (freeWorkerMode() && o.status === "pending")
      await releaseRender(p.id, "final", o.hash);
  }
}
export async function cancelCheckout(p: Project, id: string) {
  const o = p.orders.find((o) => o.id === id && o.status === "pending");
  ensure(o);
  if (!local && o.session) await stripe().checkout.sessions.expire(o.session);
  await transition(p.id, id, "expired", o.amount, o.currency ?? "usd");
  if (freeWorkerMode()) await releaseRender(p.id, "final", o.hash);
}
export function metaEvent(journey:string,o:Order){
 const item=conversion(o);
 return {
  event_name:item.name,event_time:Math.floor(o.paid!/1000),event_id:item.id,
  action_source:"website",event_source_url:origin+"/",
  // Use a consented anonymous browser key rather than email, name, or project ID.
  user_data:{external_id:[digest("meta:"+journey)]},
  custom_data:{currency:item.currency,value:item.value},
 };
}
export async function metaPurchase(p: Project, o: Order) {
 const {META_TOKEN,META_PIXEL_ID,META_VERSION}=process.env;
 if(!live||!eligible(p,o)||!META_TOKEN||!META_PIXEL_ID||!META_VERSION||
   !/^[0-9]{5,30}$/.test(META_PIXEL_ID)||!/^v\d+\.\d+$/.test(META_VERSION)||
   process.env.ENABLE_META!=="1"||process.env.VERIFIED_BRAND!=="1"||
   !origin.startsWith("https://")||o.metaSent||(o.metaNext??0)>Date.now())return;
 // Lease a single attempt across workers. Retrying an interrupted request reuses
 // the same opaque event ID as the optional public-browser receipt.
 const item=await update(p.id,v=>{
  const current=v.orders.find(x=>x.id===o.id);
  if(!current||current.metaSent||!eligible(v,current)||(current.metaNext??0)>Date.now())return;
  current.metaNext=Date.now()+300000;
  return metaEvent(v.journey!,current);
 });
 if(!item)return;
 const res=await fetch("https://graph.facebook.com/"+META_VERSION+"/"+META_PIXEL_ID+"/events",{
   method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+META_TOKEN},
   redirect:"error",signal:AbortSignal.timeout(6500),
   body:JSON.stringify({data:[item]})
 });
 if(res.ok&&(await res.json()).events_received===1)await update(p.id,v=>{
  const saved=v.orders.find(x=>x.id===o.id);
  if(saved)saved.metaSent=true;
 });
}
