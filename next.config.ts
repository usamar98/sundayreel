import { germanPaths } from "./lib/locales";
import type { NextConfig } from "next";
import { bridgePolicy, browserConfig } from "./lib/pixel-bridge";
const privateHeaders = [
  { key: "Cache-Control", value: "private, no-store" },
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
];
const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  // Dynamic transcript paths need to ship with serverless example routes.
  outputFileTracingIncludes: { "/examples/*": ["./public/films/*.vtt"] },
  // The canonical link and localized metadata must be in the initial head for simple crawlers.
  htmlLimitedBots: /.*/,
  serverExternalPackages: [
    "@ffmpeg-installer/ffmpeg",
    "@ffprobe-installer/ffprobe",
    "postgres",
    "sharp",
    "heic-convert",
    "music-metadata",
    "file-type",
    "stripe",
    "openai",
    "@supabase/supabase-js",
  ],
  async rewrites() {
    // Same-origin relative rewrites preserve the locale set in Proxy, including on loopback.
    return {
      beforeFiles: Object.entries(germanPaths).map(([destination, source]) => ({
        source,
        destination,
      })),
    };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), geolocation=(), microphone=(self)",
          },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline'" +
              (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "") +
              "; style-src 'self' 'unsafe-inline'; connect-src 'self' https://*.supabase.co; img-src 'self' blob: data: https://*.supabase.co; media-src 'self' blob: https://*.supabase.co; frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
          },
        ],
      },
      {
        source: "/measurement",
        headers: [
          ...privateHeaders,
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Content-Security-Policy",
            value:
              process.env.NEXT_PUBLIC_PIXELS === "1" &&
              process.env.REEL_MODE === "cloud" &&
              process.env.VERIFIED_BRAND === "1" &&
              Object.values(browserConfig(process.env)).some(Boolean)
                ? bridgePolicy
                : "default-src 'none'; frame-ancestors 'none'",
          },
        ],
      },
      ...["api", "studio", "gift", "contribute", "resume"].map((path) => ({
        source: "/" + path + "/:path*",
        headers: privateHeaders,
      })),
    ];
  },
};
export default config;
