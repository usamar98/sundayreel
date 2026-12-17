import { hostedOrigin } from "./domain";
import { ensure, Problem, token, digest, limit, get, set, day } from "./db";
import { auth, issue } from "./auth";
import { update, studio, grantFor, entitledOrder, event } from "./projects";
import type { Project, Session, Grant } from "./model";
import { projectBook } from "./book";
import { activeTerms, orderTerms } from "./catalog";
import { changeFunding, fundingEnabled, fundingView } from "./funding";
import { scryptSync, timingSafeEqual } from "node:crypto";
import { uid } from "./timeline";
import { remove } from "./store";

export const grantBinding = (hash: string) => digest("tab-" + hash);

async function cleanup(keys: string[]) {
  if (!keys.length) return;
  try {
    await remove(keys);
  } catch {
    await Promise.all(keys.map((key) => set("reap", key, { at: Date.now() })));
  }
}

function detach(p: Project, id: string) {
  const item = p.queue.find((c) => c.id === id);
  ensure(
    item && item.state !== "approved",
    "Remove the associated scene first.",
    409,
  );
  const ids = [item.voice, item.photo, item.clip];
  const files = p.assets.filter((a) => a.guest && ids.includes(a.id));
  p.assets = p.assets.filter((a) => !files.includes(a));
  p.queue = p.queue.filter((c) => c.id !== id);
  return files.flatMap((a) => (a.original ? [a.id, a.original] : [a.id]));
}

