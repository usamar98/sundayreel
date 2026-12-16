// Vercel sets these exact project/deployment hosts. Never trust a wildcard or forwarded client host.
export function trustedSite(
  source: string | null,
  host: string | null,
  local: boolean,
  canonical: string,
  deployment: (string | undefined)[] = [],
) {
  if (!host || !source) return false;
  if (local)
    return (
      /^(127\.0\.0\.1|localhost):\d+$/.test(host) && source === "http://" + host
    );
  if (source !== "https://" + host) return false;
  return (
    source === canonical ||
    deployment.some((name) => name && /^[\w.-]+$/.test(name) && host === name)
  );
}
