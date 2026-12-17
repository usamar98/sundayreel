import { brandConfig, canonicalOrigin } from "./brand";
import { englishPath, germanPaths, privatePaths } from "./locales";

// Never ship this compatibility allowlist as part of client-side brand metadata.
export const previousHost = "sundayreel.vercel.app";
const primaryHost = new URL(canonicalOrigin).hostname;
export const aliases = [brandConfig.domain, previousHost];
const productionHosts = [primaryHost, ...aliases];
export function production(env: NodeJS.ProcessEnv) {
  if (env.REEL_STAGE === "staging" || env.REEL_STAGE === "local") return false;
  return env.VERCEL_ENV
    ? env.VERCEL_ENV === "production"
    : !env.VERCEL && env.REEL_STAGE === "production";
}
export function hostedOrigin(env: NodeJS.ProcessEnv) {
  const configured = env.NEXT_PUBLIC_ORIGIN?.trim().replace(/\/+$/, "");
  const preview =
    env.VERCEL_ENV === "preview" || env.VERCEL_ENV === "development";
  // A preview must never inherit production callbacks or send private grants there.
  const site =
    preview && env.VERCEL_URL
      ? "https://" + env.VERCEL_URL
      : configured ||
        (production(env)
          ? canonicalOrigin
          : env.VERCEL_URL
            ? "https://" + env.VERCEL_URL
            : "http://127.0.0.1:3210");
  const url = new URL(site);
  const loopback = /^(127\.0\.0\.1|localhost)$/.test(url.hostname);
  if (
    url.origin !== site ||
    (!loopback && url.protocol !== "https:") ||
    ((env.VERCEL || env.REEL_MODE === "cloud") && loopback) ||
    ((preview || env.REEL_STAGE === "staging") &&
      productionHosts.includes(url.hostname))
  ) {
    throw Error("Configure a valid site origin for this environment.");
  }
  return url.origin;
}
export function allowedDeployments(env: NodeJS.ProcessEnv) {
  return [
    ...(production(env) ? productionHosts : []),
    ...(env.VERCEL
      ? [
          env.VERCEL_URL,
          env.VERCEL_BRANCH_URL,
          ...(production(env) ? [env.VERCEL_PROJECT_PRODUCTION_URL] : []),
        ]
      : []),
  ];
}
export function redirectDestination(
  host: string | null,
  method: string,
  path: string,
  query: string,
  env: NodeJS.ProcessEnv = process.env,
) {
  if (
    env.ENABLE_DOMAIN_REDIRECTS !== "1" ||
    !production(env) ||
    !host ||
    !aliases.includes(host.toLowerCase()) ||
    (method !== "GET" && method !== "HEAD") ||
    hostedOrigin(env) !== canonicalOrigin
  )
    return;
  const route = englishPath(path);
  // Only known public routes have a bilingual mapping. Unknown routes, auth,
  // private grants, payment callbacks, APIs and media stay on the issuing host.
  if (!Object.hasOwn(germanPaths, route) || privatePaths.includes(route))
    return;
  const params = new URLSearchParams(query);
  for (const [key, value] of params) {
    if (
      !/^(utm_[a-z0-9_]+|gclid|gbraid|wbraid|fbclid|ttclid|msclkid|sccid|dclid|story|category|lang|page|t|ref|v)$/i.test(
        key,
      ) ||
      value.length > 512 ||
      /[\x00-\x1f#]|(?:token|secret|request|password|code)=/i.test(value)
    )
      return;
  }
  const dest = new URL(canonicalOrigin);
  dest.pathname = path;
  dest.search = query;
  // An explicit empty fragment prevents browsers inheriting an unseen hash.
  return dest.href + "#";
}
