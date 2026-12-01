import planJson from "../scene-plan.json";

export interface VideoConfig {
  id: string;
  title: string;
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
  language: string;
  outputFormat: "mp4" | "webm";
  templateVersion: string;
  /** Music grid: frames per beat. */
  beatFrames: number;
}

// durationInFrames is derived from scene-plan.json, so re-timing scenes (scripts/align-vo.ts) never drifts.
const total = (planJson as { duration_in_frames: number }[]).reduce((a, s) => a + s.duration_in_frames, 0);

export const videoConfig: VideoConfig = {
  id: "royal-feel-001",
  title: "Royal Feel Laminate — Ghar ko Royal Banao",
  width: 1080,
  height: 1920,
  fps: 30,
  durationInFrames: total,
  language: "hi-Latn",
  outputFormat: "mp4",
  templateVersion: "royal-reel@1.0.0",
  beatFrames: 15,
};
