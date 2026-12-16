import { NextRequest } from "next/server";
import { z } from "zod";
import { auth, mail, verify } from "@/lib/auth";
import { Problem, ensure, local, limit, reserve, day } from "@/lib/db";
import {
  event,
  studio,
  update,
  version,
  schedule,
  transition,
  purge,
  paid,
} from "@/lib/projects";
import { cancelCheckout, checkout, ready, webhook } from "@/lib/commerce";
import { ticket, complete, localUpload } from "@/lib/uploads";
import { draftSchema, requirements, validate } from "@/lib/timeline";
import { origin, campaigns } from "@/lib/catalog";
import { generate } from "@/lib/ai";
import { extra } from "@/lib/extra";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ action: string }> };
function originCheck(req: NextRequest) {
  const source = req.headers.get("origin"),
    host = req.headers.get("host");
  ensure(
    local
      ? !!host &&
          /^(127\.0\.0\.1|localhost):\d+$/.test(host) &&
          source === "http://" + host
      : source === origin && origin.startsWith("https://"),
  );
}
const scope = (v: unknown) =>
  v === "gift" ? "gift" : v === "invite" ? "invite" : "owner";
export async function PUT(req: NextRequest, { params }: Ctx) {
  try {
    originCheck(req);
    ensure((await params).action === "upload");
    const { s, p } = await auth(scope(req.headers.get("X-Scope")));
    await localUpload(p, s, req.headers.get("X-Upload") || "", req);
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Upload interrupted. Try the file again." },
      { status: 400 },
    );
  }
}
async function handle(req: NextRequest, action: string) {
  if (action === "webhook") {
    try {
      await webhook(
        await req.text(),
        req.headers.get("stripe-signature") || "",
      );
    } catch (e) {
      if (e instanceof Problem) throw e;
      throw new Problem("Event rejected.");
    }
    return { received: true };
  }
  originCheck(req);
  ensure(
    req.headers.get("content-type")?.startsWith("application/json") &&
      Number(req.headers.get("content-length") || 0) < 180000,
    "Invalid request.",
    400,
  );
  const b = z.record(z.string(), z.unknown()).parse(await req.json());
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const id = str(b.id);
  const ip = local
    ? "loopback"
    : req.headers.get("x-vercel-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      "unknown";
  if (action !== "state") await limit("api" + ip, local ? 1000 : 240);
  const campaign = campaigns.includes(str(b.campaign)) ? str(b.campaign) : "";
  if (action === "event") {
    if (
      b.consent === true &&
      [
        "public_visit",
        "sample_play",
        "start",
        "preview_ready",
        "preview_played",
        "technical_failure",
      ].includes(str(b.name))
    ) {
      const paths = [
        "/",
        "/60th-birthday-video",
        "/birthday-video-maker",
        "/examples/the-long-way-home",
        "/pricing",
        "/privacy",
        "/tools/birthday-video-planner",
        "/help",
        "/guides/what-to-say-in-a-birthday-video",
      ];
      await event(
        { consent: true, demo: b.demo === true, campaign },
        str(b.name),
        {
          ms:
            typeof b.ms === "number"
              ? Math.max(0, Math.min(3600000, Math.round(b.ms)))
              : undefined,
          path: paths.includes(str(b.path)) ? str(b.path) : undefined,
        },
      );
    }
    return {};
  }
  if (action === "verify") {
    await limit("verify" + ip, 20);
    await verify(str(b.secret), str(b.otp));
    return {};
  }
  if (action === "open") {
    await limit("grant" + ip, 15);
    return extra(action, b);
  }
  if (action === "consent") {
    const session = await auth().catch(() => null);
    if (session)
      await update(
        session.p.id,
        (p) => {
          p.consent = b.yes === true;
          if (!p.consent) p.campaign = "";
        },
        session.s,
      );
    return {};
  }
  const sc = scope(b.scope);
  const { s, p } = await auth(sc, action === "state");
  if (action === "ticket") return ticket(s, Number(b.bytes), b.rights === true);
  if (action === "complete") return complete(p, s, id);
  if (sc !== "owner") return extra(action, b, p, s);
  const mutate = <R>(fn: (project: typeof p) => R) => update(p.id, fn, s);
  switch (action) {
    case "state": {
      if (!p.revision && !p.assets.length) {
        await limit("new" + ip, local ? 120 : 25, day);
        p.consent = b.consent === true;
        p.campaign = p.consent ? campaign : "";
        p.demo = b.demo === true;
        await mutate((v) => {
          v.consent = p.consent;
          v.campaign = p.campaign;
          v.demo = p.demo;
        });
      }
      return studio(p);
    }
    case "demo":
      return mutate((p) => {
        p.demo = true;
        return {};
      });
    case "ai":
      return generate(p, s, b);
    case "save": {
      const d = draftSchema.parse(b.draft);
      const updated = await mutate((v) => {
        ensure(
          v.revision === b.revision,
          "This draft has changed in another tab. Reload before editing.",
          409,
        );
        ensure(
          validate(d, v.assets, v.draft, str(b.unlock)),
          "Check your photos, recording length and locked scenes.",
          422,
        );
        if (v.draft.scenes.length)
          v.history = [...v.history.slice(-14), v.draft];
        v.draft = d;
        v.revision++;
        return v;
      });
      if (d.scenes.some((a, i) => a.approved && !p.draft.scenes[i]?.approved))
        await event(updated, "chapter_approved");
      return studio(updated);
    }
    case "undo":
      return mutate((p) => {
        const last = p.history.pop();
        ensure(last, "Nothing to undo.", 409);
        p.draft = last;
        p.revision++;
        return studio(p);
      });
    case "preview": {
      ensure(
        p.draft.scenes.length && p.rights && p.draft.name,
        "Add a name and photo first.",
        422,
      );
      const kind = b.full === true ? "proof" : "opening";
      if (kind === "proof")
        ensure(
          p.kept && requirements(p.draft).length === 0,
          requirements(p.draft)[0] || "Keep your opening first.",
          422,
        );
      const hash = version(p.draft, kind === "opening");
      if (!p.jobs.find((j) => j.hash === hash && j.kind === kind))
        await reserve(Number(process.env.PREVIEW_RESERVE_CENTS));
      return mutate((p) => {
        ensure(hash === version(p.draft, kind === "opening"));
        return { id: schedule(p, kind).id };
      });
    }
    case "played":
      return mutate((p) => {
        ensure(p.draft.scenes.length);
        p.previewed = Date.now();
        return {};
      });
    case "keep":
      return mutate((p) => {
        ensure(
          p.previewed && p.draft.scenes[0]?.line,
          "Play your opening and check its caption first.",
          422,
        );
        p.kept = true;
        return studio(p);
      });
    case "mail":
      return mail(p, str(b.email), b.recover === true);
    case "reviewed":
      return mutate((p) => {
        const j = p.jobs.find(
          (j) =>
            j.id === id &&
            j.kind === "proof" &&
            j.status === "ready" &&
            j.hash === version(p.draft),
        );
        ensure(j && p.email);
        j.reviewedAt = Date.now();
        return {};
      });
    case "checkout":
      return checkout(s, str(b.hash));
    case "pay": {
      ensure(local);
      const order = p.orders.find((o) => o.id === id);
      ensure(order && order.status !== "expired");
      await transition(
        p.id,
        id,
        b.failed === true ? "failed" : "paid",
        order.amount,
        "usd",
      );
      return {};
    }
    case "cancel":
      await cancelCheckout(p, id);
      return {};
    case "retry": {
      if (p.jobs.find((j) => j.id === id)?.kind === "final") await ready();
      return mutate((p) => {
        const j = p.jobs.find((j) => j.id === id);
        ensure(
          j && j.status === "failed" && (!j.order || paid(p)?.id === j.order),
        );
        j.status = "queued";
        j.attempts = 0;
        j.done = 0;
        return studio(p);
      });
    }
    case "delete":
      ensure(b.confirm === true);
      await purge(p.id, s);
      return {};
    default:
      return extra(action, b, p, s);
  }
}
export async function POST(req: NextRequest, { params }: Ctx) {
  try {
    return Response.json(await handle(req, (await params).action), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    if (e instanceof Problem)
      return Response.json({ error: e.message }, { status: e.status });
    if (e instanceof z.ZodError || e instanceof SyntaxError)
      return Response.json(
        { error: "Check the form and shorten long lines to 160 characters." },
        { status: 422 },
      );
    return Response.json(
      {
        error:
          "The service is unavailable. Retry or return to your saved draft.",
      },
      { status: 503 },
    );
  }
}
