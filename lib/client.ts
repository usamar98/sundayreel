import { campaigns } from "./catalog";
export async function api<T = Record<string, never>>(
  action: string,
  body: object = {},
): Promise<T> {
  const r = await fetch("/api/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  }).catch(() => {
    throw Error("Connection interrupted. Check your internet and try again.");
  });
  const j = await r
    .json()
    .catch(() => ({ error: "Could not connect. Please retry." }));
  if (!r.ok) throw Error(j.error || "Please try again.");
  return j;
}
export const media = (id: string, download = false, gift = false) =>
  "/api/media?id=" +
  encodeURIComponent(id) +
  (download ? "&download=1" : "") +
  (gift ? "&gift=1" : "");
// Private browsing and some in-app browsers deny Web Storage. Editing still works with the session cookie.
export function browserValue(key: string, value?: string | null) {
  try {
    const storage =
      key === "sr-measure" || key.startsWith("sr-erase")
        ? localStorage
        : sessionStorage;
    if (value === null) storage.removeItem(key);
    else if (value !== undefined) storage.setItem(key, value);
    return storage.getItem(key);
  } catch {
    return null;
  }
}
export function tracking() {
  const consent =
    browserValue("sr-measure") === "yes" && navigator.doNotTrack !== "1";
  const campaign = browserValue("sr-campaign") || "";
  return {
    consent,
    campaign: consent && campaigns.includes(campaign) ? campaign : "",
  };
}
export function measure(name: string, ms?: number, demo = false) {
  const prefs = tracking();
  if (prefs.consent)
    void api("event", {
      ...prefs,
      name,
      ms,
      demo,
      path: location.pathname,
    }).catch(() => {});
}
