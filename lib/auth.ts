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
import {
  requireTestOwner,
  testAccount,
  testMailbox,
  testSessionError,
} from "./admin-test";
import type { Project, Session } from "./model";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
export type Scope = Session["scope"];
type Magic = {
  until: number;
  email: string;
} & ({ adminTest: true } | { adminTest?: false; pid: string; epoch: number });

const testCookie = "reel-owner-admin";

export async function signOutTest() {
  const jar = await cookies();
  const value = jar.get(testCookie)?.value;
  if (value)
    await change<Session, void>("session", digest(value), (session) => [
      session?.verifiedAdmin ? undefined : session,
      undefined,
    ]);
  jar.delete(testCookie);
}
export async function issue(
  p: Project,
  scope: Scope = "owner",
  grant?: string,
  sample = "",
) {
  ensure(!p.adminTest || scope !== "owner");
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
  if (sample === "admin-test") {
    const value = (await cookies()).get(testCookie)?.value;
    ensure(value && testMailbox(), testSessionError, 403);
    const s = await get<Session>("session", digest(value));
    ensure(s?.verifiedAdmin, testSessionError, 403);
    const p = await get<Project>("project", s.pid);
    ensure(p, testSessionError, 403);
    requireTestOwner(p, s);
    return { p, s };
  }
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
    if (s && !s.verifiedAdmin && s.scope === scope) {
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
  ensure(!p.adminTest);
  email = z.email().max(255).parse(email).toLowerCase();
  await limit("email" + email, 5, 600000);
  const target = recover
    ? (await get<{ pid: string }>("account", digest(email)))?.pid
    : p.id;
  const film = target ? await get<Project>("project", target) : undefined;
  if (
    !film ||
    film.adminTest ||
    film.expires < Date.now() ||
    (film.email && film.email !== email)
  )
    return {};
  return sendMagic(
    {
      pid: film.id,
      until: Date.now() + 900000,
      email,
      epoch: film.epoch,
    },
    locale,
    p.id === film.id,
  );
}

export async function requestTestLink(input: string, locale: Locale) {
  const email = input.trim().toLowerCase();
  // Never disclose which mailbox is configured or return a test credential.
  if (!email || email !== testMailbox()) return {};
  await limit("admin-link:" + email, 5, 600000);
  return sendMagic(
    { adminTest: true, email, until: Date.now() + 900000 },
    locale,
    false,
  );
}

async function sendMagic(pending: Magic, locale: Locale, sameFilm: boolean) {
  const { email } = pending;
  const secret = token(),
    id = digest(secret);
  await set("magic", id, pending);
  const resume = hostedOrigin(process.env) + localizedPath("/resume", locale);
  if (local) {
    const url = resume + "#" + secret;
    if (sameFilm && !pending.adminTest) return { url };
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

// This is the only issuer of test sessions. A regular owner, even with the
// same email, never inherits this project or its zero-dollar export rights.
async function openTestStudio(email: string, user: string) {
  ensure(email === testMailbox() && user);
  const key = testAccount(email, user);
  const previous = await get<{ pid: string }>("account", key);
  let film = previous ? await get<Project>("project", previous.pid) : undefined;
  if (!film || film.expires <= Date.now()) {
    film = project();
    film.adminTest = true;
    film.email = email;
    film.user = user;
    film.epoch = 1;
    film.expires = Date.now() + day * limits.savedDays;
    await set("project", film.id, film);
    await set("account", key, { pid: film.id });
  } else {
    ensure(film.adminTest && film.user === user && film.email === email);
    if (film.adminAI)
      await update(film.id, (v) => {
        v.adminAI = false;
      });
  }
  const value = token();
  const until = Math.min(film.expires, Date.now() + 8 * 3600000);
  const session: Session = {
    pid: film.id,
    epoch: film.epoch,
    scope: "owner",
    until,
    verifiedAdmin: user,
  };
  await signOutTest();
  await set("session", digest(value), session);
  (await cookies()).set(testCookie, value, {
    httpOnly: true,
    secure: !local,
    sameSite: "lax",
    path: "/",
    expires: new Date(until),
  });
}

export async function verify(secret: string, otp: string) {
  const id = local ? digest(secret) : secret;
  const link = await get<Magic>("magic", id);
  ensure(
    link && link.until > Date.now(),
    "This sign-in link has expired. Request another.",
  );
  if (link.adminTest) ensure(link.email === testMailbox());
  let user = digest(link.email);
  if (!local) {
    const { data, error } = await supa(true).auth.verifyOtp({
      token_hash: otp,
      type: "email",
    });
    ensure(!error && data.user?.email?.toLowerCase() === link.email);
    if (link.adminTest)
      ensure(data.user.email_confirmed_at && !data.user.is_anonymous);
    user = data.user.id;
  }
  await change<Magic, void>("magic", id, (v) => {
    ensure(
      v &&
        v.until > Date.now() &&
        v.email === link.email &&
        v.adminTest === link.adminTest,
    );
    return [undefined, undefined];
  });
  if (link.adminTest) {
    await openTestStudio(link.email, user);
    return { adminTest: true };
  }
  const p = await update(link.pid, (p) => {
    ensure(!p.adminTest);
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
  return {};
}
