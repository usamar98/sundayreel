import { limits, activeTerms, assetCapacity } from "./catalog";
import { cloud, day, ensure, limit, local, token, set } from "./db";
import { bucket, processAsset, put, remove } from "./store";
import { update, event, usage, grantFor } from "./projects";
import type { Project, Session } from "./model";
export async function ticket(
  s: Session,
  size: number,
  rights: boolean,
  clip = false,
) {
  ensure(rights, "Confirm your rights and permissions first.", 422);
  ensure(
    Number.isSafeInteger(size) && size >= 30 && size <= limits.maxBytes,
    "Choose a file under 20 MB.",
    422,
  );
  await limit("upload" + s.pid, 90, day);
  const id = token(),
    asset = token();
  await update(
    s.pid,
    (p) => {
      if (s.scope === "gift")
        ensure(activeTerms(p).replies && grantFor(p, s).played);
      if (s.scope === "invite")
        ensure(
          activeTerms(p).contributions >
            p.queue.filter((c) => c.kind === "memory").length,
          "This invitation has reached its limit.",
          409,
        );
      ensure(
        p.assets.filter((a) => !a.restoration && !a.readingKey).length + p.tickets.length <
          assetCapacity(activeTerms(p), s.scope === "gift"),
        "Project upload limit reached.",
        429,
      );
      if (s.scope === "owner") p.rights = Date.now();
      p.tickets.push({
        id,
        asset,
        bytes: size,
        expires: Date.now() + 2 * 3600000,
        session: s.grant || "owner",
        actor: s.actor,
        clip,
      });
    },
    s,
  );
  if (cloud) {
    await set("reap", id, { at: Date.now() + 7500000, pid: s.pid });
    const { data, error } = await bucket().createSignedUploadUrl(id);
    ensure(data && !error, "Storage is unavailable.", 503);
    return { id, url: data.signedUrl };
  }
  return { id };
}
function check(p: Project, s: Session, id: string) {
  const t = p.tickets.find(
    (t) =>
      t.id === id &&
      t.expires > Date.now() &&
      t.session === (s.grant || "owner") &&
      t.actor === s.actor,
  );
  ensure(t);
  return t;
}
export async function localUpload(
  p: Project,
  s: Session,
  id: string,
  req: Request,
) {
  ensure(local);
  const t = check(p, s, id);
  ensure(Number(req.headers.get("content-length")) === t.bytes);
  const bytes = Buffer.from(await req.arrayBuffer());
  ensure(bytes.length === t.bytes);
  await put(id, bytes, "application/octet-stream");
  try {
    await update(
      p.id,
      (p) => {
        check(p, s, id);
      },
      s,
    );
  } catch (e) {
    await remove([id]);
    throw e;
  }
}
export function uploadReceipt(p: Project, s: Session, id: string) {
  ensure(p.id === s.pid && id);
  const old = p.assets.find(
    (a) =>
      a.original === id &&
      a.actor === s.actor &&
      !!a.guest === (s.scope !== "owner"),
  );
  if (old) return { ...old, original: undefined, actor: undefined };
}
export async function complete(p: Project, s: Session, id: string) {
  const receipt = uploadReceipt(p, s, id);
  if (receipt) return receipt;
  const t = check(p, s, id);
  try {
    const asset = await processAsset(
      t.id,
      t.asset,
      t.bytes,
      s.scope !== "owner",
      t.clip,
    );
    asset.actor = s.actor;
    ensure(s.scope !== "gift" || ["audio", "video"].includes(asset.kind));
    const result = await update(
      p.id,
      (p) => {
        check(p, s, id);
        p.tickets = p.tickets.filter((t) => t.id !== id);
        p.assets.push(asset);
        return p;
      },
      s,
    );
    if (s.scope === "owner" && asset.kind === "photo") {
      await event(result, "photo_uploaded", {}, asset.id);
      await event(result, "first_upload", {}, result.id);
    }
    await usage(result, "upload", t.bytes, "bytes");
    return { ...asset, original: undefined, actor: undefined };
  } catch (e) {
    const discard = await update(p.id, (project) => {
      if (project.assets.some((a) => a.id === t.asset)) return false;
      project.tickets = project.tickets.filter((t) => t.id !== id);
      return true;
    }).catch(() => true);
    if (discard) await remove([id, t.asset]);
    throw e;
  }
}