function invitation(p: Project, g: Grant, s: Session) {
  const claims = g.claims?.filter((c) => c.until > Date.now()) || [];
  return {
    message: g.message,
    due: g.due,
    chapters: g.chapters?.map((title) => ({
      title,
      mine: claims.some((c) => c.chapter === title && c.actor === s.actor),
      reserved: claims.some((c) => c.chapter === title && c.actor !== s.actor),
    })),
    funding: g.funding && fundingEnabled() ? fundingView(p, s) : undefined,
  };
}
function giftView(p: Project, g: Grant) {
  const j = p.jobs.find(
      (j) => j.id === g.job && j.status === "ready" && j.kind === "final",
    ),
    order = entitledOrder(p);
  ensure(j && order && j.order === order.id);
  const terms = orderTerms(order);
  const book = terms.book
    ? projectBook(
        j.snapshot,
        j.output,
        j.vtt,
        g.download && terms.offline,
        terms.timeline,
      )
    : undefined;
  const cover = g.cover || book?.pages[0]?.photo;
  const bonus = p.queue
    .filter((c) => c.state === "bonus" && c.kind === "memory")
    .map(({ text, photo, clip, voice }) => ({ text, photo, clip, voice }));
  if (book && cover) {
    book.cover = {
      photo: cover,
      title: g.recipient || j.snapshot.name,
      note: g.message || book.cover?.note || "",
      signature: book.cover?.signature || "",
      mode: "letter",
    };
    for (const item of p.queue) {
      if (
        item.state !== "bonus" ||
        item.kind !== "thanks" ||
        !item.epilogue ||
        item.giftJob !== j.id
      )
        continue;
      book.pages.push({
        mode: "letter",
        photo: cover,
        clip: item.clip,
        voice: item.voice,
        title: j.snapshot.language === "de" ? "Ein Dankeschön" : "A thank-you",
        note: item.text,
        signature: "",
      });
    }
  }
  return {
    message: g.message,
    recipient: g.recipient || j.snapshot.name,
    cover: g.cover,
    closing: g.closing,
    output: j.output,
    book,
    vtt: j.vtt,
    burn: j.snapshot.captions === "burn",
    language: j.snapshot.language,
    download: g.download,
    share: g.share,
    bonus,
    replies: terms.replies,
  };
}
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
    ensure(b.scope === undefined || b.scope === g.kind);
    // Maintain a browser's own scoped identity when it reopens the same invitation.
    const prior = await auth(g.kind).catch(() => undefined);
    if (prior?.s.grant !== hash || prior.s.pid !== v.id)
      await issue(v, g.kind, hash);
    return { scope: g.kind, binding: grantBinding(hash) };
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
      const chapters = Array.isArray(b.chapters)
        ? Array.from(new Set(b.chapters.map(str).filter(Boolean))).slice(0, 6)
        : [];
      const due = Number(b.due) || undefined;
      const cover = str(b.cover) || undefined;
      if (kind === "gift") {
        const j = p.jobs.find(
          (j) => j.id === id && j.kind === "final" && j.status === "ready",
        );
        const order = entitledOrder(p);
        ensure(j && order && j.order === order.id && orderTerms(order).gift);
        ensure(
          !cover || j.snapshot.scenes.some((scene) => scene.photo === cover),
          "Choose a cover from the finished film.",
          422,
        );
      } else {
        ensure(activeTerms(p).contributions > 0);
        ensure(
          !due || (Number.isSafeInteger(due) && due > 0 && due <= p.expires),
          "Choose a deadline before the project expires.",
          422,
        );
        ensure(!b.funding || fundingEnabled());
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
        ...(kind === "gift"
          ? {
              job: id,
              cover,
              recipient: str(b.recipient).slice(0, 48) || undefined,
              closing: str(b.closing) || undefined,
              share: b.share === true,
            }
          : {
              due,
              chapters: chapters.length ? chapters : undefined,
              funding: b.funding === true,
            }),
      };
      await mutate((v) => {
        if (
          kind === "gift" &&
          !pin &&
          v.grants.some((link) => link.kind === "gift" && link.pin)
        )
          ensure(
            b.removePin === true,
            "Enter a message and a valid date or PIN.",
            422,
          );
        if (kind === "gift")
          ensure(
            v.jobs.some(
              (j) =>
                j.id === id &&
                j.order &&
                j.order === entitledOrder(v)?.id &&
                j.status === "ready",
            ),
          );
        v.grants = [...v.grants.filter((a) => a.kind !== kind), g];
      });
      await set("grant", hash, { pid: p.id, until: g.expires });
      if (kind === "invite") await event(p, "family_invite", {}, hash);
      return { key, origin: hostedOrigin(process.env) };
    }
    if (action === "revoke")
      return mutate((v) => {
        v.grants = v.grants.filter((g) => g.kind !== b.kind);
        return studio(v);
      });
    if (action === "fund") {
      return mutate((v) => {
        changeFunding(v, s, b.choice, undefined, id);
        return {};
      });
    }
    if (action === "moderate") {
      const keys = await mutate((v) => {
        const item = v.queue.find((c) => c.id === id);
        ensure(item);
        if (b.choice === "discard") return detach(v, id);
        ensure(
          item.state === "pending" &&
            (b.choice === "approved" || b.choice === "bonus"),
        );
        if (item.kind === "thanks")
          ensure(b.choice === "bonus" && item.epilogue && activeTerms(v).book);
        item.state = b.choice;
        if (item.state === "approved")
          for (const a of v.assets) {
            if ([item.voice, item.photo, item.clip].includes(a.id)) {
              a.guest = false;
              a.actor = undefined;
            }
          }
        return [];
      });
      await cleanup(keys);
      return {};
    }
  } else {
    const g = grantFor(p, s);
    if (action === "view")
      return s.scope === "invite" ? invitation(p, g, s) : giftView(p, g);
    if (action === "claim" && s.scope === "invite") {
      return mutate((v) => {
        const room = grantFor(v, s),
          chapter = str(b.chapter);
        ensure(s.actor && (!chapter || room.chapters?.includes(chapter)));
        const claims = (room.claims || []).filter(
          (c) => c.until > Date.now() && c.actor !== s.actor,
        );
        ensure(
          !claims.some((c) => c.chapter === chapter),
          "Someone has already claimed this chapter.",
          409,
        );
        if (chapter)
          claims.push({
            actor: s.actor,
            chapter,
            until: Math.min(s.until, room.expires),
          });
        room.claims = claims;
        return invitation(v, room, s);
      });
    }
    if (action === "fund" && s.scope === "invite") {
      return mutate((v) => {
        const room = grantFor(v, s);
        ensure(room.funding);
        changeFunding(v, s, b.choice, b.amount);
        return fundingView(v, s);
      });
    }
    if (action === "reveal" && s.scope === "gift") {
      await event(p, "gift_opened", {}, g.hash);
      return {};
    }
    if (action === "watch" && s.scope === "gift") {
      const first = await mutate((v) => {
        const g = grantFor(v, s);
        if (g.played) return false;
        g.played = Date.now();
        return true;
      });
      if (first) await event(p, "first_playback", {}, g.hash);
      return {};
    }
    if (action === "contribute") {
      ensure(b.rights === true && s.actor);
      const photo = str(b.photo) || undefined,
        voice = str(b.voice) || undefined,
        clip = str(b.clip) || undefined,
        chapter = str(b.chapter) || undefined,
        text = str(b.text);
      ensure(
        text || photo || voice || clip,
        "Write a message or add a file.",
        422,
      );
      const request = str(b.submission) || uid(),
        submission = digest(s.actor + "-" + request);
      const erase = digest("remove-" + s.actor + "-" + request);
      const entry = await mutate((v) => {
        const grant = grantFor(v, s),
          terms = activeTerms(v);
        const existing = v.queue.find((c) => c.submission === submission);
        if (existing) return existing.id;
        if (s.scope === "gift") {
          ensure(
            grant.played &&
              terms.replies &&
              entitledOrder(v) &&
              !photo &&
              !chapter &&
              v.queue.filter((c) => c.kind === "thanks").length < 3,
          );
        } else {
          ensure(
            v.queue.filter((c) => c.kind === "memory").length <
              terms.contributions,
            "This invitation has reached its limit.",
            409,
          );
          if (chapter) {
            ensure(grant.chapters?.includes(chapter));
            ensure(
              !grant.claims?.some(
                (c) =>
                  c.until > Date.now() &&
                  c.chapter === chapter &&
                  c.actor !== s.actor,
              ),
              "Someone has already claimed this chapter.",
              409,
            );
          }
          grant.claims = grant.claims?.filter((c) => c.actor !== s.actor);
        }
        for (const [key, kind] of [
          [photo, "photo"],
          [voice, "audio"],
          [clip, "video"],
        ] as const) {
          if (!key) continue;
          ensure(
            v.assets.some(
              (a) =>
                a.guest &&
                a.id === key &&
                a.actor === s.actor &&
                a.kind === kind,
            ) && !v.queue.some((c) => [c.photo, c.voice, c.clip].includes(key)),
          );
        }
        const id = uid();
        v.queue.push({
          id,
          text,
          photo,
          voice,
          clip,
          submission,
          chapter,
          kind: s.scope === "gift" ? "thanks" : "memory",
          giftJob: s.scope === "gift" ? grant.job : undefined,
          epilogue: s.scope === "gift" && terms.book && b.epilogue === true,
          late: !!grant.due && grant.due < Date.now(),
          state: "pending",
          at: Date.now(),
        });
        return id;
      });
      if (s.scope === "gift")
        await set("erase", digest(erase), {
          pid: p.id,
          id: entry,
          until: p.expires,
        });
      if (s.scope === "gift") await event(p, "recipient_reply", {}, entry);
      return { erase };
    }
    if (action === "erase" && s.scope === "gift") {
      const receipt = digest(str(b.erase));
      const entry = await get<{ pid: string; id: string }>("erase", receipt);
      ensure(entry?.pid === p.id);
      const keys = await mutate((v) => {
        const item = v.queue.find((c) => c.id === entry.id);
        if (!item) return [];
        ensure(
          item.kind === "thanks" && (!item.giftJob || item.giftJob === g.job),
        );
        return detach(v, entry.id);
      });
      await cleanup(keys);
      // Keep the hashed receipt valid for a retry if a connection drops after deletion.
      return {};
    }
  }
  throw new Problem("Unknown operation.", 404);
}
