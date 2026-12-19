// The Trigger indexer also imports the config. Never start esbuild on a worker.
export async function bundleDirector() {
  const { build } = await import("esbuild");
  await build({
    entryPoints: ["worker/director-page.ts"],
    outfile: "worker/assets/director-client.js",
    bundle: true,
    platform: "browser",
    format: "iife",
    minify: true,
  });
}
