import { defineConfig } from "@trigger.dev/sdk";
import { additionalFiles, aptGet } from "@trigger.dev/build/extensions/core";
import { playwright } from "@trigger.dev/build/extensions/playwright";
import { bundleDirector } from "./scripts/bundle-director";

export default defineConfig({
  project: "proj_fusohckoyysbikwmvgbu",
  dirs: ["./trigger"],
  runtime: "node-22",
  maxDuration: 1050,
  retries: { default: { maxAttempts: 1 } },
  build: {
    external: [
      "@napi-rs/canvas",
      "sharp",
      "@ffmpeg-installer/ffmpeg",
      "@ffprobe-installer/ffprobe",
    ],
    extensions: [
      { name: "director-client", onBuildStart: bundleDirector },
      playwright({ browsers: ["chromium"], headless: true, version: "1.66.0" }),
      aptGet({ packages: ["fonts-dejavu-core"] }),
      additionalFiles({
        files: [
          "./worker/assets/director-client.js",
          "./worker/assets/instruments/*.pcm",
          "./public/stills/0.webp",
          "./public/stills/1.webp",
          "./public/stills/2.webp",
        ],
      }),
    ],
  },
});
