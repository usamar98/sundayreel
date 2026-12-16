import { consentAllowed } from "./measurement";

// Only public pixel IDs, never API tokens or a customer value.
export function browserConfig(env: Record<string, string | undefined>) {
  const valid = (v: string | undefined, re: RegExp) =>
    v && re.test(v) ? v : undefined;
  const ads = valid(env.GOOGLE_ADS_ID, /^AW-[0-9]{5,20}$/);
  const label = valid(env.GOOGLE_ADS_CONVERSION_LABEL, /^[A-Za-z0-9_-]{5,70}$/);
  return {
    meta: valid(env.META_BROWSER_PIXEL_ID, /^[0-9]{5,30}$/),
    snap: valid(env.SNAP_PIXEL_ID, /^[a-fA-F0-9-]{16,48}$/),
    tiktok: valid(env.TIKTOK_PIXEL_ID, /^[A-Z0-9]{8,40}$/),
    ga: valid(env.GA4_MEASUREMENT_ID, /^G-[A-Z0-9]{5,25}$/),
    ads: ads && label ? ads : undefined,
    label: ads ? label : undefined,
  };
}
export function bridgeEnabled(headers: Headers) {
  return (
    process.env.NEXT_PUBLIC_PIXELS === "1" &&
    process.env.REEL_MODE === "cloud" &&
    process.env.VERIFIED_BRAND === "1" &&
    consentAllowed(headers, true) &&
    headers.get("sec-fetch-site") === "same-origin" &&
    headers.get("sec-fetch-dest") === "iframe" &&
    /(?:^|;\s*)reel-opt-in=1(?:;|$)/.test(headers.get("cookie") ?? "")
  );
}
export const bridgePolicy = [
  "default-src 'none'",
  "frame-ancestors 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
  "script-src 'self' https://connect.facebook.net https://sc-static.net https://analytics.tiktok.com https://www.googletagmanager.com",
  "img-src https://www.facebook.com https://tr.snapchat.com https://analytics.tiktok.com https://www.google-analytics.com https://www.google.com https://www.googleadservices.com https://googleads.g.doubleclick.net",
  "connect-src https://www.facebook.com https://connect.facebook.net https://tr.snapchat.com https://analytics.tiktok.com https://*.tiktok.com https://*.google-analytics.com https://*.analytics.google.com https://*.google.com https://*.googleadservices.com https://*.doubleclick.net",
  "sandbox allow-scripts",
].join("; ");
