import { brand, bridgeSignal } from "@/lib/brand";
import { bridgeEnabled, browserConfig, bridgePolicy } from "@/lib/pixel-bridge";

export const dynamic = "force-dynamic";
export function GET(req: Request) {
  const config = browserConfig(process.env);
  if (
    !bridgeEnabled(req.headers) ||
    new URL(req.url).search ||
    !Object.values(config).some(Boolean)
  ) {
    return new Response(null, {
      status: 404,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  }
  // Sandbox also enforced by CSP, even if this document is opened directly.
  const settings = encodeURIComponent(
    JSON.stringify({ ...config, brand, ready: bridgeSignal }),
  );
  return new Response(
    '<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>' +
      brand +
      '</title><script src="/measurement.js" data-settings="' +
      settings +
      '"></script>',
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
        "X-Frame-Options": "SAMEORIGIN",
        "Content-Security-Policy": bridgePolicy,
        "X-Robots-Tag": "noindex, nofollow, noarchive",
      },
    },
  );
}
