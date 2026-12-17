import type { Asset, Draft, Scene } from "./timeline";

export type Reading = { scene: string; id: string; seconds: number };
export type Voice = "female" | "male";

// A scene with a personal recording, an intentional mute or a clip containing
// sound keeps that choice. Older uploads with unknown audio are protected too.
export function canRead(scene: Scene, assets: Asset[]) {
  if (scene.muted || scene.voice || !scene.line.trim()) return false;
  if (!scene.clip) return true;
  const video = assets.find((a) => a.id === scene.clip);
  return !!video?.animation || video?.hasAudio === false;
}
export function voiceOf(d: Draft): Voice | undefined {
  return d.narration === "male" || d.narration === "female"
    ? d.narration
    : undefined;
}

// Keep the editor, locks, voice-note allowance and member recordings intact.
// Only the browser cut and the immutable render snapshot get this extra layer.
export function withReadings(d: Draft, readings: Reading[]): Draft {
  if (!voiceOf(d) || !readings.length) return d;
  return {
    ...d,
    scenes: d.scenes.map((scene, i) => {
      const take = readings.find((r) => r.scene === scene.id);
      if (
        scene.voice ||
        scene.muted ||
        !take ||
        take.seconds > (i ? scene.hold : 15)
      )
        return scene;
      return { ...scene, voice: take.id, trim: 0, audioLength: take.seconds };
    }),
  };
}
