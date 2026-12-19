import { englishPath, uiLanguage, germanPaths, privatePaths } from "./locales";
import { translator } from "./translations";
import {
  attribution,
  isVisibleEvent,
  landingEvents,
  safeVisitor,
  type EventKey,
} from "./measurement";
// The routing key only selects a cookie namespace. The API authenticates the
// corresponding session, including for uploads, media and book downloads.
export const adminStudio = () =>
  typeof window !== "undefined" &&
  englishPath(location.pathname) === "/studio" &&
  new URLSearchParams(location.search).get("admin") === "1";
export const sampleMode = () =>
  typeof window !== "undefined" &&
  englishPath(location.pathname) === "/studio" &&
  new URLSearchParams(location.search).get("sample") === "1";
export function sampleKey() {
  if (adminStudio()) return "admin-test";
  if (!sampleMode()) return "";
  const key = new URLSearchParams(location.search).get("template");
  return key && key !== "admin-test" && /^[a-z-]{1,64}$/.test(key) ? key : "1";
}
// A tab may outlive its cookie when another invitation is opened. This marker
// can only reject stale posts. It cannot grant access to any media or project.
const rooms = new Map<string, string>();
// A different tab can change the owner cookie. This id only detects a
// mismatch. The server still derives the actual project from its cookie.
let studioProject: string | undefined;
export function bindStudio(id?: string) {
  studioProject = id;
}
export async function api<T = Record<string, never>>(
  action: string,
  body: object = {},
): Promise<T> {
  const { locale, t } = translator(uiLanguage());
  const scope = "scope" in body ? body.scope : null;
  const room = scope === "invite" || scope === "gift" ? "sr-room-" + scope : "";
  const binding =
    room && action !== "open" ? (rooms.get(room) ?? browserValue(room)) : null;
  const options: RequestInit = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Reel-Locale": locale,
      "X-Reel-Sample": sampleKey(),
      ...(studioProject && !room ? { "X-Reel-Project": studioProject } : {}),
    },
    body: JSON.stringify(binding ? { ...body, binding } : body),
    cache: "no-store",
    keepalive: action === "event",
  };
  async function send() {
    const url = "/api/" + action;
    if (action !== "complete" || typeof AbortSignal.timeout !== "function")
      return fetch(url, options);
    // The server's upload processor has a 60s deadline. If the response is
    // lost, reuse this exact ticket once. A completed ticket returns its
    // saved asset. Never repeat a storage PUT, a payment or another action.
    const signal = AbortSignal.timeout(70_000);
    // A slow response can outlive a successful save. Only look up a receipt
    // for this exact ticket and session. Never race two upload processors.
    const checks: ReturnType<typeof setTimeout>[] = [];
    const receipt = new Promise<Response>((resolve) => {
      const lookup = async () => {
        try {
          const reply = await fetch("/api/upload-receipt", {
            ...options, signal: AbortSignal.timeout(10_000),
          });
          if (!reply.ok) return;
          const saved = await reply.json();
          if (saved?.id && saved?.kind) resolve(Response.json(saved));
        } catch {
          // Keep waiting for the original request if storage is still busy.
        }
      };
      // Mobile connections can also lose the first lookup. Allow a single
      // second check after its timeout, still inside the processor deadline.
      checks.push(setTimeout(lookup, 8_000), setTimeout(lookup, 21_000));
    });
    try {
      return await Promise.race([fetch(url, { ...options, signal }), receipt]);
    } catch (error) {
      if (!signal.aborted) throw error;
      return fetch(url, { ...options, signal: AbortSignal.timeout(70_000) });
    } finally {
      for (const timer of checks) clearTimeout(timer);
    }
  }
  const r = await send().catch(() => {
    throw Error(
      t("Connection interrupted. Check your internet and try again."),
    );
  });
  const invalid = () => Error(t("Could not connect. Please retry."));
  const j = await r.json().catch(() => {
    throw invalid();
  });
  if (!j || typeof j !== "object") throw invalid();
  if (!r.ok) throw Error(t(j.error || "Please try again."));
  if (action === "open" && room && typeof j.binding === "string") {
    rooms.set(room, j.binding);
    browserValue(room, j.binding);
  }
  return j;
}
export const media = (id: string, download = false, gift = false) =>
  "/api/media?id=" +
  encodeURIComponent(id) +
  (download ? "&download=1" : "") +
  (gift ? "&gift=1" : sampleKey() ? "&sample=" + sampleKey() : "");
