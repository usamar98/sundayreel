// Server-only. A mailbox on the new domain requires an explicit per-address
// verification record. Keep the existing configured support inbox until then.
import { brand, brandConfig } from "./brand";
export function mailboxes(env: NodeJS.ProcessEnv = process.env) {
  const verified = new Set(
    (env.VERIFIED_MAILBOXES || "")
      .toLowerCase()
      .split(",")
      .map((s) => s.trim()),
  );
  function active(address?: string) {
    const email = address?.trim() || "";
    if (!/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(email)) return "";
    if (
      email.toLowerCase().endsWith("@" + brandConfig.domain) &&
      !verified.has(email.toLowerCase())
    )
      return "";
    return email;
  }
  return {
    displayName: brand,
    hello: active(env.HELLO_EMAIL),
    support: active(env.SUPPORT_EMAIL) || active(env.NEXT_PUBLIC_SUPPORT),
    privacy: active(env.PRIVACY_EMAIL),
    sender: active(env.SENDER_EMAIL),
  };
}
