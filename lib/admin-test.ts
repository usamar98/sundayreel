import { z } from "zod";
import { cloud, digest, ensure, local } from "./db";
import type { Project, Session } from "./model";

// A single exact mailbox, never a wildcard, public setting or user metadata.
// Only isolated loopback tests may use the file-based mail adapter.
export function testMailbox() {
  if (process.env.ENABLE_ADMIN_TEST_MODE !== "1") return;
  const email = process.env.ADMIN_TEST_EMAIL?.trim().toLowerCase();
  if (!email || !z.email().safeParse(email).success) return;
  if (local && process.env.REEL_STAGE === "local" && email.endsWith(".test"))
    return email;
  if (cloud && !email.endsWith(".test") && !email.endsWith("@example.com"))
    return email;
}

export const testAccount = (email: string, user: string) =>
  digest("admin-test:" + user + ":" + email);

export const testSessionError = "Sign in again to continue your admin test.";

export function requireTestOwner(p: Project, s: Session) {
  ensure(
    p.adminTest === true &&
      !!p.email &&
      p.email === testMailbox() &&
      !!p.user &&
      s.verifiedAdmin === p.user &&
      s.scope === "owner" &&
      s.pid === p.id &&
      s.epoch === p.epoch &&
      s.until > Date.now() &&
      p.expires > Date.now(),
    testSessionError,
    403,
  );
}

// Test projects start with provider calls off. Each optional operation still
// needs the same provider settings, consent and budget as a customer film.
export const providersAllowed = (p: Project) =>
  !p.adminTest || p.adminAI === true;
