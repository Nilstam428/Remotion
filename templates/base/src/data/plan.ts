// Typed accessors over the canonical scene-plan.json + measured VO timings (single source of truth).
// Code imports the plan directly, so scene timing in code can never drift from the approved plan.
import planJson from "../../scene-plan.json";
import timingsJson from "./vo-timings.json";
import { videoConfig } from "../videoConfig";

export type SceneId = string;
export type TransitionKind = "none" | "cut_glitch" | "white_flash" | "zoom_through";

export interface SfxCue {
  file: string;
  offset: number;
  /** Index of the narration word this cue is synced to (validated by gate:2). */
  sync_word?: number;
}

export interface ScenePlanEntry {
  scene_id: SceneId;
  purpose: string;
  start_frame: number;
  duration_in_frames: number;
  visual_description: string;
  motion_description: string;
  on_screen_text: string;
  narration: string;
  assets: string[];
  transition_in: TransitionKind;
  transition_out: TransitionKind;
  /** null = scene has no voiceover. */
  vo: { file: string; offset_frames: number; duration_frames: number } | null;
  sfx_cues: SfxCue[];
  captions: { mode: "on" | "off" | "partial"; hide_words: number[] };
  accent: string;
  bg_intensity: number;
}

export interface VoWord {
  text: string;
  start: number;
  end: number;
}

export interface VoSegment {
  id: string;
  durationSec: number;
  durationInFrames: number;
  words: VoWord[];
}

export const plan = planJson as unknown as ScenePlanEntry[];
const segments = (timingsJson as unknown as { segments: VoSegment[] }).segments;

export const getScene = (id: SceneId): ScenePlanEntry => {
  const s = plan.find((p) => p.scene_id === id);
  if (!s) throw new Error(`Unknown scene ${id}`);
  return s;
};

export const getVo = (id: SceneId): VoSegment | null => segments.find((p) => p.id === id) ?? null;

/** Scene-relative frame at which word `index` of the scene's narration starts. */
export const wordFrame = (id: SceneId, index: number): number => {
  const scene = getScene(id);
  const w = getVo(id)?.words[index];
  if (!scene.vo || !w) throw new Error(`${id}: no VO word ${index}`);
  return scene.vo.offset_frames + Math.round(w.start * videoConfig.fps);
};

/** Scene-relative frame at which word `index` ends. */
export const wordEndFrame = (id: SceneId, index: number): number => {
  const scene = getScene(id);
  const w = getVo(id)?.words[index];
  if (!scene.vo || !w) throw new Error(`${id}: no VO word ${index}`);
  return scene.vo.offset_frames + Math.round(w.end * videoConfig.fps);
};

/** Absolute [start, end) frames where narration is audible — used for music ducking. */
export const voIntervals: [number, number][] = plan
  .filter((s) => s.vo !== null)
  .map((s) => [s.start_frame + s.vo!.offset_frames, s.start_frame + s.vo!.offset_frames + s.vo!.duration_frames]);
