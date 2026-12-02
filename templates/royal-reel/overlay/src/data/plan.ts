// Typed accessors over the canonical scene-plan.json + measured VO timings (single source of truth).
// royal-reel adds a `reel` block per scene so most scenes are pure data (no per-scene TSX needed).
import planJson from "../../scene-plan.json";
import timingsJson from "./vo-timings.json";
import { videoConfig } from "../videoConfig";

export type SceneId = string;
export type TransitionKind = "none" | "cut_glitch" | "white_flash" | "zoom_through" | "fade" | "gold_wipe";

export interface SfxCue {
  file: string;
  offset: number;
  /** Index of the narration word this cue is synced to (validated by gate:2). */
  sync_word?: number;
  volume?: number;
}

/** Something that appears inside the round content window or around it. */
export interface ContentItem {
  /** Image under assets/ (swatch card, badge, icon…). */
  src: string;
  label?: string;
  /** Narration word index this item appears on (falls back to evenly spaced). */
  at_word?: number;
  /** cover = fill the circle (photos) · contain = whole image on a cream card (phone mockups, icons). */
  fit?: "cover" | "contain";
}

export type ReelContent =
  // No video type on purpose: the round window shows still images only (slow Ken Burns keeps it alive).
  | { type: "image"; src: string; zoom?: number; pan?: "left" | "right" | "up" | "down" | "none"; fit?: "cover" | "contain" }
  /** Items cycle one at a time inside the circle (e.g. laminate finishes). */
  | { type: "carousel"; items: ContentItem[]; background?: string }
  /** Items pop in as a 2×2 grid over a background (e.g. test badges). */
  | { type: "badges"; items: ContentItem[]; background?: string; tone?: "positive" | "warning" }
  | { type: "logo" };

export interface ReelBlock {
  layout: "intro" | "main" | "outro";
  /** Omitted = legacy circle; new scenes may opt into independent visual layouts. */
  visual_mode?: "circle" | "editorial" | "comparison" | "cinematic" | "ui";
  /** Chapter label (must exist in brand.chapters) — drives the progress bar. */
  chapter?: string;
  /** Headline. Wrap accent words in *asterisks* → gold serif italic. */
  hook?: string;
  content?: ReelContent;
  /** Presenter sprite under assets/ (null = none). */
  presenter?: { src: string; side?: "left" | "right" | "center"; enter_frame?: number } | null;
  /** Narration word indices highlighted in gold in the caption box. */
  highlight_words?: number[];
  /** Intro: the big question. Supports *accent*. */
  question?: string;
  /** Outro: optional heading over the details list. */
  outro_heading?: string;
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
  /** Frames of silence after the VO before the next scene (used by align-vo). */
  tail_frames?: number;
  /** Frames before the VO starts (used by align-vo). */
  lead_frames?: number;
  /** Deliberate silence after this scene (align-vo continuous mode). */
  hold_frames?: number;
  reel?: ReelBlock;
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

/** Scene-relative frame at which word `index` starts — or null when there is no VO/word. */
export const tryWordFrame = (id: SceneId, index: number): number | null => {
  const scene = getScene(id);
  const w = getVo(id)?.words[index];
  if (!scene.vo || !w) return null;
  return scene.vo.offset_frames + Math.round(w.start * videoConfig.fps);
};

/** Scene-relative frame at which word `index` starts. */
export const wordFrame = (id: SceneId, index: number): number => {
  const f = tryWordFrame(id, index);
  if (f === null) throw new Error(`${id}: no VO word ${index}`);
  return f;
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
