import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Draft } from "../lib/timeline";
import { render } from "./render";

// Both runners use the same encoder, validation, soundtrack and frame timing.
// The hosted runner receives only the inputs for this one approved cut.
export type Cut = {
  directorSeconds?: number;
  draft: Draft;
  height: number;
  uploadLimit?: number;
  vertical: boolean;
};

export function inputIds(draft: Draft) {
  return [
    ...new Set(
      draft.scenes.flatMap((s) =>
        [s.photo, s.pair, s.voice, s.clip].filter((id): id is string => !!id),
      ),
    ),
  ];
}

export async function encode(
  work: string,
  cut: Cut,
  io: {
    capture?: (destination: string, seconds: number) => Promise<void>;
    load: (id: string) => Promise<Buffer>;
    progress: (done: number) => Promise<void>;
    save: (
      kind: "output" | "vertical" | "vtt",
      bytes: Buffer,
      type: string,
    ) => Promise<void>;
  },
) {
  const dir = await mkdtemp(path.join(work, "render-"));
  try {
    const files = new Map<string, string>();
    const ids = cut.directorSeconds ? [...new Set(cut.draft.scenes.map(s=>s.voice).filter((id):id is string=>!!id))] : inputIds(cut.draft);
    for (const id of ids) {
      // Use generated filenames only, even if an asset identifier is corrupt.
      const file = path.join(dir, "input-" + files.size);
      await writeFile(file, await io.load(id));
      files.set(id, file);
    }
    let directorFile: string | undefined;
    if(cut.directorSeconds){
      if(!io.capture) throw Error("Director recording requires the hosted worker");
      directorFile=path.join(dir,"director.webm");
      await io.capture(directorFile,cut.directorSeconds);
    }
    const options = {
      directorFile,
      d: cut.draft,
      dir,
      files,
      signal: AbortSignal.timeout(900000),
      height: cut.height,
      uploadLimit: cut.uploadLimit,
      progress: io.progress,
    };
    const main = await render(options);
    const portrait = cut.vertical
      ? await render({ ...options, vertical: true, progress: undefined })
      : null;
    await io.progress(cut.draft.scenes.length);
    const movie = await readFile(main.file);
    await io.save("output", movie, "video/mp4");
    await io.save("vtt", Buffer.from(main.captions), "text/vtt");
    if (portrait)
      await io.save("vertical", await readFile(portrait.file), "video/mp4");
    return movie.length;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
