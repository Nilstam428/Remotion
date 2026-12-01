// Frame-driven animation helpers (no CSS keyframes, no timers). Promoted to shared/animations/.
import { interpolate, random, spring } from "remotion";
import { springs } from "./tokens";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type SpringConfig = { damping: number; mass?: number; stiffness?: number };

/** Kinetic "slam" entrance: scale 1.4→1, blur 14→0, opacity 0→1, starting at frame `at`. */
export const slam = (frame: number, at: number, fps: number, from = 1.4, config: SpringConfig = springs.slam) => {
  const s = spring({ frame: frame - at, fps, config });
  return {
    progress: s,
    visible: frame >= at,
    opacity: interpolate(frame, [at, at + 3], [0, 1], clamp),
    scale: interpolate(s, [0, 1], [from, 1]),
    blur: interpolate(s, [0, 1], [14, 0], clamp),
  };
};

/** Simple spring 0→1 starting at `at`. */
export const springAt = (frame: number, at: number, fps: number, config: SpringConfig = springs.snappy): number =>
  spring({ frame: frame - at, fps, config });

/** Linear 1→0 fade over [start, start+len]. */
export const fadeOut = (frame: number, start: number, len: number): number =>
  interpolate(frame, [start, start + len], [1, 0], clamp);

export const fadeIn = (frame: number, start: number, len: number): number =>
  interpolate(frame, [start, start + len], [0, 1], clamp);

/** Deterministic decaying camera shake. */
export const shake = (frame: number, at: number, dur: number, amp: number, seed: string) => {
  if (frame < at || frame > at + dur) return { x: 0, y: 0 };
  const k = 1 - (frame - at) / dur;
  return {
    x: (random(`${seed}-x-${frame}`) * 2 - 1) * amp * k,
    y: (random(`${seed}-y-${frame}`) * 2 - 1) * amp * k,
  };
};

/** Combine several shakes. */
export const addShakes = (...s: { x: number; y: number }[]) => s.reduce((a, b) => ({ x: a.x + b.x, y: a.y + b.y }), { x: 0, y: 0 });

/** Exponential decay pulse on every beat (0..1). */
export const beatPulse = (absFrame: number, beatFrames = 15, decay = 0.28): number =>
  Math.exp(-(((absFrame % beatFrames) + beatFrames) % beatFrames) * decay);

/** Typewriter: number of characters visible. */
export const typed = (frame: number, start: number, end: number, length: number): number =>
  Math.round(interpolate(frame, [start, end], [0, length], clamp));
