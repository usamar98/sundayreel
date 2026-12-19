import { isLocale } from "@/lib/locales";
import { isDeepStrictEqual } from "node:util";
import { NextRequest, after } from "next/server";
import { hostedEnabled, wakeWorker, progressMotion } from "@/lib/worker-service";
import { freeWorkerMode } from "@/lib/hosted-policy";
import { filmToolsConfigured } from "@/lib/film-ai";
import { z } from "zod";
import { auth, mail, verify, requestTestLink, signOutTest } from "@/lib/auth";
import { requireTestOwner } from "@/lib/admin-test";
import { Problem, ensure, local, limit, day } from "@/lib/db";
import {
  event,
  studio,
  update,
  version,
  schedule,
  transition,
  purge,
  entitledOrder,
  ai,
} from "@/lib/projects";
import {
  cancelCheckout,
  exportOriginal,
  checkout,
  previewService,
  reserveRender,
  ready,
  webhook,
} from "@/lib/commerce";
import { ticket, complete, localUpload, uploadReceipt } from "@/lib/uploads";
import {
  draftSchema,
  projectRequirements,
  selectionAllowed,
  validate,
} from "@/lib/timeline";
import { hasFunding } from "@/lib/funding";
import { hostedOrigin, allowedDeployments } from "@/lib/domain";
import { isVisibleEvent } from "@/lib/measurement";
import {
  readConsent,
  saveConsent,
  publicPath,
  claimConversions,
} from "@/lib/measurement-server";
import { live } from "@/lib/projects";
import { generate } from "@/lib/ai";
import { prepareReading } from "@/lib/narration";
import { extra, grantBinding } from "@/lib/extra";
import { restoration } from "@/lib/restoration";
import { motionAction } from "@/lib/motion";
import { acceptDirector, queueDirector } from "@/lib/director";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ action: string }> };
import { trustedSite } from "@/lib/origins";
function originCheck(req: NextRequest) {
  ensure(
    trustedSite(
      req.headers.get("origin"),
      req.headers.get("host"),
      local,
      hostedOrigin(process.env),
      allowedDeployments(process.env),
    ),
    "Check the site address and reload this page.",
    403,
  );
}
const scope = (v: unknown) =>
  v === "gift" ? "gift" : v === "invite" ? "invite" : "owner";
