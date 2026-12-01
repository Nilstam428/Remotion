import { interpolate } from "remotion";

/** Per-file SFX gain (keeps the summed mix below 0 dBFS with VO at 0.8; verified on the rendered mix). */
export const SFX_VOLUME: Record<string, number> = {
  "audio/sfx/glitch.wav": 0.32,
  "audio/sfx/alert.wav": 0.36,
  "audio/sfx/notif.wav": 0.34,
  "audio/sfx/whoosh.wav": 0.38,
  "audio/sfx/impact.wav": 0.5,
  "audio/sfx/success.wav": 0.36,
  "audio/sfx/tick.wav": 0.3,
  "audio/sfx/typing.wav": 0.34,
};

export const VO_VOLUME = 0.8;

export interface DuckingOptions {
  base: number;
  preDropBase: number;
  dropFrame: number;
  ducked: number;
  attack: number;
  release: number;
}

export const DEFAULT_DUCKING: DuckingOptions = {
  base: 0.44,
  preDropBase: 0.55,
  dropFrame: 300,
  ducked: 0.17,
  attack: 4,
  release: 8,
};

/** Builds a per-frame music volume curve that ducks under narration intervals. */
export const buildDuckingCurve = (totalFrames: number, voIntervals: [number, number][], o: DuckingOptions = DEFAULT_DUCKING): Float32Array => {
  const curve = new Float32Array(totalFrames);
  for (let f = 0; f < totalFrames; f++) {
    let duck = 0;
    for (const [a, b] of voIntervals) {
      const d = interpolate(f, [a - o.attack, a, b, b + o.release], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      duck = Math.max(duck, d);
    }
    const base = f < o.dropFrame ? o.preDropBase : o.base;
    curve[f] = base + (o.ducked - base) * duck;
  }
  return curve;
};
