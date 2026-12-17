import { hostedOrigin } from "./domain";
import { mailboxes } from "./contact";
import Stripe from "stripe";
import {
  proposedPricing,
  regionalPricing,
  quote,
  planName,
  orderTerms,
  brand,
} from "./catalog";
import {eligible,conversion} from "./measurement-server";
import { funded } from "./funding";
import { ensure, local, cloud, get, set, digest, reserve } from "./db";
import { bucket } from "./store";
import {
  event,
  live,
  newOrder,
  paid,
  schedule,
  transition,
  update,
  version,
} from "./projects";
import type { Order, Project, Session } from "./model";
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
export async function previewService() {
  if (local) return "ready";
  if (!(await workerOnline().catch(() => false))) return "offline";
  const cents = Number(process.env.PREVIEW_RESERVE_CENTS);
  return Number.isFinite(cents) &&
    cents > 0 &&
    Number(process.env.DAILY_CAP_CENTS) >= cents
    ? "ready"
    : "unconfigured";
}
export async function ready() {
  ensure(
    await workerOnline(),
    "Rendering is offline. Your film is saved. Try again when the worker is available.",
    503,
  );
  if (!local) {
    stripe();
    ensure(
      origin.startsWith("https://") &&
        process.env.SUPABASE_PUBLISHABLE_KEY &&
        mailboxes().support,
      "Delivery is being configured.",
      503,
    );
    const { error } = await bucket().list("", { limit: 1 });
    ensure(!error, "Storage is not ready.", 503);
  }
}
export async function checkout(
  s: Session,
  hash: string,
  locale = "en-US",
  expected?: unknown,
  returnOrigin = origin,
) {
  const de = locale === "de-DE" || locale === "de-AT";
  await ready();
  function verify(p: Project) {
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
    if (paid(p)) return;
    const existing = p.orders.find((o) => o.status === "pending");
    ensure(
      !live ||
        (!(existing ? existing.catalog === "2026" : proposedPricing) &&
          !p.demo),
      "This package is available in test checkout only.",
      409,
    );
    const q = existing ?? quote(p.draft);
    const amount = existing ? existing.amount : q.amount - funded(p);
    // A second family member could change the remaining amount while this
    // customer was reading the review. Never issue a different checkout.
    if (expected !== undefined || regionalPricing || funded(p) > 0) {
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
  }
  const existing = await update(
    s.pid,
    (p) => {
      verify(p);
      return p.orders.find(
        (o) => o.hash === hash && ["pending", "paid"].includes(o.status),
      );
    },
    s,
  );
  if (!existing) await reserve(Number(process.env.EXPORT_RESERVE_CENTS));
  const { p, o } = await update(
    s.pid,
    (p) => {
      verify(p);
      const prev = paid(p);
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
      return { p, o: newOrder(p) };
    },
    s,
  );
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
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: o.currency ?? "usd",
                unit_amount: o.amount,
                product_data: {
                  name:
                    brand +
                    " · " +
                    planName(orderTerms(o).name, de ? "de-DE" : "en-US"),
                },
              },
            },
          ],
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
  ensure(
    cs.id === p.orders.find((o) => o.id === id)?.session &&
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
  )
    await transition(
      p.id,
      id,
      e.type === "checkout.session.expired" ? "expired" : "failed",
      cs.amount_total!,
      cs.currency!,
    );
}
export async function cancelCheckout(p: Project, id: string) {
  const o = p.orders.find((o) => o.id === id && o.status === "pending");
  ensure(o);
  if (!local && o.session) await stripe().checkout.sessions.expire(o.session);
  await transition(p.id, id, "expired", o.amount, o.currency ?? "usd");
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