export async function PUT(req: NextRequest, { params }: Ctx) {
  try {
    originCheck(req);
    ensure((await params).action === "upload");
    const { s, p } = await auth(
      scope(req.headers.get("X-Scope")),
      false,
      req.headers.get("x-reel-sample") || "",
    );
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
  const prefs = readConsent(req.headers, b);
  if (action === "event") {
    const name = str(b.name),
      path = publicPath(b.path);
    if (prefs.consent && path && isVisibleEvent(name)) {
      const device =
        b.device === "mobile" || b.device === "desktop" ? b.device : undefined;
      await event({ ...prefs, demo: false }, name, { path, device });
    }
    return {};
  }
  if (action === "conversions") {
    if (!live || !prefs.consent || !prefs.journey || !publicPath(b.path))
      return [];
    const session = await auth().catch(() => null);
    if (!session) return [];
    return update(
      session.p.id,
      (p) => claimConversions(p, prefs.journey),
      session.s,
    );
  }
  if (action === "verify") {
    await limit("verify" + ip, 20);
    return verify(str(b.secret), str(b.otp));
  }
  if (action === "admin-login") {
    await limit("admin-login:" + ip, 5, 600000);
    const locale = req.headers.get("x-reel-locale");
    return requestTestLink(str(b.email), isLocale(locale) ? locale : "en-US");
  }
  if (action === "admin-logout") {
    await signOutTest();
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
          saveConsent(p, readConsent(req.headers, { ...b, consent: b.yes }));
        },
        session.s,
      );
    return {};
  }
  const sc = scope(b.scope);
  const expected = sc === "owner" ? req.headers.get("x-reel-project") : null;
  const { s, p } = await auth(
    sc,
    action === "state" && expected === null,
    req.headers.get("x-reel-sample") || "",
    async (draft) => {
      await limit("new" + ip, local ? 1000 : 25, day);
      saveConsent(draft, prefs);
    },
  );
  ensure(
    expected === null || expected === p.id,
    "A different film is open in this browser. Copy your changes and reopen the original film before editing.",
    409,
  );
  if (sc !== "owner" && b.binding !== undefined)
    ensure(
      s.grant && b.binding === grantBinding(s.grant),
      "Open your private link again.",
      403,
    );
  if (action === "ticket")
    return ticket(s, Number(b.bytes), b.rights === true, b.clip === true);
  if (action === "upload-receipt") return uploadReceipt(p, s, id) ?? { pending: true };
  if (action === "complete") return complete(p, s, id);
  if (sc !== "owner") return extra(action, b, p, s);
  const mutate = <R>(fn: (project: typeof p) => R) => update(p.id, fn, s);
  switch (action) {
    case "state": {
      const current =
        typeof b.consent === "boolean" && p.consent !== prefs.consent
          ? await mutate((v) => {
              saveConsent(v, prefs);
              return v;
            })
          : p;
      if (!current.revision) await event(current, "start", {}, current.id);
      if (hostedEnabled() && current.motions?.some((m) =>
        (m.status === "queued" || m.status === "running") && m.lease <= Date.now()))
        after(() => progressMotion(current).catch(() => {}));
      return { ...studio(current), previewService: await previewService(!!current.adminTest) };
    }
    case "admin-ai":
      return mutate((v) => {
        requireTestOwner(v, s);
        ensure(typeof b.enabled === "boolean" && (!b.enabled || ai || filmToolsConfigured()));
        v.adminAI = b.enabled;
        return studio(v);
      });
    case "demo":
      return mutate((p) => {
        if (!p.adminTest) p.demo = true;
        return {};
      });
    case "restore":
      return restoration(p, s, b);
    case "motion": {
      const result = await motionAction(p, s, b);
      if (hostedEnabled() && b.operation === "animate") after(() => progressMotion().catch(() => {}));
      return result;
    }
    case "ai":
      return generate(p, s, b);
    case "narration":
      await limit("narration" + ip, local ? 500 : 120, 60000);
      return prepareReading(p, s, b);
    case "save": {
      const d = draftSchema.parse(b.draft);
      const updated = await mutate((v) => {
        // An interrupted response can hide a successful save. Acknowledge
        // only an exact retry of that revision, never a conflicting edit.
        if (
          typeof b.revision === "number" &&
          v.revision === b.revision + 1 &&
          isDeepStrictEqual(v.draft, d)
        )
          return v;
        ensure(
          v.revision === b.revision,
          "This draft has changed in another tab. Reload before editing.",
          409,
        );
        ensure(
          selectionAllowed(v, d, hasFunding(v)),
          "Cancel pending checkout or settle group contributions before changing your package or billing region.",
          409,
        );
        ensure(
          validate(d, v.assets, v.draft, str(b.unlock), [d.tier]),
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
        await event(
          updated,
          "chapter_approved",
          {},
          updated.id + "-" + updated.revision,
        );
      if (d.scenes.some((s) => s.line))
        await event(updated, "memory_added", {}, updated.id);
      return studio(updated);
    }
    case "undo":
      return mutate((p) => {
        const last = p.history.pop();
        ensure(last, "Nothing to undo.", 409);
        ensure(
          selectionAllowed(p, last, hasFunding(p)),
          "The previous draft has different purchase terms.",
          409,
        );
        p.draft = last;
        p.revision++;
        return studio(p);
      });
    case "director":
      return queueDirector(p,s,b);
    case "accept-director":
      return acceptDirector(s,id,b.approved === true);
    case "preview": {
      ensure(
        p.draft.scenes.length && p.rights && p.draft.name,
        "Add a name and photo first.",
        422,
      );
      if (b.revision !== undefined)
        ensure(
          p.revision === b.revision,
          "This draft has changed in another tab. Reload before editing.",
          409,
        );
      const kind = b.full === true ? "proof" : "opening";
      if (kind === "proof")
        ensure(
          p.kept && projectRequirements(p).length === 0,
          projectRequirements(p)[0] || "Keep your opening first.",
          422,
        );
      const hash = version(p.draft, kind === "opening");
      if (!p.jobs.some((j) => j.hash === hash && j.kind === kind && j.status !== "cancelled")) {
        // Validate limits and required narration before reserving cloud time.
        schedule(structuredClone(p), kind);
        ensure(
          (await previewService(!!p.adminTest)) === "ready",
          "MP4 rendering is unavailable. Play your browser preview and try rendering later.",
          503,
        );
        if (!p.adminTest && freeWorkerMode())
          await limit("hosted-previews:" + ip, 12, day);
        await reserveRender(kind, !!p.adminTest, p.id, hash);
      }
      return mutate((p) => {
        ensure(hash === version(p.draft, kind === "opening"));
        return { id: schedule(p, kind).id };
      });
    }
    case "played": {
      const updated = await mutate((v) => {
        ensure(v.draft.scenes.length);
        v.previewed = Date.now();
        return v;
      });
      await event(
        updated,
        "preview_played",
        { ms: typeof b.ms === "number" ? b.ms : undefined },
        updated.id,
      );
      return {};
    }
    case "keep":
      return mutate((p) => {
        // Keeping a draft is independent of playback analytics. Older tabs
        // confirmed playback without sending a revision.
        ensure(
          b.revision === undefined ? !!p.previewed : b.revision === p.revision,
          "This draft has changed in another tab. Reload before editing.",
          409,
        );
        const first = p.draft.scenes[0];
        ensure(
          p.rights && p.draft.name.trim() && first?.line.trim() &&
            p.assets.some((a) => a.id === first.photo && a.kind === "photo" && !a.guest),
          "Add a name, photo and opening line first.",
          422,
        );
        p.kept = true;
        return studio(p);
      });
    case "mail": {
      const locale = req.headers.get("x-reel-locale");
      return mail(
        p,
        str(b.email),
        b.recover === true,
        isLocale(locale) ? locale : "en-US",
      );
    }
    case "reviewed": {
      const updated = await mutate((p) => {
        const j = p.jobs.find(
          (j) =>
            j.id === id &&
            j.kind === "proof" &&
            j.status === "ready" &&
            j.hash === version(p.draft),
        );
        ensure(j && p.email);
        j.reviewedAt = Date.now();
        return p;
      });
      await event(updated, "storyboard_completed", {}, id);
      return {};
    }
    case "export-original":
      return exportOriginal(s);
    case "admin-export":
    case "checkout":
      // originCheck already matched this exact HTTPS host. Keep legacy owners
      // on their cookie's domain when returning from Stripe.
      return checkout(
        s,
        str(b.hash),
        str(b.locale),
        b.expected,
        req.headers.get("origin")!,
        action === "admin-export",
        b.finishWithAI === true,
      );
    case "pay": {
      ensure(local && !p.adminTest);
      const order = p.orders.find((o) => o.id === id);
      ensure(order && ["pending", "paid"].includes(order.status));
      await transition(
        p.id,
        id,
        b.failed === true ? "failed" : "paid",
        order.amount,
        order.currency ?? "usd",
      );
      return {};
    }
    case "cancel":
      await cancelCheckout(p, id);
      return {};
    case "retry": {
      const failed = p.jobs.find((j) => j.id === id);
      ensure(failed?.status === "failed" && !failed.director && (!failed.order || entitledOrder(p)?.id === failed.order));
      if (failed.kind === "final")
        await ready(!!p.adminTest);
      if (hostedEnabled() && freeWorkerMode()) {
        await limit("hosted-retries:" + ip, 6, day);
        await reserveRender(failed.kind, !!p.adminTest, p.id, failed.hash);
      }
      return mutate((p) => {
        const j = p.jobs.find((j) => j.id === id);
        ensure(
          j &&
            j.status === "failed" &&
            (!j.order || entitledOrder(p)?.id === j.order),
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
      if (p.adminTest) await signOutTest();
      return {};
    default:
      return extra(action, b, p, s);
  }
}
export async function POST(req: NextRequest, { params }: Ctx) {
  try {
    const { action } = await params;
    const result = await handle(req, action);
    if (hostedEnabled() && ["preview", "director", "admin-export", "export-original", "retry", "checkout", "webhook"].includes(action))
      after(() => wakeWorker().catch(() => {}));
    return Response.json(result, {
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
