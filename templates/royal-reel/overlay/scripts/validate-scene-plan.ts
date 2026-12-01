// Gate 2 — Storyboard & Timing validator (royal-reel: data-driven reel scenes allowed) (bun run gate:2). Exit code 1 on any failure.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { videoConfig } from "../src/videoConfig";
import { brand } from "../src/brand";

const ROOT = join(import.meta.dir, "..");
interface Cue { file: string; offset: number; sync_word?: number }
interface Scene {
  scene_id: string; purpose: string; start_frame: number; duration_in_frames: number;
  visual_description: string; motion_description: string; on_screen_text: string; narration: string;
  assets: string[]; transition_in: string; transition_out: string;
  vo: { file: string; offset_frames: number; duration_frames: number } | null;
  sfx_cues: Cue[]; captions: { mode: "on" | "off" | "partial"; hide_words: number[] };
  accent: string; bg_intensity: number;
  reel?: { layout: string; visual_mode?: string; chapter?: string; content?: { type: string; src?: string; background?: string; items?: { src: string; at_word?: number }[] }; presenter?: { src: string } | null; highlight_words?: number[] };
}
interface Timing { segments: { id: string; durationInFrames: number; words: { text: string; start: number }[] }[] }

const readJson = <T>(p: string): T => JSON.parse(readFileSync(join(ROOT, p), "utf8").replace(/^﻿/, "")) as T;
const plan = readJson<Scene[]>("scene-plan.json");
const timings = readJson<Timing>("src/data/vo-timings.json");
const narration = readJson<{ segments: { id: string; text: string }[] }>("src/data/narration.json");
const sceneRegistry = readFileSync(join(ROOT, "src/scenes/index.ts"), "utf8");

const errors: string[] = [];
const warnings: string[] = [];
const required: (keyof Scene)[] = ["scene_id", "purpose", "start_frame", "duration_in_frames", "visual_description", "motion_description", "on_screen_text", "narration", "assets", "transition_in", "transition_out", "vo", "sfx_cues", "captions", "accent", "bg_intensity"];
const { fps, durationInFrames, beatFrames } = videoConfig;

