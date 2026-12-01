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

// Set id / title / durationInFrames at Gate 0. durationInFrames must equal Σ scene-plan.json durations (gate:2).
export const videoConfig: VideoConfig = {
  id: "project-xxx",
  title: "Untitled explainer",
  width: 1920,
  height: 1080,
  fps: 30,
  durationInFrames: 300,
  language: "en",
  outputFormat: "mp4",
  templateVersion: "explainer@1.0.0",
  beatFrames: 15,
};
