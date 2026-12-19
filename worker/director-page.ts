// Browser-only code bundled for a blank page inside the private recording
// worker. No customer browser, FAL_KEY, microphone or camera access.
import { createFalClient } from "@fal-ai/client";
import { wma } from "@fal-ai/client/realtime";

export type Recording = { model: string; config: object; seconds: number };
declare global {
  interface Window {
    captureDirector(input: Recording): Promise<void>;
    sendSignal(input: object): Promise<unknown>;
    storePart(data: string): Promise<void>;
  }
}

window.captureDirector = async ({ model, config, seconds }) => {
  const fal = createFalClient({
    fetch: async (url, init) => {
      // The SDK has no direct Internet access. The application authorizes
      // signaling for this worker run and this exact model.
      const body = JSON.parse(String(init?.body));
      const endpoint = String(url);
      if (init?.method !== "POST" || (body.app_id && body.app_id !== model))
        throw Error("Unexpected model");
      let request;
      if (endpoint === "https://wma.fal.run/ice") request = { path: "ice" };
      else if (
        endpoint === "https://wma.fal.run/session" &&
        body.type === "offer"
      )
        request = { path: "session", sdp: body.sdp };
      else if (endpoint === "https://wma.fal.run/session/heartbeat")
        request = { path: "heartbeat", session: body.session_id };
      else throw Error("Unexpected signal");
      return Response.json(await window.sendSignal(request));
    },
  });
  if (!MediaRecorder.isTypeSupported("video/webm;codecs=vp8"))
    throw Error("No recorder");
  const video = document.createElement("video");
  video.muted = video.playsInline = true;
  document.body.append(video);
  let configured = false,
    stopped = false,
    generated = 0,
    frames = 0,
    first = -1,
    last = -1;
  let recorder: MediaRecorder | undefined,
    saving = Promise.resolve();
  let finish!: () => void, fail!: () => void;
  const recorded = new Promise<void>((resolve, reject) => {
    finish = resolve;
    fail = () => reject(Error("Capture interrupted"));
  });
  let watchdog = setTimeout(fail, 135_000);
  const check = (_time: number, frame: VideoFrameCallbackMetadata) => {
    if (stopped) return;
    if (configured && video.videoWidth && !recorder) {
      first = frame.mediaTime;
      const track = (video.srcObject as MediaStream).getVideoTracks()[0];
      recorder = new MediaRecorder(new MediaStream([track]), {
        mimeType: "video/webm;codecs=vp8",
        videoBitsPerSecond: 4_000_000,
      });
      recorder.onerror = fail;
      recorder.ondataavailable = (e) => {
        if (!e.data.size) return;
        saving = saving
          .then(async () => {
            const bytes = new Uint8Array(await e.data.arrayBuffer());
            let raw = "";
            for (let i = 0; i < bytes.length; i += 16384)
              raw += String.fromCharCode(...bytes.subarray(i, i + 16384));
            await window.storePart(btoa(raw));
          })
          .catch(fail);
      };
      recorder.onstop = () => {
        if (!stopped) fail();
        else void saving.then(finish);
      };
      recorder.start(1000);
    }
    if (recorder) {
      frames++;
      if (last >= 0 && frame.mediaTime - last > 1.5) return fail();
      last = frame.mediaTime;
      if (last - first >= seconds + 0.55) {
        if (frames < seconds * 15) return fail();
        stopped = true;
        recorder.stop();
        session.send({ type: "stop" });
        return;
      }
    }
    video.requestVideoFrameCallback(check);
  };
  const session = fal.realtime.open(wma(model), {
    receive: ["video", "audio"],
    negotiationTimeoutMs: 105_000,
    onMedia(stream) {
      // A peer can publish the audio track before video on the same stream.
      // The SDK emits each stream only once.
      const attach = () => {
        if (stopped || video.srcObject || !stream.getVideoTracks().length)
          return;
        video.srcObject = stream;
        video.requestVideoFrameCallback(check);
        void video.play().catch(fail);
      };
      stream.addEventListener("addtrack", attach);
      attach();
    },
    onData(raw) {
      try {
        const msg = JSON.parse(raw);
        if (msg.type === "configured") {
          if (configured || msg.enable_safety_checker === false) return fail();
          configured = true;
          clearTimeout(watchdog);
          watchdog = setTimeout(fail, (seconds + 20) * 1000);
        }
        if (msg.type === "chunk") {
          generated += Number(msg.playback_seconds);
          if (generated > seconds + 20) fail();
        }
        if (["error", "prompt_rejected", "audio_rejected"].includes(msg.type))
          fail();
      } catch {
        fail();
      }
    },
    onState(state) {
      if (!stopped && (state === "closed" || state === "failed")) fail();
    },
    onError() {
      if (!stopped) fail();
    },
  });
  try {
    session.send(config);
    await recorded;
  } finally {
    clearTimeout(watchdog);
    if (!stopped) {
      stopped = true;
      if (recorder?.state === "recording") recorder.stop();
      try {
        session.send({ type: "stop" });
      } catch {}
    }
    video.srcObject = null;
    await session.close();
  }
};
