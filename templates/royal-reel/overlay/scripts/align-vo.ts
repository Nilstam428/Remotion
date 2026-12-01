// Voiceover sync — one master narration take (ElevenLabs, phone recording, …) → per-scene clips + word timings.
//
//   bun scripts/align-vo.ts [assets/audio/vo/master.mp3] [--lead 6] [--tail 10] [--engine auto|whisper|energy] [--mode continuous|padded]
//
// 1. Decodes the master with ffmpeg.
// 2. Finds word timings:
//      whisper — whisper.cpp word timestamps aligned to the scripted words (best). Binary is found via
//                $WHISPER_CLI or the usual build paths; model via $WHISPER_MODEL.
//      energy  — fallback with no extra tools: silence detection splits scenes; words are spread over the
//                speech islands by syllable weight. Good enough for word-by-word captions.
// 3. Cuts assets/audio/vo/<SCENE>.wav for every narrated scene.
// 4. Rewrites scene-plan.json timing (vo block, durations, start frames, sync_word SFX offsets),
//    src/data/narration.json and src/data/vo-timings.json.
//
// The narration text for each scene is the scene's `narration` field — the script is the source of truth.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { readWav, writeWav } from "./lib/wav";

const ROOT = join(import.meta.dir, "..");
const FPS = 30;
const args = process.argv.slice(2);
const opt = (name: string, def: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1]! : def;
};
const LEAD = Number(opt("lead", "6"));
const TAIL = Number(opt("tail", "10"));
const ENGINE = opt("engine", "auto");
const MODE = opt("mode", "continuous") as "continuous" | "padded";

const voDir = join(ROOT, "assets/audio/vo");
const positional = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1]!.startsWith("--")));
const master =
  positional[0] ?? (existsSync(voDir) ? readdirSync(voDir).filter((f) => /^master\.(mp3|wav|m4a|ogg|flac|aac)$/i.test(f)).map((f) => join(voDir, f))[0] : undefined);
if (!master || !existsSync(master)) {
  console.error("No master VO found. Put it at assets/audio/vo/master.mp3 (or pass a path).");
  process.exit(1);
}

interface Scene {
  scene_id: string;
  start_frame: number;
  duration_in_frames: number;
  narration: string;
  assets: string[];
  vo: { file: string; offset_frames: number; duration_frames: number } | null;
  sfx_cues: { file: string; offset: number; sync_word?: number }[];
  tail_frames?: number;
  lead_frames?: number;
  hold_frames?: number;
  [k: string]: unknown;
}
const planPath = join(ROOT, "scene-plan.json");
const plan: Scene[] = JSON.parse(readFileSync(planPath, "utf8").replace(/^\uFEFF/, ""));
const narrated = plan.filter((s) => s.narration.trim().length > 0);
const words = narrated.map((s) => s.narration.trim().split(/\s+/));

