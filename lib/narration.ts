import { filmAccess, narrationRate } from "./film-ai";
import { parseBuffer } from "music-metadata";
import { ensure, local, Problem, reserve, token } from "./db";
import { falVoice } from "./fal";
import { activeTerms, limits } from "./catalog";
import type { Project, Session } from "./model";
import { cloudNarrator, readingKey, reviewLimit, update, usage } from "./projects";
import { put, remove } from "./store";
import { projectRequirements } from "./timeline";
import { canRead, voiceOf } from "./voiceover";

// One short request per distinct line keeps long films out of a single
// serverless timeout. Only this endpoint, called from an explicit preview
// action, may send saved text to fal. Never accept a script in the request.
export async function prepareReading(
  p: Project,
  s: Session,
  b: Record<string, unknown>,
  enabled = cloudNarrator,
) {
  ensure(s.scope === "owner" && s.pid === p.id && b.permission === true);
  const full = b.full === true;
  const attempt = token();
  const claim = await update(
    p.id,
    (v) => {
      ensure(
        v.revision === b.revision,
        "This draft has changed in another tab. Reload before editing.",
        409,
      );
      const d = v.draft;
      const voice = voiceOf(d);
      const index = d.scenes.findIndex((scene) => scene.id === b.id);
      const scene = d.scenes[index];
      ensure(
        voice && scene && v.rights && d.name && canRead(scene, v.assets),
        "Check the narration settings for this scene.",
        422,
      );
      ensure(
        full ? v.kept && !projectRequirements(v).length : index === 0,
        "Check the narration settings for this scene.",
        422,
      );
      const key = readingKey(d, scene.line);
      const saved = v.assets.find(
        (a) => a.readingKey === key && a.kind === "narrator" && !a.guest,
      );
      if (saved)
        return {
          cached: true as const,
          seconds: saved.seconds,
          index,
          hold: scene.hold,
        };
      ensure(
        enabled && filmAccess(v) && (local || full),
        "AI narration is unavailable. Try again or choose no AI voice.",
        503,
      );
      ensure(
        v.jobs.filter((j) => j.kind !== "final").length <
          (full ? reviewLimit(v) : limits.freeRenders),
        "Preview limit reached. Keep editing with browser playback.",
        429,
      );
      v.readingClaims = (v.readingClaims ?? []).filter(
        (c) => c.until > Date.now(),
      );
      ensure(
        !v.readingClaims.some((c) => c.key === key),
        "Your narration is already being prepared. Try again shortly.",
        409,
      );
      const count = (v.readingAttempts ?? 0) + 1;
      // Separate from the handwritten, story and motion allowances. Enough for
      // two full readings and opening retakes. A guest cannot spend it all on
      // free openings before keeping one.
      ensure(
        count <= (v.kept ? 2 * activeTerms(v).max + 12 : 8),
        "Narration limit reached. Continue with recordings and captions.",
        429,
      );
      v.readingAttempts = count;
      v.readingClaims.push({ key, attempt, until: Date.now() + 90000 });
      return {
        cached: false as const,
        key,
        line: scene.line,
        language: d.language ?? "en",
        voice,
        index,
        hold: scene.hold,
      };
    },
    s,
  );
  const fit = (seconds: number) => {
    ensure(
      seconds <= (claim.index ? claim.hold : limits.opening),
      "The narration is longer than this scene. Shorten the text or allow more time.",
      422,
    );
    return { seconds };
  };
  if (claim.cached) return fit(claim.seconds);
  let seconds: number;
  let uploaded: string | undefined;
  try {
    await reserve(Math.max(2, Math.ceil(Array.from(claim.line).length / 100)));
    const bytes = await falVoice(claim.line, claim.language, claim.voice);
    await usage(
      p,
      "fal_narration",
      Array.from(claim.line).length,
      "characters",
      narrationRate,
    ).catch(() => {});
    const meta = await parseBuffer(
      bytes,
      { mimeType: "audio/mpeg" },
      { duration: true },
    );
    const duration = meta.format.duration;
    ensure(
      duration &&
        duration > 0.1 &&
        duration <= 60 &&
        /^MPEG .*Layer 3$/.test(meta.format.codec ?? ""),
      "AI narration is unavailable. Try again or choose no AI voice.",
      503,
    );
    seconds = duration;
    const id = token();
    await put(id, bytes, "audio/mpeg");
    uploaded = id;
    await update(
      p.id,
      (v) => {
        ensure(
          v.readingClaims?.some((c) => c.attempt === attempt) &&
            v.revision === b.revision,
          "This draft has changed in another tab. Reload before editing.",
          409,
        );
        v.readingClaims = v.readingClaims?.filter((c) => c.attempt !== attempt);
        v.assets.push({
          kind: "narrator",
          format: "audio/mpeg",
          id,
          seconds,
          readingKey: claim.key,
        });
      },
      s,
    );
  } catch (e) {
    if (uploaded) await remove([uploaded]).catch(() => {});
    await update(
      p.id,
      (v) => {
        v.readingClaims = v.readingClaims?.filter((c) => c.attempt !== attempt);
      },
      s,
    ).catch(() => {});
    if (e instanceof Problem && e.status !== 503) throw e;
    throw new Problem(
      "AI narration is unavailable. Try again or choose no AI voice.",
      503,
    );
  }
  // Keep an overlong take in the private cache. Lengthening a scene to fit
  // should not result in a second paid call for exactly the same text.
  return fit(seconds);
}
