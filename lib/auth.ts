import { localizedPath, type Locale } from "./locales";
import { films } from "./films";
import { cookies } from "next/headers";
import { z } from "zod";
import {
  change,
  set,
  get,
  day,
  digest,
  token,
  ensure,
  local,
  limit,
  root,
} from "./db";
import { authorized, project, update } from "./projects";
import { hostedOrigin } from "./domain";
import { limits } from "./catalog";
import { supa } from "./store";
import type { Project, Session } from "./model";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
export type Scope = Session["scope"];
type Magic = {
  pid: string;
  until: number;
  email: string;
  verified?: boolean;
  epoch: number;
};
export async function issue(
  p: Project,
  scope: Scope = "owner",
  grant?: string,
  sample = "",
) {
  const value = token(),
    until = Date.now() + day * (scope === "owner" ? 90 : 1);
  const session: Session = { pid: p.id, epoch: p.epoch, scope, grant, until };
  if (scope !== "owner") session.actor = token();
  await set("session", digest(value), session);
  (await cookies()).set(
    "reel-" + scope + (sample ? "-sample-" + sample : ""),
    value,
    {
      httpOnly: true,
      secure: !local,
      path: "/",
      sameSite: "lax",
      expires: new Date(until),
    },
  );
  return session;
}
export async function auth(
  scope: Scope = "owner",
  create = false,
  sample = "",
  init?: (p: Project) => Promise<void>,
) {
  if (scope !== "owner") sample = "";
  if (sample === "1") sample = films[0].slug;
  ensure(
    !sample || films.some((f) => f.slug === sample),
    "Choose an existing example.",
    400,
  );
  const cookie = (await cookies()).get(
    "reel-" + scope + (sample ? "-sample-" + sample : ""),
  )?.value;
  if (cookie) {
    const s = await get<Session>("session", digest(cookie));
    if (s && s.scope === scope) {
      const p = await get<Project>("project", s.pid);
      const active =
        p &&
        p.epoch === s.epoch &&
        p.expires > Date.now() &&
        s.until > Date.now();
      if (active || scope !== "owner") {
        authorized(p, s);
        if (s.scope !== "owner" && !s.actor) s.actor = digest(cookie);
        return { p, s };
      }
    }
  }
  ensure(scope === "owner", "Open your private link again.", 403);
  ensure(
    create,
    "Your Studio session has ended. Copy any unsaved text, allow cookies and reopen Studio or your saved film.",
    403,
  );
  const p = project();
  p.demo = !!sample;
  await init?.(p);
  await set("project", p.id, p);
  return { p, s: await issue(p, "owner", undefined, sample) };
}
export async function mail(
  p: Project,
  email: string,
  recover: boolean,
  locale: Locale = "en-US",
) {
  email = z.email().max(255).parse(email).toLowerCase();
  await limit("email" + email, 5, 600000);
  const target = recover
    ? (await get<{ pid: string }>("account", digest(email)))?.pid
    : p.id;
  const film = target ? await get<Project>("project", target) : undefined;
  if (
    !film ||
    film.expires < Date.now() ||
    (film.email && film.email !== email)
  )
    return {};
  const secret = token(),
    id = digest(secret);
  const pending: Magic = {
    pid: film.id,
    until: Date.now() + 900000,
    email,
    epoch: film.epoch,
  };
  await set("magic", id, pending);
  const resume = hostedOrigin(process.env) + localizedPath("/resume", locale);
  if (local) {
    const url = resume + "#" + secret;
    if (p.id === film.id) return { url };
    // Cross-device mail goes to a local development outbox, never to the requester.
    await mkdir(path.join(root, "mail"), { recursive: true });
    await writeFile(path.join(root, "mail", id + ".txt"), url);
    return {};
  }
  const { error } = await supa(true).auth.signInWithOtp({
    email,
    options: { emailRedirectTo: resume + "?request=" + id },
  });
  ensure(!error, "Email delivery is temporarily unavailable.", 503);
  return {};
}
export async function verify(secret: string, otp: string) {
  const id = local ? digest(secret) : secret;
  const link = await get<Magic>("magic", id);
  ensure(
    link && link.until > Date.now(),
    "This sign-in link has expired. Request another.",
  );
  let user = digest(link.email);
  if (!local) {
    const { data, error } = await supa(true).auth.verifyOtp({
      token_hash: otp,
      type: "email",
    });
    ensure(!error && data.user?.email?.toLowerCase() === link.email);
    user = data.user.id;
  }
  await change<Magic, void>("magic", id, (v) => {
    ensure(v && v.until > Date.now());
    return [undefined, undefined];
  });
  const p = await update(link.pid, (p) => {
    ensure(p.epoch === link.epoch && (!p.email || p.email === link.email));
    if (!p.email) {
      p.epoch++;
      p.expires = Date.now() + day * limits.savedDays;
    }
    p.email = link.email;
    p.user = user;
    return p;
  });
  await set("account", digest(link.email), { pid: p.id });
  await issue(p);
}