// Private browsing and some in-app browsers deny Web Storage. Editing still works with the session cookie.
export function browserValue(key: string, value?: string | null) {
  try {
    const storage =
      key === "sr-measure" || key === "sr-visitor" || key.startsWith("sr-erase")
        ? localStorage
        : sessionStorage;
    if (value === null) storage.removeItem(key);
    else if (value !== undefined) storage.setItem(key, value);
    return storage.getItem(key);
  } catch {
    return null;
  }
}
export function allowsMeasurement() {
  return (
    navigator.doNotTrack !== "1" &&
    !(navigator as Navigator & { globalPrivacyControl?: boolean })
      .globalPrivacyControl
  );
}
export function tracking() {
  const consent = !adminStudio() && browserValue("sr-measure") === "yes" && allowsMeasurement();
  if (!consent) return { consent: false, campaign: "" };
  const visitor =
    safeVisitor(browserValue("sr-visitor")) ??
    (typeof globalThis.crypto?.randomUUID === "function"
      ? (browserValue("sr-visitor", crypto.randomUUID()) ?? undefined)
      : undefined);
  let previous: unknown;
  try {
    previous = JSON.parse(browserValue("sr-utm") || "{}");
  } catch {
    previous = {};
  }
  const utm = attribution(previous);
  return {
    consent: true,
    campaign: utm.content || utm.campaign || "",
    visitor,
    attribution: utm,
  };
}
let measured = "";
export function trackPublicPage() {
  if (!tracking().consent) return;
  const path = englishPath(location.pathname);
  if (
    !Object.hasOwn(germanPaths, path) ||
    privatePaths.includes(path) ||
    measured === path
  )
    return;
  measured = path;
  const q = new URLSearchParams(location.search);
  const safe = attribution({
    source: q.get("utm_source"),
    medium: q.get("utm_medium"),
    campaign: q.get("utm_campaign"),
    content: q.get("utm_content"),
  });
  if (Object.values(safe).some(Boolean))
    browserValue("sr-utm", JSON.stringify(safe));
  measure("public_visit");
  if (path !== "/" && path !== "/privacy" && path !== "/help")
    measure("view_content");
}
export function setMeasurement(yes: boolean) {
  browserValue("sr-measure", yes && allowsMeasurement() ? "yes" : "no");
  if (!tracking().consent) {
    measured = "";
    browserValue("sr-visitor", null);
    browserValue("sr-utm", null);
    browserValue("sr-campaign", null);
    if (process.env.NEXT_PUBLIC_PIXELS === "1")
      void import("./pixels").then((m) => m.stop()).catch(() => {});
  } else trackPublicPage();
  const prefs = tracking();
  void api("consent", { ...prefs, yes: prefs.consent }).catch(() => {});
  return prefs.consent;
}
export function measure(name: EventKey) {
  const prefs = tracking();
  const path = englishPath(location.pathname);
  if (
    !prefs.consent ||
    !isVisibleEvent(name) ||
    !Object.hasOwn(germanPaths, path) ||
    privatePaths.includes(path)
  )
    return;
  void api("event", {
    ...prefs,
    name,
    path: location.pathname,
    device: matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop",
  }).catch(() => {});
  if (Object.hasOwn(landingEvents, name)) return;
  if (process.env.NEXT_PUBLIC_PIXELS === "1")
    void import("./pixels").then((m) => m.dispatch(name)).catch(() => {});
}
