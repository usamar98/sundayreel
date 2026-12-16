import Stripe from "stripe";
import { origin, offers, brand, campaigns } from "./catalog";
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
import { requirements } from "./timeline";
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
export async function ready() {
  const beat = await get<{ at: number }>("system", "worker");
  ensure(
    beat && beat.at > Date.now() - 45000,
    "Rendering is offline. Your film is saved. Try again when the worker is available.",
    503,
  );
  if (!local) {
    stripe();
    ensure(
      origin.startsWith("https://") &&
        process.env.SUPABASE_PUBLISHABLE_KEY &&
        process.env.NEXT_PUBLIC_SUPPORT,
      "Delivery is being configured.",
      503,
    );
    const { error } = await bucket().list("", { limit: 1 });
    ensure(!error, "Storage is not ready.", 503);
  }
}
export async function checkout(s: Session, hash: string) {
  await ready();
  function verify(p: Project) {
    ensure(
      p.email &&
        p.rights &&
        p.kept &&
        version(p.draft) === hash &&
        !requirements(p.draft).length,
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
            exports.length <= offers[prev.tier].revisions &&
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
          client_reference_id: o.id,
          metadata: { order: o.id },
          payment_intent_data: { metadata: { order: o.id } },
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: "usd",
                unit_amount: o.amount,
                product_data: { name: brand + " · " + offers[o.tier].name },
              },
            },
          ],
          success_url: origin + "/studio#delivery",
          cancel_url: origin + "/studio#review",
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
  await transition(p.id, id, "expired", o.amount, "usd");
}
export async function metaPurchase(p: Project, o: Order) {
  const { META_TOKEN, META_PIXEL_ID, META_VERSION } = process.env;
  if (
    !live ||
    p.demo ||
    !p.consent ||
    !campaigns.includes(p.campaign) ||
    !p.email ||
    !o.paid ||
    !META_TOKEN ||
    !META_PIXEL_ID ||
    !META_VERSION ||
    process.env.ENABLE_META !== "1"
  )
    return;
  const res = await fetch(
    "https://graph.facebook.com/" +
      META_VERSION +
      "/" +
      META_PIXEL_ID +
      "/events",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + META_TOKEN,
      },
      signal: AbortSignal.timeout(6500),
      body: JSON.stringify({
        data: [
          {
            event_name: "Purchase",
            event_time: Math.floor(o.paid / 1000),
            event_id: o.event,
            action_source: "website",
            event_source_url: origin + "/60th-birthday-video",
            user_data: { em: [digest(p.email.trim().toLowerCase())] },
            custom_data: { currency: "USD", value: o.amount / 100 },
          },
        ],
      }),
    },
  );
  if (res.ok && (await res.json()).events_received === 1)
    await update(p.id, (v) => {
      v.orders.find((x) => x.id === o.id)!.metaSent = true;
    });
}
