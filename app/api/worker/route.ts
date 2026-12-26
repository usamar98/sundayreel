import { after } from "next/server";
import { verifyWorker } from "@/lib/worker-auth";
import { workerRequest } from "@/lib/hosted-render";
import {
  cloudOnline,
  directorOnline,
  hostedEnabled,
  wakeWorker,
  progressMotion,
} from "@/lib/worker-service";
import { workerIdentity } from "@/lib/worker-identity";
import { customerRendering, freeWorkerMode } from "@/lib/hosted-policy";
import { directorEnabled, motionOptions, narrationEnabled } from "@/lib/film-ai";
import { filmDurations } from "@/lib/pricing";

export const maxDuration = 180;
export const dynamic = "force-dynamic";

export async function GET() {
  const available = await cloudOnline(true).catch(() => false);
  return Response.json(
    {
      available,
      customers: available && customerRendering(),
      freeMode: freeWorkerMode(),
      paidMotion: motionOptions(),
      paidNarration: narrationEnabled(),
      directorWorker: available && await directorOnline().catch(() => false),
      directorDurations: filmDurations.filter(seconds => directorEnabled(seconds)),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(req: Request) {
  const deny = () =>
    Response.json({ error: "Worker authorization required." }, { status: 403 });
  if (
    !hostedEnabled() ||
    req.headers.get("host") !== new URL(workerIdentity.audience).host
  )
    return deny();
  const actor = await verifyWorker(req).catch(() => null);
  if (!actor) return deny();
  try {
    if (
      !req.headers.get("content-type")?.startsWith("application/json") ||
      Number(req.headers.get("content-length") ?? 0) > 49000
    )
      return deny();
    const input = await req.json();
    const result = await workerRequest(actor, input);
    if (input.operation === "pulse")
      after(() => progressMotion().catch(() => {}));
    if (input.operation === "complete" || input.operation === "failed")
      after(() => wakeWorker().catch(() => {}));
    return Response.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return Response.json(
      { error: "The render request could not be completed." },
      { status: 409 },
    );
  }
}
