import { ensure, Problem, token, digest, limit, get, set, day } from "./db";
import { issue } from "./auth";
import { update, studio, grantFor, paid, event } from "./projects";
import type { Project, Session, Grant } from "./model";
import { offers } from "./catalog";
import { scryptSync, timingSafeEqual } from "node:crypto";
import { uid } from "./timeline";
import { remove } from "./store";
export async function extra(
  action: string,
  b: Record<string, unknown>,
  p?: Project,
  s?: Session,
) {
  const str = (v: unknown) =>
    typeof v === "string" ? v.trim().slice(0, 160) : "";
  const pin = str(b.pin),
    id = str(b.id);
  if (action === "open") {
    const hash = digest(str(b.key)),
      lookup = await get<{ pid: string }>("grant", hash);
    ensure(lookup);
    const v = await get<Project>("project", lookup.pid);
    const g = v?.grants.find((g) => g.hash === hash);
    ensure(v && g && v.expires > Date.now() && g.expires > Date.now());
    ensure(
      g.release <= Date.now(),
      "This gift is still wrapped. Try again at the scheduled time.",
      423,
    );
    if (g.pin) {
      if (!pin) return { pin: true };
      await limit("pin" + hash, 6, 600000);
      ensure(
        timingSafeEqual(Buffer.from(g.pin, "hex"), scryptSync(pin, hash, 32)),
        "Check your gift PIN.",
      );
    }
    await issue(v, g.kind, hash);
    return { scope: g.kind };
  }
  ensure(p && s);
  const mutate = <T>(fn: (v: Project) => T) => update(p.id, fn, s);
  if (s.scope === "owner") {
    if (action === "grant") {
      const kind = b.kind === "gift" ? "gift" : "invite",
        key = token(),
        hash = digest(key);
      const release = Number(b.release) || 0;
      const message = str(b.message);
      ensure(
        p.kept &&
          message &&
          (!pin || /^\d{4,8}$/.test(pin)) &&
          release < p.expires,
        "Enter a message and a valid date or PIN.",
        422,
      );
      if (kind === "gift") {
        const j = p.jobs.find(
          (j) => j.id === id && j.kind === "final" && j.status === "ready",
        );
        ensure(j && j.order === paid(p)?.id && offers[j.snapshot.tier].gift);
      }
      const g: Grant = {
        hash,
        kind,
        message,
        pin: pin ? scryptSync(pin, hash, 32).toString("hex") : undefined,
        expires: Math.min(
          p.expires,
          Date.now() + day * (kind === "invite" ? 30 : 90),
        ),
        release,
        download: b.download === true,
        job: id,
      };
      await mutate((v) => {
        v.grants = [...v.grants.filter((a) => a.kind !== kind), g];
      });
      await set("grant", hash, { pid: p.id, until: g.expires });
      return { key };
    }
    if (action === "revoke")
      return mutate((v) => {
        v.grants = v.grants.filter((g) => g.kind !== b.kind);
        return studio(v);
      });
    if (action === "moderate") {
      const drop = b.choice === "discard";
      const keys = await mutate((v) => {
        const item = v.queue.find((c) => c.id === id);
        ensure(item);
        const assets = v.assets.filter((a) =>
          [item.voice, item.photo].includes(a.id),
        );
        if (drop) {
          ensure(
            !v.draft.sources.some(
              (m) =>
                m.photo === item.photo ||
                (item.voice && item.voice === m.voice),
            ),
            "Remove the associated scene first.",
            409,
          );
          v.assets = v.assets.filter((a) => !assets.includes(a));
          v.queue = v.queue.filter((c) => c !== item);
        } else {
          item.state = b.choice === "bonus" ? "bonus" : "approved";
          assets.forEach((a) => (a.guest = false));
        }
        return drop
          ? assets.flatMap((a) => (a.original ? [a.id, a.original] : [a.id]))
          : [];
      });
      await remove(keys);
      return {};
    }
  } else {
    const g = grantFor(p, s);
    if (action === "view") {
      if (s.scope === "invite") return { message: g.message };
      const j = p.jobs.find((j) => j.id === g.job && j.status === "ready");
      ensure(j && j.order === paid(p)?.id);
      return {
        message: g.message,
        output: j.output,
        vtt: j.vtt,
        burn: j.snapshot.captions === "burn",
        download: g.download,
        bonus: p.queue.filter((c) => c.state === "bonus").map((c) => c.text),
      };
    }
    if (action === "watch" && s.scope === "gift") {
      const first = await mutate((v) => {
        const g = grantFor(v, s);
        if (g.played) return false;
        g.played = Date.now();
        return true;
      });
      if (first) await event(p, "first_playback");
      return {};
    }
    if (action === "contribute") {
      ensure(b.rights === true && p.queue.length < 20);
      const photo = str(b.photo) || undefined,
        voice = str(b.voice) || undefined,
        text = str(b.text);
      ensure(text || photo || voice, "Write a message or add a file.", 422);
      ensure(
        s.scope === "invite" ||
          (g.played &&
            voice &&
            !photo &&
            p.queue.filter((c) => c.kind === "thanks").length < 3),
      );
      const entry = uid(),
        erase = token();
      await mutate((v) => {
        for (const key of [photo, voice])
          if (key) {
            const a = v.assets.find((a) => a.guest && a.id === key);
            ensure(
              a &&
                (key === photo ? a.kind === "photo" : a.kind === "audio") &&
                !v.queue.some((c) => c.voice === key || c.photo === key),
            );
          }
        v.queue.push({
          id: entry,
          text,
          photo,
          voice,
          kind: s.scope === "gift" ? "thanks" : "memory",
          state: "pending",
          at: Date.now(),
        });
      });
      await set("erase", digest(erase), { pid: p.id, id: entry });
      return { erase };
    }
    if (action === "erase") {
      const entry = await get<{ pid: string; id: string }>(
        "erase",
        digest(str(b.erase)),
      );
      ensure(entry?.pid === p.id);
      const keys = await mutate((v) => {
        const c = v.queue.find((c) => c.id === entry.id && c.kind === "thanks");
        ensure(c);
        const a = v.assets.find((a) => a.id === c.voice);
        ensure(a);
        v.assets = v.assets.filter((i) => i !== a);
        v.queue = v.queue.filter((i) => i !== c);
        return [a.id, ...(a.original ? [a.original] : [])];
      });
      await remove(keys);
      return {};
    }
  }
  throw new Problem("Unknown operation.", 404);
}
