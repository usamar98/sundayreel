import sharp from "sharp";
import { filmAccess, motionModels, motionOptions } from "../lib/film-ai";
import { activeTerms, assetCapacity } from "../lib/catalog";
import { ensure, local, reserve, token } from "../lib/db";
import { update, usage } from "../lib/projects";
import { load, put, remove } from "../lib/store";
import { normalizeClip } from "../lib/clip-media";
import {
  dataUri,
  FalError,
  motionEnabled,
  pollMotion,
  submitMotion,
} from "../lib/fal";
import type { MotionJob, Project } from "../lib/model";

export const motionDue = (job: MotionJob) =>
  (job.status === "queued" || job.status === "running") &&
  job.lease <= Date.now();

export async function processMotion(pid: string, enabled = motionEnabled()) {
  const claim = token();
  const job = await update(pid, (p) => {
    const j = p.motions?.find(motionDue);
    if (!j) return;
    // A process crash after the POST but before receipt has ambiguous billing.
    // Never submit twice. Only polling an already recorded request is retried.
    if (
      (j.status === "running" && !j.request) ||
      Date.now() - j.created > 45 * 60000 ||
      !enabled || !filmAccess(p)
    ) {
      j.status = "failed";
      return;
    }
    j.status = "running";
    j.claim = claim;
    j.lease = Date.now() + 120000;
    return j;
  });
  if (!job) return;
  const current = (p: Project) => {
    const j = p.motions?.find(
      (m) => m.claim === claim && m.status === "running",
    );
    ensure(j);
    return j;
  };
  try {
    if (!job.request) {
      const model = job.model;
      // Never send an unsubmitted legacy photo to a different provider.
      ensure(model && model !== "longcat" && (local || motionOptions().includes(model)));
      const bytes = await sharp(await load(job.photo), {
        limitInputPixels: 40000000,
      })
        .rotate()
        .resize(1280, 1280, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 92 })
        .toBuffer();
      await update(pid, (p) => {
        current(p);
        const scene = p.draft.scenes.find(
          (s) => s.id === job.scene && s.photo === job.photo,
        );
        ensure(
          filmAccess(p) && p.kept &&
            p.email &&
            p.rights &&
            !p.demo &&
            scene &&
            !scene.locked &&
            !scene.clip &&
            !scene.pair &&
            p.assets.some(
              (a) =>
                !a.guest &&
                a.kind === "photo" &&
                a.id === job.photo &&
                (!a.restoration || a.restoration.approved),
            ),
        );
      });
      await reserve(motionModels[model].cents);
      const request = await submitMotion(dataUri(bytes, "image/jpeg"), model);
      await update(pid, (p) =>
        Object.assign(current(p), { request, lease: Date.now() + 4500 }),
      );
      return;
    }
    const model = job.model ?? "longcat";
    const bytes = await pollMotion(job.request, model);
    if (!bytes) {
      await update(pid, (p) => {
        current(p).lease = Date.now() + 5000;
      });
      return;
    }
    const { video, seconds } = await normalizeClip(bytes, true);
    ensure(seconds >= 4 && seconds <= 6);
    const asset = token();
    await put(asset, video, "video/mp4");
    let project: Project;
    try {
      project = await update(pid, (p) => {
        const j = current(p);
        ensure(filmAccess(p) && p.expires > Date.now());
        ensure(
          p.assets.filter((a) => !a.restoration && !a.readingKey).length + p.tickets.length <
            assetCapacity(activeTerms(p)),
        );
        p.assets.push({
          id: asset,
          kind: "video",
          format: "video/mp4",
          seconds,
          animation: { photo: j.photo, approved: false },
        });
        j.asset = asset;
        j.status = "ready";
        delete j.request;
        return p;
      });
    } catch (e) {
      await remove([asset]);
      throw e;
    }
    await usage(
      project,
      "fal_motion",
      model === "longcat" ? 162 / 30 : 5,
      model + " seconds",
      motionModels[model].rate,
    ).catch(() => {});
  } catch (e) {
    await update(pid, (p) => {
      const j = current(p);
      if (job.request && e instanceof FalError && e.retryable)
        j.lease = Date.now() + 15000;
      else {
        j.status = "failed";
        delete j.request;
      }
    }).catch(() => {});
  }
}
