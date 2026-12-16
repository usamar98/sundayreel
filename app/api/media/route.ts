import { mediaName } from "@/lib/brand";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { allowedFile, usage } from "@/lib/projects";
import { bucket, disk } from "@/lib/store";
import { cloud, ensure } from "@/lib/db";
import { limits } from "@/lib/catalog";
import { open, stat } from "node:fs/promises";

// Browser seeks often cancel an outstanding range while the next read is in flight.
async function fileRange(file: string, start: number, end: number) {
  const handle = await open(file, "r");
  let position = start;
  let stopped = false;
  const close = async () => {
    if (stopped) return;
    stopped = true;
    await handle.close();
  };
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (stopped) return;
      try {
        const block = new Uint8Array(Math.min(end - position + 1, 65536));
        const { bytesRead } = await handle.read(
          block,
          0,
          block.length,
          position,
        );
        if (stopped) return;
        if (bytesRead) controller.enqueue(block.subarray(0, bytesRead));
        position += bytesRead;
        if (!bytesRead || position > end) {
          controller.close();
          await close();
        }
      } catch {
        if (!stopped) controller.error(new Error("Media stream interrupted."));
        await close();
      }
    },
    cancel: close,
  });
}
export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams,
      id = q.get("id") || "",
      download = q.has("download");
    ensure(id);
    const { p, s } = await auth(
      q.has("gift") ? "gift" : "owner",
      false,
      q.get("sample") || "",
    );
    const type = allowedFile(p, s, id, download, q.get("book") === "1");
    const name = mediaName(
      type,
      p.jobs.some((job) => job.vertical === id),
    );
    const headers = new Headers({
      "Content-Type": type,
      "Cache-Control": "private, no-store",
      "Accept-Ranges": "bytes",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
    });
    if (download)
      headers.set("Content-Disposition", 'attachment; filename="' + name + '"');
    if (cloud) {
      const { data, error } = await bucket().createSignedUrl(
        id,
        limits.linkSeconds,
        download ? { download: name } : {},
      );
      ensure(data && !error);
      await usage(p, "delivery", 1, "signed access");
      return new Response(null, {
        status: 307,
        headers: {
          Location: data.signedUrl,
          "Cache-Control": "private, no-store",
        },
      });
    }
    const file = disk(id),
      size = (await stat(file)).size;
    const range = req.headers.get("range")?.match(/^bytes=(\d+)-(\d*)$/);
    const start = range ? Number(range[1]) : 0,
      end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end || start >= size)
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": "bytes */" + size },
      });
    if (range)
      headers.set("Content-Range", "bytes " + start + "-" + end + "/" + size);
    headers.set("Content-Length", String(end - start + 1));
    if (type === "video/mp4")
      await usage(p, "delivery", end - start + 1, "bytes requested");
    const body =
      req.method === "HEAD" ? null : await fileRange(file, start, end);
    return new Response(body, { status: range ? 206 : 200, headers });
  } catch {
    return new Response(null, { status: 404 });
  }
}
