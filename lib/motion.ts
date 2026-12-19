import { filmAccess, motionModels, motionOptions } from "./film-ai";
import { cloudOnline } from "./worker-service";
import { activeTerms, assetCapacity, limits } from "./catalog";
import { day, ensure, get, limit, local, token } from "./db";
import { motionEnabled } from "./fal";
import type { Project, Session } from "./model";
import { update } from "./projects";

// A job is a suggestion only. A second explicit action authorizes a clip
// for the draft, which still needs normal scene and storyboard approval.
export async function motionAction(
  p: Project,
  s: Session,
  b: Record<string, unknown>,
  enabled = motionEnabled(),
) {
  ensure(s.scope === "owner" && p.id === s.pid);
  if (b.operation === "approve") {
    return update(
      p.id,
      (v) => {
        const job = v.motions?.find(
          (m) => m.id === b.job && m.status === "ready",
        );
        const scene = v.draft.scenes.find((m) => m.id === b.scene);
        const asset = v.assets.find(
          (a) => a.id === job?.asset && a.kind === "video" && !a.guest,
        );
        ensure(
          job &&
            scene &&
            !scene.locked &&
            scene.photo === job.photo &&
            asset?.animation?.photo === scene.photo &&
            !scene.clip,
          "Choose an unlocked photo without an existing clip.",
          409,
        );
        asset.animation.approved = true;
        return { id: asset.id };
      },
      s,
    );
  }
  ensure(
    b.operation === "animate" && b.permission === true && enabled && filmAccess(p),
    "Allow photo animation first.",
    403,
  );
  const beat = await get<{ at: number; motion?: boolean }>("system", "worker");
  ensure(
    (beat?.motion && beat.at > Date.now() - 45000) || (await cloudOnline(!!p.adminTest)),
    "Photo animation is offline. Your film is saved.",
    503,
  );
  const model = b.model;
  ensure(model === "minimax" || model === "muse", "Choose a motion model.", 422);
  const reserve = motionModels[model].cents;
  ensure(
    (local || motionOptions().includes(model)) &&
      Number(process.env.DAILY_CAP_CENTS) >= reserve,
    "A cost estimate is required before processing.",
    503,
  );
  ensure(
    p.email && p.rights && p.kept && !p.demo,
    "Confirm your recovery email before animating a photo.",
    403,
  );
  await limit("animate:" + p.email, 18, day);
  const id = token();
  return update(
    p.id,
    (v) => {
      const scene = v.draft.scenes.find(
        (m) => m.id === b.scene && m.photo === b.photo,
      );
      const photo = v.assets.find(
        (a) => a.id === scene?.photo && a.kind === "photo" && !a.guest,
      );
      ensure(
        filmAccess(v) &&
          v.rights &&
          v.kept &&
          !v.demo &&
          v.email === p.email &&
          scene &&
          !scene.locked &&
          !scene.clip &&
          !scene.pair &&
          photo &&
          (!photo.restoration || photo.restoration.approved),
        "Choose an unlocked photo without an existing clip.",
        409,
      );
      const jobs = (v.motions ??= []);
      const prior = jobs.find(
        (m) => m.photo === photo.id && m.status !== "failed",
      );
      if (prior) return { id: prior.id };
      // A failed request is never resubmitted on refresh or by a stale tab.
      const failed = jobs.filter((m) => m.photo === photo.id);
      ensure(
        !failed.length || failed.at(-1)?.id === b.retry,
        "Review the last animation attempt first.",
        409,
      );
      const pending = jobs.filter((m) =>
        ["queued", "running"].includes(m.status),
      ).length;
      ensure(pending < 2, "Wait for a photo to finish first.", 429);
      const max = limits.motionPhotos[v.draft.tier];
      ensure(
        jobs.length < max + 2 &&
          jobs.filter((m) => m.status !== "failed").length <
            max &&
          ++v.aiCount <= 30 &&
          v.assets.filter((a) => !a.restoration && !a.readingKey).length +
            v.tickets.length +
            pending <
            assetCapacity(activeTerms(v)),
        "This project reached its processing limit.",
        429,
      );
      jobs.push({
        id,
        model,
        scene: scene.id,
        photo: photo.id,
        created: Date.now(),
        status: "queued",
        lease: 0,
      });
      return { id };
    },
    s,
  );
}
