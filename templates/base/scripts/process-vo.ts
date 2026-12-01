// Post-process raw SAPI narration: trim silence, EQ, compress, subtle "synthetic" doubler, normalize.
// Maps SAPI word-boundary events onto display words → src/data/vo-timings.json (drives captions + scene sync).
// Usage: bun scripts/process-vo.ts [--raw-only-report]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { readWav, writeWav, normalize, resample, type AudioBuffer } from "./lib/wav";
import { Biquad, dbToGain } from "./lib/dsp";

const ROOT = join(import.meta.dir, "..");
const FPS = 30;
const reportOnly = process.argv.includes("--raw-only-report");

interface RawSeg { id: string; tts: string; rate: number; voice: string; events: string }
interface Narration { segments: { id: string; text: string; tts: string }[] }

const strip = (s: string) => s.replace(/^﻿/, "");
const rawJson = JSON.parse(strip(readFileSync(join(ROOT, "src/data/vo-raw.json"), "utf8")));
const raw: RawSeg[] = Array.isArray(rawJson) ? rawJson : [rawJson];
const narration: Narration = JSON.parse(readFileSync(join(ROOT, "src/data/narration.json"), "utf8"));

const tokenize = (s: string) => {
  const out: { word: string; start: number; end: number }[] = [];
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) out.push({ word: m[0], start: m.index, end: m.index + m[0].length });
  return out;
};

const process1 = (a: AudioBuffer): { audio: AudioBuffer; trimStart: number; speechEnd: number } => {
  const x = a.channels[0]!;
  const sr = a.sampleRate;
  let pk = 0;
  for (let i = 0; i < x.length; i++) pk = Math.max(pk, Math.abs(x[i]!));
  const thr = pk * 0.02;
  let first = 0;
  while (first < x.length && Math.abs(x[first]!) < thr) first++;
  let last = x.length - 1;
  while (last > first && Math.abs(x[last]!) < thr) last--;
  const pre = Math.round(0.02 * sr);
  const post = Math.round(0.08 * sr);
  const s0 = Math.max(0, first - pre);
  const s1 = Math.min(x.length, last + post);
  const y = x.slice(s0, s1);

  // EQ: clean lows, add presence/air
  const hp = new Biquad(sr, "highpass", 90, 0.707);
  const pres = new Biquad(sr, "peak", 3200, 1.0, 3);
  const air = new Biquad(sr, "highshelf", 8000, 0.707, 2);
  for (let i = 0; i < y.length; i++) y[i] = air.process(pres.process(hp.process(y[i]!)));

  // Compressor (feed-forward, peak envelope)
  const thrLin = dbToGain(-20);
  const ratio = 3;
  const atk = Math.exp(-1 / (0.004 * sr));
  const rel = Math.exp(-1 / (0.09 * sr));
  let env = 0;
  for (let i = 0; i < y.length; i++) {
    const v = Math.abs(y[i]!);
    env = v > env ? atk * env + (1 - atk) * v : rel * env + (1 - rel) * v;
    const g = env > thrLin ? Math.pow(env / thrLin, 1 / ratio - 1) : 1;
    y[i] = y[i]! * g;
  }

  // Subtle doubler → intentional "AI narrator" sheen
  const d1 = Math.round(0.013 * sr);
  const d2 = Math.round(0.021 * sr);
  const out = new Float32Array(y.length);
  for (let i = 0; i < y.length; i++) {
    out[i] = y[i]! + (i >= d1 ? y[i - d1]! * dbToGain(-17) : 0) + (i >= d2 ? y[i - d2]! * dbToGain(-21) : 0);
  }
  return {
    audio: normalize({ sampleRate: sr, channels: [out] }, -1),
    trimStart: s0 / sr,
    speechEnd: (last - s0) / sr,
  };
};

const ENV_HOP = 0.01; // 10 ms
const rmsEnvelope = (x: Float32Array, sr: number): Float32Array => {
  const hop = Math.round(ENV_HOP * sr);
  const out = new Float32Array(Math.floor(x.length / hop));
  for (let f = 0; f < out.length; f++) {
    let s = 0;
    for (let i = f * hop; i < (f + 1) * hop; i++) s += x[i]! * x[i]!;
    out[f] = Math.sqrt(s / hop);
  }
  return out;
};
/** Nearest silence→sound transition (within ±win s) to time t. */
const nearestOnset = (env: Float32Array, t: number, win: number): number | null => {
  let pk = 0;
  for (const v of env) pk = Math.max(pk, v);
  const thr = pk * 0.06;
  const c = Math.round(t / ENV_HOP);
  const w = Math.round(win / ENV_HOP);
  let best: number | null = null;
  for (let f = Math.max(3, c - w); f <= Math.min(env.length - 1, c + w); f++) {
    const quietBefore = env[f - 1]! < thr && env[f - 2]! < thr && env[f - 3]! < thr;
    if (quietBefore && env[f]! >= thr && (best === null || Math.abs(f - c) < Math.abs(best - c))) best = f;
  }
  return best === null ? null : best * ENV_HOP;
};

