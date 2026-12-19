// Deliberately offline: a second peer in the same Chromium process supplies
// moving test frames. It cannot receive a customer photo or use a fal key.
import { readFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { directorModel, directorPlan } from "../lib/director-plan";
import { append, empty } from "../lib/timeline";
import { recordPage } from "./director";
import { encode } from "./encode";
import { inspect } from "./render";

export async function checkDirectorRecording(channel?: string, full = false) {
  const { chromium } = await import("playwright");
  const dir = await mkdtemp(path.join(tmpdir(), "director-check-"));
  const browser = await chromium.launch({ headless: true, channel });
  try {
    const page = await browser.newPage();
    await page.route("**/*", (route) => route.abort());
    const bundle = await readFile("worker/assets/director-client.js", "utf8");
    let d = append(empty(), "fixture", "A morning by the lake.");
    d.name = "A film test";
    const seconds = full ? 90 : 15;
    if (full) {
      for (let i = 1; i < 6; i++) {
        d = append(d, "fixture", "Chapter " + (i + 1));
        d.scenes[i].hold = 15;
      }
    }
    const config = directorPlan(
      d,
      [{ photo: "fixture", url: "https://example.invalid/a.jpg" }],
      seconds,
    );
    let opens = 0,
      beats = 0;
    const bytes = await encode(
      dir,
      {
        draft: d,
        directorSeconds: seconds,
        vertical: full,
        height: full ? 1080 : 360,
      },
      {
        load: async () => {
          throw Error("A Director video must not load photo frames");
        },
        progress: async () => {},
        capture: async (file) =>
          recordPage(
            page,
            bundle,
            { model: directorModel, config, seconds },
            file,
            async (body) => {
              const msg = body as { path: string; sdp: string };
              if (msg.path === "ice")
                return { ice_servers: [{ urls: "stun:127.0.0.1:3478" }] };
              if (msg.path === "heartbeat") {
                beats++;
                return { alive: true };
              }
              if (msg.path !== "session" || opens++)
                throw Error("Unexpected request");
              return page.evaluate(
                async ({ sdp, count }) => {
                  const remote = new RTCPeerConnection({ iceServers: [] });
                  const surface = document.createElement("canvas");
                  surface.width = 640;
                  surface.height = 360;
                  const context = surface.getContext("2d")!;
                  let frame = 0;
                  const timer = setInterval(() => {
                    context.fillStyle = "#704329";
                    context.fillRect(0, 0, 640, 360);
                    context.fillStyle = "#ffddad";
                    context.fillRect(frame++ % 590, 112, 50, 86);
                  }, 1000 / 24);
                  remote.ondatachannel = (e) => {
                    e.channel.onmessage = (event) => {
                      const data = JSON.parse(event.data);
                      if (
                        data.type === "configure" &&
                        data.script?.length === count
                      )
                        e.channel.send(
                          JSON.stringify({
                            type: "configured",
                            enable_safety_checker: true,
                          }),
                        );
                      if (data.type === "stop") clearInterval(timer);
                    };
                  };
                  const stream = surface.captureStream(24);
                  remote.addTrack(stream.getVideoTracks()[0], stream);
                  await remote.setRemoteDescription({ type: "offer", sdp });
                  await remote.setLocalDescription(await remote.createAnswer());
                  if (remote.iceGatheringState !== "complete")
                    await new Promise<void>((r) => {
                      remote.onicegatheringstatechange = () => {
                        if (remote.iceGatheringState === "complete") r();
                      };
                    });
                  return {
                    session_id: "local",
                    type: "answer",
                    sdp: remote.localDescription!.sdp,
                  };
                },
                { sdp: msg.sdp, count: d.scenes.length },
              );
            },
          ),
        save: async (kind, content) => {
          await writeFile(path.join(dir, kind), content);
        },
      },
    );
    const result = await inspect("output", dir);
    const portrait = full ? await inspect("vertical", dir) : undefined;
    if (
      opens !== 1 ||
      !beats ||
      Number(result.streams[0].nb_frames) !== seconds * 24 ||
      (portrait && Number(portrait.streams[0].nb_frames) !== 30 * 24) ||
      !(await readFile(path.join(dir, "vtt"), "utf8")).includes(
        full ? "00:01:30.000" : "00:00:15.000",
      )
    )
      throw Error("Incomplete loopback");
    return {
      seconds: +result.format.duration,
      bytes,
      frames: result.streams[0].nb_frames,
      portraitFrames: portrait?.streams[0].nb_frames,
      opens,
      beats,
      codecs: result.streams.map((s) => s.codec_name),
    };
  } finally {
    await browser.close();
    await rm(dir, { recursive: true, force: true });
  }
}
