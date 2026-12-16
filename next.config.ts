import type { NextConfig } from "next";
const privateHeaders = [
  { key: "Cache-Control", value: "private, no-store" },
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
];
const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  serverExternalPackages: [
    "postgres",
    "sharp",
    "heic-convert",
    "music-metadata",
    "file-type",
    "stripe",
    "openai",
    "@supabase/supabase-js",
  ],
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
            value: "camera=(), geolocation=(), microphone=(self)",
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
      ...["api", "studio", "gift", "contribute", "resume"].map((path) => ({
        source: "/" + path + "/:path*",
        headers: privateHeaders,
      })),
    ];
  },
};
export default config;