mkdirSync(join(ROOT, "assets/audio/vo"), { recursive: true });
const segmentsOut: unknown[] = [];
let totalWords = 0;
let totalSpeech = 0;
console.log("seg   words  dur(s)  frames  wpm");
for (const seg of raw) {
  const nar = narration.segments.find((n) => n.id === seg.id);
  if (!nar) throw new Error(`No narration for ${seg.id}`);
  const src = readWav(join(ROOT, "assets/audio/vo/raw", `${seg.id}.wav`));
  const { audio, trimStart, speechEnd } = process1(src);
  const dur = audio.channels[0]!.length / audio.sampleRate;

  const ttsTok = tokenize(seg.tts);
  const dispTok = tokenize(nar.text);
  if (ttsTok.length !== dispTok.length) throw new Error(`${seg.id}: tts tokens ${ttsTok.length} != display ${dispTok.length}`);
  // SAPI quirk: SpeakProgress.AudioPosition is computed as if the stream were 16 kHz,
  // regardless of the actual output format (verified: 22.05 kHz → ×1.378, 44.1 kHz → ×2.756).
  const timeScale = 16000 / src.sampleRate;
  const starts: (number | null)[] = ttsTok.map(() => null);
  for (const e of seg.events.split(";").filter(Boolean)) {
    const [pos, , ms] = e.split(",").map(Number) as [number, number, number];
    const idx = ttsTok.findIndex((t) => pos >= t.start && pos < t.end);
    if (idx >= 0 && starts[idx] === null) starts[idx] = Math.max(0, (ms / 1000) * timeScale - trimStart);
  }
  // Fill gaps by linear interpolation
  for (let i = 0; i < starts.length; i++) {
    if (starts[i] === null) {
      const prev = i > 0 ? starts[i - 1]! : 0;
      let j = i + 1;
      while (j < starts.length && starts[j] === null) j++;
      const next = j < starts.length ? starts[j]! : speechEnd;
      starts[i] = prev + (next - prev) / (j - i + 1);
    }
  }
  const words = dispTok.map((t, i) => ({
    text: t.word,
    start: +starts[i]!.toFixed(3),
    end: +(i + 1 < starts.length ? starts[i + 1]! : speechEnd).toFixed(3),
  }));
  // Validate timestamps: words that follow a pause (punctuation) must start near an energy onset.
  const env = rmsEnvelope(audio.channels[0]!, audio.sampleRate);
  const deviations: number[] = [];
  for (let i = 1; i < words.length; i++) {
    if (!/[.,:?!]$/.test(words[i - 1]!.text)) continue;
    const onset = nearestOnset(env, words[i]!.start, 0.25);
    if (onset !== null) deviations.push(Math.abs(onset - words[i]!.start));
  }
  const maxDev = deviations.length ? Math.max(...deviations) : 0;
  totalWords += words.length;
  totalSpeech += dur;
  const frames = Math.ceil(dur * FPS);
  console.log(`${seg.id}  ${String(words.length).padStart(5)}  ${dur.toFixed(2).padStart(6)}  ${String(frames).padStart(6)}  ${Math.round((words.length / dur) * 60)}   onset-check n=${deviations.length} maxDev=${(maxDev * 1000).toFixed(0)}ms`);
  if (!reportOnly) writeWav(join(ROOT, "assets/audio/vo", `${seg.id}.wav`), resample(audio, 44100));
  segmentsOut.push({ id: seg.id, durationSec: +dur.toFixed(3), durationInFrames: frames, words });
}
console.log(`TOTAL words=${totalWords} speech=${totalSpeech.toFixed(2)}s  avg=${Math.round((totalWords / totalSpeech) * 60)} wpm (spoken rate)`);
if (!reportOnly) {
  writeFileSync(
    join(ROOT, "src/data/vo-timings.json"),
    JSON.stringify({ fps: FPS, voice: raw[0]?.voice, rate: raw[0]?.rate, segments: segmentsOut }, null, 2),
  );
  console.log("wrote src/data/vo-timings.json + assets/audio/vo/*.wav");
}