// ---------------------------------------------------------------- decode
const work = join(ROOT, "out/.vo");
mkdirSync(work, { recursive: true });
const ff = (a: string[]) => {
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...a], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr}`);
};
const hiPath = join(work, "master-44k.wav");
const loPath = join(work, "master-16k.wav");
ff(["-i", master, "-ac", "1", "-ar", "44100", "-c:a", "pcm_s16le", hiPath]);
ff(["-i", master, "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", loPath]);
const audio = readWav(hiPath);
const x = audio.channels[0]!;
const SR = audio.sampleRate;
const totalSec = x.length / SR;

// ---------------------------------------------------------------- helpers
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9\u0900-\u097f]/g, "");
const syllables = (w: string) => Math.max(1, (norm(w).match(/[aeiouy]+/g) ?? []).length + (/\d/.test(w) ? 2 : 0));
const HOP = 0.01;
const env = (() => {
  const hop = Math.round(HOP * SR);
  const out = new Float32Array(Math.floor(x.length / hop));
  for (let f = 0; f < out.length; f++) {
    let s = 0;
    for (let i = f * hop; i < (f + 1) * hop; i++) s += x[i]! * x[i]!;
    out[f] = Math.sqrt(s / hop);
  }
  return out;
})();
/** Speech islands [start, end] in seconds. */
const islands = (() => {
  const sorted = [...env].sort((a, b) => a - b);
  const noise = sorted[Math.floor(sorted.length * 0.1)] ?? 0;
  const peak = sorted[Math.floor(sorted.length * 0.99)] ?? 1;
  const thr = Math.max(noise * 3, peak * 0.06);
  const out: [number, number][] = [];
  let on = -1;
  let quiet = 0;
  for (let f = 0; f < env.length; f++) {
    if (env[f]! >= thr) {
      if (on < 0) on = f;
      quiet = 0;
    } else if (on >= 0 && ++quiet >= 12) {
      out.push([on * HOP, (f - quiet + 1) * HOP]);
      on = -1;
      quiet = 0;
    }
  }
  if (on >= 0) out.push([on * HOP, env.length * HOP]);
  return out.filter(([a, b]) => b - a >= 0.05);
})();

type Timed = { text: string; start: number; end: number }[];

// ---------------------------------------------------------------- whisper engine
const findWhisper = (): { bin: string; model: string } | null => {
  const bins = [
    process.env.WHISPER_CLI,
    "C:/whisper/whisper.cpp-1.9.6/build/bin/Release/whisper-cli.exe",
    "C:/whisper/whisper.cpp-1.9.6/build/bin/whisper-cli.exe",
    "C:/whisper/whisper-cli.exe",
    "C:/whisper/Release/whisper-cli.exe",
    join(ROOT, "whisper.cpp/whisper-cli.exe"),
  ].filter((b): b is string => !!b && existsSync(b));
  const models = [process.env.WHISPER_MODEL, "C:/whisper/whisper.cpp-1.9.6/models/ggml-small.bin", "C:/whisper/models/ggml-small.bin"].filter(
    (m): m is string => !!m && existsSync(m),
  );
  return bins[0] && models[0] ? { bin: bins[0], model: models[0] } : null;
};

/** Global alignment of scripted words to recognised words (Needleman–Wunsch on character similarity). */
const alignWords = (script: string[], rec: { text: string; start: number; end: number }[]): (number | null)[] => {
  const sim = (a: string, b: string) => {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const n = Math.max(a.length, b.length);
    let same = 0;
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] === b[i]) same++;
    return same / n;
  };
  const S = script.map(norm);
  const R = rec.map((r) => norm(r.text));
  const n = S.length;
  const m = R.length;
  const GAP = -0.4;
  const dp = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const bt = Array.from({ length: n + 1 }, () => new Int8Array(m + 1));
  for (let i = 1; i <= n; i++) (dp[i]![0] = i * GAP), (bt[i]![0] = 1);
  for (let j = 1; j <= m; j++) (dp[0]![j] = j * GAP), (bt[0]![j] = 2);
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) {
      const d = dp[i - 1]![j - 1]! + sim(S[i - 1]!, R[j - 1]!) * 2 - 0.6;
      const u = dp[i - 1]![j]! + GAP;
      const l = dp[i]![j - 1]! + GAP;
      const best = Math.max(d, u, l);
      dp[i]![j] = best;
      bt[i]![j] = best === d ? 0 : best === u ? 1 : 2;
    }
  const map: (number | null)[] = new Array(n).fill(null);
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    if (bt[i]![j] === 0) (map[i - 1] = j - 1), i--, j--;
    else if (bt[i]![j] === 1) i--;
    else j--;
  }
  return map;
};

const whisperEngine = (w: { bin: string; model: string }): Timed[] => {
  const outBase = join(work, "whisper");
  const r = spawnSync(w.bin, ["-m", w.model, "-f", loPath, "-l", "en", "-ml", "1", "-sow", "-oj", "-of", outBase, "-np"], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`whisper failed: ${r.stderr}`);
  const j = JSON.parse(readFileSync(`${outBase}.json`, "utf8")) as { transcription: { offsets: { from: number; to: number }; text: string }[] };
  const rec = j.transcription.map((t) => ({ text: t.text.trim(), start: t.offsets.from / 1000, end: t.offsets.to / 1000 })).filter((t) => norm(t.text));
  const flat = words.flat();
  const map = alignWords(flat, rec);
  const starts = map.map((k) => (k === null ? null : rec[k]!.start));
  const ends = map.map((k) => (k === null ? null : rec[k]!.end));
  // interpolate unmatched words
  for (let i = 0; i < flat.length; i++) {
    if (starts[i] !== null) continue;
    let a = i - 1;
    while (a >= 0 && starts[a] === null) a--;
    let b = i + 1;
    while (b < flat.length && starts[b] === null) b++;
    const t0 = a >= 0 ? ends[a]! : 0;
    const t1 = b < flat.length ? starts[b]! : totalSec;
    const k = (i - a) / (b - a);
    starts[i] = t0 + (t1 - t0) * k;
    ends[i] = t0 + (t1 - t0) * Math.min(1, (i - a + 1) / (b - a));
  }
  console.log(`[align] whisper matched ${map.filter((m) => m !== null).length}/${flat.length} scripted words`);
  const out: Timed[] = [];
  let k = 0;
  for (const sw of words) {
    out.push(sw.map((t) => ({ text: t, start: starts[k]!, end: ends[k++]! })));
  }
  return out;
};

// ---------------------------------------------------------------- energy engine
const energyEngine = (): Timed[] => {
  const N = words.length;
  const speech = islands.reduce((a, [s, e]) => a + (e - s), 0);
  const gaps = islands.slice(1).map((isl, i) => {
    const before = islands.slice(0, i + 1).reduce((a, [s, e]) => a + (e - s), 0);
    return { i, start: islands[i]![1], end: isl[0], len: isl[0] - islands[i]![1], pos: before };
  });
  const weights = words.map((ws) => ws.reduce((a, w) => a + syllables(w), 0));
  const W = weights.reduce((a, b) => a + b, 0);
  const expected = weights.slice(0, -1).map((_, k) => (weights.slice(0, k + 1).reduce((a, b) => a + b, 0) / W) * speech);
  if (gaps.length < N - 1) throw new Error(`Only ${gaps.length} pauses found for ${N} scenes — leave a clear pause between scene lines.`);
  // DP: choose N-1 increasing gaps maximising pause length while staying near the expected positions.
  if (process.env.ALIGN_DEBUG) { console.log("gaps", gaps.map((g) => `${g.start.toFixed(2)}:${g.len.toFixed(2)}@${g.pos.toFixed(2)}`).join(" ")); console.log("expected", expected.map((e) => e.toFixed(2)).join(" ")); }
  const score = (g: (typeof gaps)[number], k: number) => g.len * 3 - Math.abs(g.pos - expected[k]!) * 1.0;
  const G = gaps.length;
  const K = N - 1;
  const dp = Array.from({ length: K }, () => new Float64Array(G).fill(-Infinity));
  const from = Array.from({ length: K }, () => new Int32Array(G).fill(-1));
  for (let g = 0; g < G; g++) dp[0]![g] = score(gaps[g]!, 0);
  for (let k = 1; k < K; k++)
    for (let g = k; g < G; g++)
      for (let p = k - 1; p < g; p++) {
        const v = dp[k - 1]![p]! + score(gaps[g]!, k);
        if (v > dp[k]![g]!) (dp[k]![g] = v), (from[k]![g] = p);
      }
  let bestG = -1;
  for (let g = 0; g < G; g++) if (bestG < 0 || dp[K - 1]![g]! > dp[K - 1]![bestG]!) bestG = g;
  const cut: number[] = new Array(K);
  for (let k = K - 1, g = bestG; k >= 0; k--) (cut[k] = g), (g = from[k]![g]!);
  const bounds = [0, ...cut.map((g) => gaps[g]!.i + 1), islands.length]; // island index ranges per scene

  return words.map((ws, s) => {
    const isl = islands.slice(bounds[s], bounds[s + 1]);
    const dur = isl.reduce((a, [p, q]) => a + (q - p), 0);
    const wts = ws.map(syllables);
    const tot = wts.reduce((a, b) => a + b, 0);
    const toReal = (sp: number) => {
      let acc = 0;
      for (const [p, q] of isl) {
        if (sp <= acc + (q - p) + 1e-6) return p + (sp - acc);
        acc += q - p;
      }
      return isl[isl.length - 1]![1];
    };
    let c = 0;
    return ws.map((t, i) => {
      const a = toReal((c / tot) * dur + 1e-4);
      c += wts[i]!;
      const b = toReal((c / tot) * dur);
      return { text: t, start: a, end: b };
    });
  });
};

// ---------------------------------------------------------------- run
const wh = ENGINE === "energy" ? null : findWhisper();
if (ENGINE === "whisper" && !wh) throw new Error("whisper-cli not found — set WHISPER_CLI / WHISPER_MODEL");
const timed = wh ? whisperEngine(wh) : energyEngine();
console.log(`[align] engine=${wh ? "whisper" : "energy"}  master=${totalSec.toFixed(2)}s  islands=${islands.length}`);
// Sanity check: every scene should be spoken at a similar rate. A big outlier means a wrong scene cut —
// re-run with ALIGN_DEBUG=1 to see the pauses, or make the pause between those lines longer in the VO.
{
  const rates = timed.map((t, k) => words[k]!.reduce((a, w) => a + syllables(w), 0) / Math.max(0.3, t[t.length - 1]!.end - t[0]!.start));
  const med = [...rates].sort((a, b) => a - b)[Math.floor(rates.length / 2)]!;
  rates.forEach((r, k) => {
    const spoken = timed[k]![timed[k]!.length - 1]!.end - timed[k]![0]!.start;
    // very short punchy lines are naturally fast — only judge lines of 2 s or more
    if (spoken >= 2 && (r > med * 1.45 || r < med / 1.45)) console.warn(`  WARN ${narrated[k]!.scene_id}: speaking rate ${r.toFixed(1)} syl/s vs median ${med.toFixed(1)} — scene cut may be wrong`);
  });
}

const narration: { id: string; text: string; tts: string }[] = [];
const segments: { id: string; durationSec: number; durationInFrames: number; words: { text: string; start: number; end: number }[] }[] = [];
// continuous (default): scenes are cut at the middle of the pause between lines, frame-aligned, so the
//   clips laid end to end reproduce the master take exactly — no extra silence at scene changes.
//   lead_frames applies only before the first narrated scene, tail_frames only after the last;
//   hold_frames adds deliberate silence after any scene.
// padded: every scene gets its own lead + tail (adds ~0.5 s of silence per scene change).
const PER_FRAME = SR / FPS; // 1470 samples @ 44.1 kHz / 30 fps
if (MODE === "continuous" && !Number.isInteger(PER_FRAME)) throw new Error(`sample rate ${SR} not divisible by ${FPS} fps`);
const firstStart = timed[0]![0]!.start;
const lastEnd = timed[timed.length - 1]![timed[timed.length - 1]!.length - 1]!.end;
const B: number[] = [Math.round(Math.max(0, firstStart - 0.06) * FPS)];
for (let k = 1; k < timed.length; k++) {
  const prevEnd = timed[k - 1]![timed[k - 1]!.length - 1]!.end;
  B.push(Math.round(((prevEnd + timed[k]![0]!.start) / 2) * FPS));
}
B.push(Math.min(Math.ceil((lastEnd + 0.25) * FPS), Math.floor(totalSec * FPS)));

narrated.forEach((s, k) => {
  const t = timed[k]!;
  const isFirst = k === 0;
  const isLast = k === narrated.length - 1;
  let a: number;
  let clip: Float32Array;
  if (MODE === "continuous") {
    a = B[k]! / FPS;
    // one sample short of the frame boundary so ceil(duration·fps) is exactly the frame count
    clip = x.slice(B[k]! * PER_FRAME, B[k + 1]! * PER_FRAME - 1);
  } else {
    const prevEnd = k > 0 ? timed[k - 1]![timed[k - 1]!.length - 1]!.end : 0;
    const nextStart = k + 1 < timed.length ? timed[k + 1]![0]!.start : totalSec;
    a = Math.max(t[0]!.start - 0.06, (prevEnd + t[0]!.start) / 2, 0);
    const b = Math.min(t[t.length - 1]!.end + 0.18, (t[t.length - 1]!.end + nextStart) / 2 + 0.05, totalSec);
    clip = x.slice(Math.round(a * SR), Math.round(b * SR));
  }
  // 4 ms fades to avoid clicks (cuts sit in pauses, so this is inaudible)
  const fade = Math.round(0.004 * SR);
  for (let i = 0; i < fade && i < clip.length; i++) {
    clip[i]! *= i / fade;
    clip[clip.length - 1 - i]! *= i / fade;
  }
  const file = `audio/vo/${s.scene_id}.wav`;
  writeWav(join(ROOT, "assets", file), { sampleRate: SR, channels: [clip] });
  const dur = clip.length / SR;
  const frames = Math.ceil(dur * FPS);
  const rel = t.map((w) => ({ text: w.text, start: +Math.max(0, w.start - a).toFixed(3), end: +Math.max(0, w.end - a).toFixed(3) }));
  segments.push({ id: s.scene_id, durationSec: +dur.toFixed(3), durationInFrames: frames, words: rel });
  narration.push({ id: s.scene_id, text: s.narration, tts: s.narration });

  const continuous = MODE === "continuous";
  const lead = continuous ? (isFirst ? (s.lead_frames ?? LEAD) : 0) : (s.lead_frames ?? s.vo?.offset_frames ?? LEAD);
  const tail = continuous ? (isLast ? (s.tail_frames ?? TAIL) : 0) : (s.tail_frames ?? TAIL);
  if (s.vo && s.vo.file !== file) s.assets = s.assets.filter((f) => f !== s.vo!.file);
  s.vo = { file, offset_frames: lead, duration_frames: frames };
  if (!s.assets.includes(file)) s.assets.push(file);
  s.duration_in_frames = lead + frames + tail + (s.hold_frames ?? 0);
  for (const c of s.sfx_cues) if (c.sync_word !== undefined && rel[c.sync_word]) c.offset = lead + Math.round(rel[c.sync_word]!.start * FPS);
  console.log(`  ${s.scene_id}  ${a.toFixed(2)}s +${dur.toFixed(2)}s  ${t.length} words  vo=${frames}f  scene=${s.duration_in_frames}f   "${s.narration.slice(0, 44)}"`);
});

let cursor = 0;
for (const s of plan) {
  s.start_frame = cursor;
  cursor += s.duration_in_frames;
}
writeFileSync(planPath, JSON.stringify(plan, null, 2) + "\n");
writeFileSync(join(ROOT, "src/data/narration.json"), JSON.stringify({ version: "1.0", voice: "master", segments: narration }, null, 2) + "\n");
writeFileSync(join(ROOT, "src/data/vo-timings.json"), JSON.stringify({ fps: FPS, voice: "master", engine: wh ? "whisper" : "energy", segments }, null, 2) + "\n");
console.log(`[align] total ${cursor} frames (${(cursor / FPS).toFixed(2)} s) — scene-plan.json, narration.json, vo-timings.json updated`);