let cursor = 0;
let sum = 0;
const ids = new Set<string>();
for (const s of plan) {
  for (const k of required) if (s[k] === undefined) errors.push(`${s.scene_id}: missing field ${k}`);
  if (ids.has(s.scene_id)) errors.push(`${s.scene_id}: duplicate id`);
  ids.add(s.scene_id);
  if (!s.reel && !new RegExp(`\\b${s.scene_id}\\s*:`).test(sceneRegistry)) errors.push(`${s.scene_id}: no reel block and not registered in src/scenes/index.ts`);
  if (s.reel) {
    const r = s.reel;
    if (!["intro", "main", "outro"].includes(r.layout)) errors.push(`${s.scene_id}: bad reel.layout ${r.layout}`);
    if (r.visual_mode !== undefined && !["circle", "editorial", "comparison", "cinematic", "ui"].includes(r.visual_mode)) errors.push(`${s.scene_id}: unknown visual_mode ${r.visual_mode}`);
    if (r.visual_mode && r.layout !== "main") errors.push(`${s.scene_id}: visual_mode is only for main scenes`);
    if (r.visual_mode === "comparison" && (r.content?.type !== "carousel" || r.content.items?.length !== 2)) errors.push(`${s.scene_id}: comparison needs exactly two carousel items`);
    if ((r.visual_mode === "cinematic" || r.visual_mode === "ui") && r.content?.type !== "image") errors.push(`${s.scene_id}: visual_mode ${r.visual_mode} requires image content`);
    if (r.content?.type === "video") errors.push(`${s.scene_id}: video is not allowed in the round window — use an image (Ken Burns) or a carousel`);
    if (r.layout === "main" && (!r.chapter || !brand.chapters.includes(r.chapter))) errors.push(`${s.scene_id}: reel.chapter "${r.chapter}" not in brand.chapters`);
    const files = [r.content?.src, r.content?.background, r.presenter?.src, ...(r.content?.items ?? []).map((i) => i.src)].filter((f): f is string => !!f);
    for (const f of files) if (!s.assets.includes(f)) errors.push(`${s.scene_id}: reel file ${f} not listed in assets`);
  }
  if (!Number.isInteger(s.start_frame) || !Number.isInteger(s.duration_in_frames)) errors.push(`${s.scene_id}: non-integer frames`);
  if (s.duration_in_frames <= 0) errors.push(`${s.scene_id}: non-positive duration`);
  if (s.start_frame !== cursor) errors.push(`${s.scene_id}: start ${s.start_frame} != expected ${cursor} (gap/overlap)`);
  if (s.start_frame % beatFrames !== 0) warnings.push(`${s.scene_id}: start ${s.start_frame} not on the ${beatFrames}-frame beat grid`);
  cursor = s.start_frame + s.duration_in_frames;
  sum += s.duration_in_frames;

  for (const c of s.sfx_cues) {
    if (c.offset < 0 || c.offset >= s.duration_in_frames) errors.push(`${s.scene_id}: cue ${c.file}@${c.offset} outside scene`);
    if (!s.assets.includes(c.file)) errors.push(`${s.scene_id}: cue file ${c.file} not listed in assets`);
  }

  if (!s.vo) {
    if (s.sfx_cues.some((c) => c.sync_word !== undefined)) errors.push(`${s.scene_id}: sync_word cues need a VO`);
    if (s.captions.mode !== "off") warnings.push(`${s.scene_id}: captions enabled but scene has no VO`);
    continue;
  }
  const seg = timings.segments.find((t) => t.id === s.scene_id);
  const nar = narration.segments.find((n) => n.id === s.scene_id);
  if (!seg || !nar) { errors.push(`${s.scene_id}: missing VO timing / narration (run tts.ps1 + process-vo.ts)`); continue; }
  if (nar.text !== s.narration) errors.push(`${s.scene_id}: narration differs from narration.json`);
  if (seg.durationInFrames !== s.vo.duration_frames) errors.push(`${s.scene_id}: vo.duration_frames ${s.vo.duration_frames} != measured ${seg.durationInFrames}`);
  const voEnd = s.vo.offset_frames + seg.durationInFrames;
  if (s.vo.offset_frames < 0 || voEnd > s.duration_in_frames) errors.push(`${s.scene_id}: VO [${s.vo.offset_frames}, ${voEnd}) overruns scene (${s.duration_in_frames})`);
  if (!s.assets.includes(s.vo.file)) errors.push(`${s.scene_id}: vo file not listed in assets`);
  for (const c of s.sfx_cues) {
    if (c.sync_word === undefined) continue;
    const w = seg.words[c.sync_word];
    if (!w) { errors.push(`${s.scene_id}: sync_word ${c.sync_word} out of range`); continue; }
    const wf = s.vo.offset_frames + Math.round(w.start * fps);
    if (Math.abs(wf - c.offset) > 4) errors.push(`${s.scene_id}: cue ${c.file}@${c.offset} drifts ${c.offset - wf} f from word "${w.text}"@${wf}`);
  }
  const nWords = seg.words.length;
  for (const w of s.reel?.highlight_words ?? []) if (w >= nWords) errors.push(`${s.scene_id}: highlight word ${w} out of range (${nWords} words)`);
  for (const it of s.reel?.content?.items ?? []) if (it.at_word !== undefined && it.at_word >= nWords) errors.push(`${s.scene_id}: item at_word ${it.at_word} out of range`);
  if (s.captions.mode === "partial") {
    const [a, b] = s.captions.hide_words;
    if (a === undefined || b === undefined || a > b || b >= seg.words.length) errors.push(`${s.scene_id}: bad hide_words`);
  }
}

if (sum !== durationInFrames) errors.push(`Σ durations ${sum} != videoConfig.durationInFrames ${durationInFrames}`);
if (cursor !== durationInFrames) errors.push(`last scene ends at ${cursor} != ${durationInFrames}`);

console.log(`[GATE 2] scenes=${plan.length} Σframes=${sum} target=${durationInFrames} (${(sum / fps).toFixed(2)} s @ ${fps} fps)`);
for (const w of warnings) console.log(`  WARN ${w}`);
for (const e of errors) console.log(`  FAIL ${e}`);
console.log(errors.length === 0 ? "[GATE 2] PASS" : `[GATE 2] FAIL (${errors.length} errors)`);
process.exit(errors.length === 0 ? 0 : 1);
