// EXAMPLE arrangement from project-001 ("THE NIGHT SHIFT") — edit the Arrangement section (drop time, sections, chords) per project.
// Deterministic original music bed + SFX.
// 120 BPM (beat = 15 frames @ 30 fps), A minor. Output: assets/audio/music + assets/audio/sfx (44.1 kHz stereo WAV).
// Usage: bun scripts/synth-audio.ts
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { writeWav, normalize, peak } from "./lib/wav";
import { Biquad, Reverb, rng, midiToHz, polyBlepSaw } from "./lib/dsp";

const SR = 44100;
const ROOT = join(import.meta.dir, "..");
const BEAT = 0.5; // 120 BPM
const BAR = BEAT * 4;
const S16 = BEAT / 4;
const DUR = 60;
const N = Math.round(DUR * SR);

type Stereo = [Float32Array, Float32Array];
const bus = (n = N): Stereo => [new Float32Array(n), new Float32Array(n)];
const sec = (s: number) => Math.round(s * SR);

/** Mix a mono signal into a stereo bus with equal-power pan (-1..1). */
const addMono = (b: Stereo, startSec: number, sig: Float32Array, gain = 1, pan = 0) => {
  const s0 = sec(startSec);
  const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
  const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
  const L = b[0], R = b[1];
  for (let i = 0; i < sig.length; i++) {
    const j = s0 + i;
    if (j < 0 || j >= L.length) continue;
    L[j]! += sig[i]! * gl;
    R[j]! += sig[i]! * gr;
  }
};
const addStereo = (b: Stereo, startSec: number, sig: Stereo, gain = 1) => {
  const s0 = sec(startSec);
  for (let c = 0; c < 2; c++) {
    const dst = b[c]!, src = sig[c]!;
    for (let i = 0; i < src.length; i++) {
      const j = s0 + i;
      if (j >= 0 && j < dst.length) dst[j]! += src[i]! * gain;
    }
  }
};
const mixInto = (dst: Stereo, src: Stereo, gain = 1) => {
  for (let c = 0; c < 2; c++) for (let i = 0; i < dst[c]!.length; i++) dst[c]![i]! += src[c]![i]! * gain;
};
const attack = (t: number, a: number) => (t < a ? t / a : 1);

// ───────────────────────── Instruments (mono Float32Array) ─────────────────────────
const kick = (amp = 1, lpHz = 0): Float32Array => {
  const n = sec(0.5);
  const out = new Float32Array(n);
  const r = rng(11);
  const lp = lpHz ? new Biquad(SR, "lowpass", lpHz, 0.7) : null;
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = 46 + 135 * Math.exp(-t * 30);
    ph += f / SR;
    const env = Math.exp(-t * 7.5) * attack(t, 0.0008);
    let v = Math.tanh(1.7 * Math.sin(2 * Math.PI * ph)) * env + (r() * 2 - 1) * Math.exp(-t * 450) * 0.22;
    if (lp) v = lp.process(v);
    out[i] = v * amp;
  }
  return out;
};

const noiseHit = (seed: number, len: number, type: "highpass" | "bandpass", hz: number, q: number, decay: number, amp: number) => {
  const n = sec(len);
  const out = new Float32Array(n);
  const r = rng(seed);
  const f = new Biquad(SR, type, hz, q);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] = f.process(r() * 2 - 1) * Math.exp(-t * decay) * attack(t, 0.0005) * amp;
  }
  return out;
};

const clap = (seed: number, amp = 1) => {
  const n = sec(0.32);
  const out = new Float32Array(n);
  const r = rng(seed);
  const bp = new Biquad(SR, "bandpass", 1350, 0.9);
  const hp = new Biquad(SR, "highpass", 500, 0.7);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let env = 0;
    for (const o of [0, 0.011, 0.022]) if (t >= o) env = Math.max(env, Math.exp(-(t - o) * 170));
    if (t > 0.022) env = Math.max(env, Math.exp(-(t - 0.022) * 15) * 0.5);
    out[i] = hp.process(bp.process(r() * 2 - 1)) * env * 2.4 * amp;
  }
  return out;
};

const snare = (seed: number, amp = 1) => {
  const n = sec(0.22);
  const out = new Float32Array(n);
  const r = rng(seed);
  const bp = new Biquad(SR, "bandpass", 1900, 0.7);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += 190 / SR;
    out[i] = (bp.process(r() * 2 - 1) * Math.exp(-t * 20) * 1.6 + Math.sin(2 * Math.PI * ph) * Math.exp(-t * 35) * 0.5) * amp;
  }
  return out;
};

const clockTick = (hi: boolean, amp = 1) => {
  const n = sec(0.045);
  const out = new Float32Array(n);
  const f = hi ? 2900 : 2150;
  const r = rng(hi ? 3 : 4);
  const hp = new Biquad(SR, "highpass", 2500, 0.7);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] = (Math.sin(2 * Math.PI * f * t) * 0.7 + hp.process(r() * 2 - 1) * 0.5) * Math.exp(-t * 170) * amp;
  }
  return out;
};

const bassNote = (midi: number, len: number, cutoff: number, amp = 1) => {
  const n = sec(len);
  const out = new Float32Array(n);
  const f = midiToHz(midi);
  const lp = new Biquad(SR, "lowpass", cutoff, 1.1);
  let ph = 0, ph2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph = (ph + f / SR) % 1;
    ph2 = (ph2 + f / 2 / SR) % 1;
    if (i % 16 === 0) lp.setParams(cutoff * (1 + 2.6 * Math.exp(-t * 22)), 1.1);
    const rel = Math.min(1, (len - t) / 0.012);
    const env = attack(t, 0.003) * (0.62 + 0.38 * Math.exp(-t * 14)) * Math.max(0, rel);
    out[i] = (lp.process(polyBlepSaw(ph, f / SR) * 0.75) + Math.sin(2 * Math.PI * ph2) * 0.3) * env * amp;
  }
  return out;
};

const arpNote = (midi: number, len: number, amp: number, bright: number) => {
  const n = sec(len);
  const out = new Float32Array(n);
  const f1 = midiToHz(midi + 0.04);
  const f2 = midiToHz(midi - 0.04);
  const lp = new Biquad(SR, "lowpass", 2000, 0.9);
  let p1 = 0, p2 = 0.37;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    p1 = (p1 + f1 / SR) % 1;
    p2 = (p2 + f2 / SR) % 1;
    if (i % 16 === 0) lp.setParams(800 + bright * 5200 * Math.exp(-t * 16), 0.9);
    const rel = Math.min(1, (len - t) / 0.01);
    out[i] = lp.process(polyBlepSaw(p1, f1 / SR) + polyBlepSaw(p2, f2 / SR)) * 0.5 * Math.exp(-t * 9) * attack(t, 0.002) * Math.max(0, rel) * amp;
  }
  return out;
};

// ───────────────────────── Arrangement ─────────────────────────
// Intro chords (bars 0-4), then Am–F–C–G from the drop (bar 5). Final Am stab at 58 s.
const CH = {
  Am: { root: 33, pad: [57, 60, 64], arp: [69, 72, 76, 81] },
  F: { root: 29, pad: [53, 57, 60], arp: [65, 69, 72, 77] },
  C: { root: 36, pad: [55, 60, 64], arp: [67, 72, 76, 79] },
  G: { root: 31, pad: [55, 59, 62], arp: [67, 71, 74, 79] },
};
type ChordName = keyof typeof CH;
const LOOP: ChordName[] = ["Am", "F", "C", "G"];
const INTRO: ChordName[] = ["Am", "Am", "F", "F", "G"];
const chordAtBar = (b: number): ChordName => (b < 5 ? INTRO[b]! : LOOP[(b - 5) % 4]!);

const DROP = 10.0;
const BREAK_START = 52.0;
const REDROP = 55.5;
const FINAL = 58.0;
const grooveOn = (t: number) => (t >= DROP && t < BREAK_START) || (t >= REDROP && t < FINAL);

const drums = bus();
const bass = bus();
const arp = bus();
const pad = bus();
const fx = bus();
const send = bus(); // reverb send
const kickTimes: number[] = [];

const KICK = kick(0.95);
const KICK_MUFFLED = kick(0.7, 260);

// Heartbeat + clock (0–8 s), building kick (4–9.5 s)
for (let b = 0; b < 4; b++) {
  for (let q = 0; q < 4; q++) {
    const t = b * BAR + q * BEAT;
    const tick = clockTick(q % 2 === 0, b < 2 ? 0.32 : 0.22);
    addMono(drums, t, tick, 1, q % 2 === 0 ? -0.25 : 0.25);
    addMono(send, t, tick, 0.25);
    if (b < 2 && (q === 0 || q === 2)) {
      addMono(drums, t, KICK_MUFFLED, 0.5);
      addMono(drums, t + 0.19, KICK_MUFFLED, 0.32);
    }
  }
}
for (let t = 4.0; t < 9.5 - 1e-9; t += BEAT) {
  const k = kick(0.5 + 0.4 * ((t - 4) / 5.5), 420 + (t - 4) * 900);
  addMono(drums, t, k);
  kickTimes.push(t);
}
for (let t = 4.0; t < 8.0 - 1e-9; t += BEAT / 2) {
  addMono(drums, t, noiseHit(Math.round(t * 1000), 0.06, "highpass", 8000, 0.7, 90, 0.16), 1, 0.2);
}
// Build bar (8–9.75): snare roll 8ths → 16ths, 16th hats
{
  let i = 0;
  for (let t = 8.0; t < 9.75 - 1e-9; t += t < 9.0 ? BEAT / 2 : S16, i++) {
    const a = 0.18 + 0.62 * ((t - 8) / 1.75);
    const s = snare(100 + i, a);
    addMono(drums, t, s, 1, i % 2 ? 0.15 : -0.15);
    addMono(send, t, s, 0.3);
  }
  for (let t = 8.0; t < 9.75 - 1e-9; t += S16) addMono(drums, t, noiseHit(Math.round(t * 977), 0.05, "highpass", 8500, 0.7, 110, 0.12), 1, -0.2);
}

// Main groove
for (let beatIdx = 0; beatIdx < DUR / BEAT; beatIdx++) {
  const t = beatIdx * BEAT;
  if (!grooveOn(t)) continue;
  const q = beatIdx % 4;
  addMono(drums, t, KICK);
  kickTimes.push(t);
  if (q === 1 || q === 3) {
    const c = clap(200 + beatIdx, 0.68);
    addMono(drums, t, c);
    addMono(send, t, c, 0.35);
  }
  // 16th closed hats with accents, open hat on the "and"
  const acc = [0.5, 0.28, 0.85, 0.3];
  for (let s = 0; s < 4; s++) {
    const th = t + s * S16;
    if (s === 2) {
      const oh = noiseHit(500 + beatIdx, 0.28, "highpass", 6200, 0.7, 13, 0.24);
      addMono(drums, th, oh, 1, 0.3);
      addMono(send, th, oh, 0.1);
    } else {
      addMono(drums, th, noiseHit(700 + beatIdx * 4 + s, 0.06, "highpass", 7800, 0.7, 95, 0.32 * acc[s]!), 1, -0.3);
    }
  }
  // Fills: last beat of bars 12 and 20 (lead into crashes at 26 s / 42 s)
  const bar = Math.floor(t / BAR);
  if ((bar === 12 || bar === 20) && q === 3) {
    for (let s = 0; s < 4; s++) {
      const sn = snare(900 + bar * 4 + s, 0.35 + s * 0.15);
      addMono(drums, t + s * S16, sn);
      addMono(send, t + s * S16, sn, 0.3);
    }
  }
}

// Bass
for (let b = 0; b < 29; b++) {
  const ch = CH[chordAtBar(b)];
  const t0 = b * BAR;
  if (t0 < 4.0) continue; // intro: drone only
  if (t0 >= BREAK_START && t0 < REDROP - 1e-9 && t0 + BAR <= REDROP + 1e-9) {
    // breakdown: sustained root
    addMono(bass, t0, bassNote(ch.root + 12, BAR - 0.02, 380, 0.42));
    continue;
  }
  for (let s = 0; s < 16; s++) {
    const t = t0 + s * S16;
    if (t >= 9.75 && t < DROP) continue; // pre-drop gap
    if (t >= BREAK_START && t < REDROP) continue;
    if (t >= FINAL) continue;
    const pre = t < DROP;
    if (pre && t < 8 && s % 2 === 1) continue; // 8ths before the build
    const pattern = [0, 0, 12, 0, 0, 12, 0, 7, 0, 0, 12, 0, 0, 12, 10, 12];
    const note = ch.root + 12 + (pre ? 0 : pattern[s]!);
    const cutoff = pre ? 260 + (t - 4) * 160 : 520 + (s % 4 === 2 ? 260 : 0);
    addMono(bass, t, bassNote(note, (pre && t < 8 ? BEAT / 2 : S16) * 0.92, cutoff, pre ? 0.4 : 0.55));
  }
}

// Arp (from the drop; also softly through the breakdown)
{
  const shapes = [
    [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 3, 2, 1, 2],
    [0, 2, 1, 3, 0, 2, 1, 3, 2, 3, 1, 2, 0, 3, 2, 1],
  ];
  for (let b = 5; b < 29; b++) {
    const ch = CH[chordAtBar(b)];
    const shape = shapes[Math.floor((b - 5) / 8) % 2]!;
    for (let s = 0; s < 16; s++) {
      const t = b * BAR + s * S16;
      if (t >= FINAL) continue;
      const inBreak = t >= BREAK_START && t < REDROP;
      const a = inBreak ? 0.11 : 0.2;
      const bright = inBreak ? 0.35 : 0.55 + 0.45 * (s % 4 === 0 ? 1 : 0.5);
      const note = arpNote(ch.arp[shape[s]!]!, S16 * 1.6, a, bright);
      addMono(arp, t, note);
      addMono(send, t, note, 0.25);
    }
  }
}

// Pad (whole timeline, filter automated below)
const padRng = rng(77);
const padChord = (t0: number, len: number, notes: number[], amp: number) => {
  for (const n of notes) {
    for (const d of [-0.09, 0, 0.09]) {
      const f = midiToHz(n + d);
      const total = sec(len + 0.4);
      const sig = new Float32Array(total);
      let ph = padRng();
      for (let i = 0; i < total; i++) {
        const t = i / SR;
        ph = (ph + f / SR) % 1;
        const env = Math.min(1, t / 0.25) * Math.min(1, Math.max(0, (len + 0.4 - t) / 0.4));
        sig[i] = polyBlepSaw(ph, f / SR) * env * amp;
      }
      addMono(pad, t0, sig, 1, d * 7);
    }
  }
};
for (let b = 0; b < 29; b++) padChord(b * BAR, BAR, CH[chordAtBar(b)].pad, 0.06);
padChord(FINAL, 2.0, CH.Am.pad.concat([45 + 12]), 0.09); // final stab (Am + A3)

const padCutoff = (t: number): number => {
  if (t < 8) return 380 + (t / 8) * 500;
  if (t < 9.75) return 880 + ((t - 8) / 1.75) * 2600;
  if (t < DROP) return 600;
  if (t < BREAK_START) return 2300 + 400 * Math.sin(t * 0.7);
  if (t < REDROP) return 1100 + ((t - BREAK_START) / 3.5) * 1800;
  if (t < FINAL) return 2600;
  return 2600 * Math.exp(-(t - FINAL) * 1.2) + 500;
};
for (let c = 0; c < 2; c++) {
  const lp = new Biquad(SR, "lowpass", 500, 0.8);
  const x = pad[c]!;
  for (let i = 0; i < N; i++) {
    if (i % 32 === 0) lp.setParams(padCutoff(i / SR), 0.8);
    x[i] = lp.process(x[i]!);
  }
}
mixInto(send, pad, 0.2);

// Drone (intro + breakdown)
{
  const sig = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    let g = 0;
    if (t < 9.75) g = Math.min(1, t / 1.0) * (t > 9.5 ? (9.75 - t) / 0.25 : 1);
    else if (t >= BREAK_START && t < REDROP) g = Math.min(1, (t - BREAK_START) / 0.5) * Math.min(1, (REDROP - t) / 0.1);
    if (g > 0) sig[i] = (Math.sin(2 * Math.PI * 55 * t) * 0.8 + Math.sin(2 * Math.PI * 110 * t) * 0.25) * g * 0.15;
  }
  addMono(fx, 0, sig);
}

// Risers, crashes, booms
const riser = (len: number, seed: number): Stereo => {
  const n = sec(len);
  const out = bus(n);
  for (let c = 0; c < 2; c++) {
    const r = rng(seed + c);
    const bp = new Biquad(SR, "bandpass", 400, 1.2);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const p = t / len;
      if (i % 32 === 0) bp.setParams(400 * Math.pow(9000 / 400, p), 1.2);
      ph += (300 * Math.pow(5, p)) / SR;
      out[c]![i] = (bp.process(r() * 2 - 1) * 1.4 + Math.sin(2 * Math.PI * ph) * 0.25) * p * p;
    }
  }
  return out;
};
const crash = (seed: number, len = 2.2): Stereo => {
  const n = sec(len);
  const out = bus(n);
  for (let c = 0; c < 2; c++) {
    const r = rng(seed + c * 31);
    const hp = new Biquad(SR, "highpass", 4200, 0.6);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      out[c]![i] = hp.process(r() * 2 - 1) * Math.exp(-t * 3.2) * attack(t, 0.001);
    }
  }
  return out;
};
const boom = (len = 1.8) => {
  const n = sec(len);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (31 + 40 * Math.exp(-t * 4)) / SR;
    out[i] = Math.sin(2 * Math.PI * ph) * Math.exp(-t * 2.4) * attack(t, 0.002);
  }
  return out;
};
addStereo(fx, 8.0, riser(1.75, 900), 0.32);
addStereo(fx, 54.5, riser(1.0, 950), 0.3);
for (const t of [DROP, 26.0, 42.0, REDROP, FINAL]) {
  const c = crash(Math.round(t * 10));
  addStereo(fx, t, c, t === DROP || t === FINAL ? 0.3 : 0.22);
  addStereo(send, t, c, 0.12);
}
addMono(fx, DROP, boom(), 0.55);
addMono(fx, FINAL, boom(2.0), 0.55);
addMono(drums, FINAL, KICK, 1.0);
// Breakdown → redrop snare roll
for (let i = 0, t = 54.5; t < REDROP - 1e-9; t += S16, i++) {
  const s = snare(1200 + i, 0.2 + 0.5 * ((t - 54.5) / 1.0));
  addMono(drums, t, s);
  addMono(send, t, s, 0.3);
}
// Soft hats through breakdown
for (let t = BREAK_START; t < 54.5 - 1e-9; t += BEAT / 2) addMono(drums, t, noiseHit(Math.round(t * 333), 0.05, "highpass", 8200, 0.7, 100, 0.1), 1, 0.25);

// Arp ping-pong delay (3/16)
{
  const d = sec(S16 * 3);
  const fb = 0.38;
  const wet = bus();
  for (let i = 0; i < N; i++) {
    const inp = (arp[0]![i]! + arp[1]![i]!) * 0.5;
    const l = i >= d ? wet[1]![i - d]! * fb + inp : inp;
    const r = i >= d ? wet[0]![i - d]! * fb : 0;
    wet[0]![i] = l;
    wet[1]![i] = r;
  }
  // delay line holds dry+feedback on L; subtract the dry part to keep only echoes
  for (let i = 0; i < N; i++) wet[0]![i]! -= (arp[0]![i]! + arp[1]![i]!) * 0.5;
  mixInto(arp, wet, 0.32);
}

// Sidechain pump on bass/pad/arp from kicks after the drop
{
  const pumpGain = new Float32Array(N).fill(1);
  for (const kt of kickTimes) {
    if (kt < DROP) continue;
    const s0 = sec(kt);
    for (let i = 0; i < sec(0.45); i++) {
      const j = s0 + i;
      if (j >= N) break;
      pumpGain[j] = Math.min(pumpGain[j]!, 1 - 0.5 * Math.exp(-(i / SR) * 11));
    }
  }
  for (const b of [bass, pad, arp]) for (let c = 0; c < 2; c++) for (let i = 0; i < N; i++) b[c]![i]! *= pumpGain[i]!;
}

// Reverb
const rev = new Reverb(SR, 0.84, 0.32);
const wetRev = bus();
for (let i = 0; i < N; i++) {
  const [l, r] = rev.process(send[0]![i]!, send[1]![i]!);
  wetRev[0]![i] = l;
  wetRev[1]![i] = r;
}

// Master
const master = bus();
mixInto(master, drums, 1.0);
mixInto(master, bass, 0.9);
mixInto(master, arp, 1.0);
mixInto(master, pad, 1.0);
mixInto(master, fx, 1.0);
mixInto(master, wetRev, 2.6);
for (let c = 0; c < 2; c++) {
  const hp = new Biquad(SR, "highpass", 28, 0.7);
  const x = master[c]!;
  for (let i = 0; i < N; i++) {
    let v = hp.process(x[i]!);
    v = Math.tanh(v * 1.15) / 1.15;
    // 30 ms fade-in, end hard at 60.000 s with a 120 ms fade (tail is part of the final hit)
    const t = i / SR;
    v *= Math.min(1, t / 0.03) * Math.min(1, (DUR - t) / 0.12);
    // "Stop" gate: near-silence for the last half-beat before the drop (9.75–10.0 s)
    const GATE_A = 9.75, GATE_B = DROP, RAMP = 0.008, FLOOR = 0.04;
    if (t > GATE_A - RAMP && t < GATE_B) {
      const g = t < GATE_A ? 1 - ((t - (GATE_A - RAMP)) / RAMP) * (1 - FLOOR) : t > GATE_B - RAMP ? FLOOR + ((t - (GATE_B - RAMP)) / RAMP) * (1 - FLOOR) : FLOOR;
      v *= g;
    }
    x[i] = v;
  }
}
const musicDir = join(ROOT, "assets/audio/music");
const sfxDir = join(ROOT, "assets/audio/sfx");
mkdirSync(musicDir, { recursive: true });
mkdirSync(sfxDir, { recursive: true });
const music = normalize({ sampleRate: SR, channels: [master[0], master[1]] }, -1);
writeWav(join(musicDir, "night-shift-120bpm.wav"), music);
console.log(`music: ${(master[0].length / SR).toFixed(3)} s, peak ${peak(music).toFixed(3)}`);

// ───────────────────────── SFX ─────────────────────────
const sfx = (name: string, len: number, render: (out: Stereo, n: number) => void, reverbMix = 0) => {
  const n = sec(len);
  const out = bus(n);
  render(out, n);
  if (reverbMix > 0) {
    const rv = new Reverb(SR, 0.78, 0.35);
    for (let i = 0; i < n; i++) {
      const [l, r] = rv.process(out[0]![i]!, out[1]![i]!);
      out[0]![i]! += l * reverbMix;
      out[1]![i]! += r * reverbMix;
    }
  }
  for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) out[c]![i]! *= Math.min(1, (n - i) / sec(0.02));
  const a = normalize({ sampleRate: SR, channels: [out[0], out[1]] }, -1);
  writeWav(join(sfxDir, `${name}.wav`), a);
  console.log(`sfx/${name}.wav ${len}s`);
};

sfx("whoosh", 0.8, (out, n) => {
  for (let c = 0; c < 2; c++) {
    const r = rng(41 + c);
    const bp = new Biquad(SR, "bandpass", 300, 1.6);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const p = t / 0.8;
      if (i % 32 === 0) bp.setParams(p < 0.55 ? 300 * Math.pow(18, p / 0.55) : 5400 * Math.pow(0.15, (p - 0.55) / 0.45), 1.6);
      const env = Math.pow(Math.sin(Math.PI * Math.min(1, p * 1.05)), 2.2);
      const pan = c === 0 ? 1 - p * 0.7 : 0.3 + p * 0.7;
      out[c]![i] = bp.process(r() * 2 - 1) * env * pan;
    }
  }
}, 0.4);

sfx("impact", 1.8, (out, n) => {
  const b = boom(1.8);
  const k = kick(1);
  for (let c = 0; c < 2; c++) {
    const r = rng(51 + c);
    const lp = new Biquad(SR, "lowpass", 2400, 0.7);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      out[c]![i] = b[i]! * 0.9 + (i < k.length ? k[i]! * 0.8 : 0) + lp.process(r() * 2 - 1) * Math.exp(-t * 7) * 0.5;
    }
  }
}, 0.6);

sfx("glitch", 0.36, (out, n) => {
  const r = rng(61);
  let i = 0;
  while (i < n) {
    const sliceLen = sec(0.018 + r() * 0.035);
    const f = 180 + r() * 1900;
    const hold = 1 + Math.floor(r() * 10);
    const bits = 3 + Math.floor(r() * 3);
    const pan = r() * 2 - 1;
    const isNoise = r() < 0.35;
    let held = 0;
    for (let k = 0; k < sliceLen && i < n; k++, i++) {
      if (k % hold === 0) {
        const raw = isNoise ? r() * 2 - 1 : Math.sign(Math.sin(2 * Math.PI * f * (i / SR)));
        const q = Math.pow(2, bits);
        held = Math.round(raw * q) / q;
      }
      const env = Math.min(1, k / 40) * Math.min(1, (sliceLen - k) / 40);
      out[0]![i] = held * env * (1 - pan) * 0.5;
      out[1]![i] = held * env * (1 + pan) * 0.5;
    }
    i += sec(r() < 0.3 ? 0.012 : 0);
  }
});

const pluck = (out: Stereo, start: number, hz: number, amp: number, decay: number, pan = 0) => {
  const s0 = sec(start);
  const n = out[0]!.length;
  for (let i = s0; i < n; i++) {
    const t = (i - s0) / SR;
    const v = (Math.sin(2 * Math.PI * hz * t) + 0.35 * Math.sin(4 * Math.PI * hz * t) + 0.12 * Math.sin(6 * Math.PI * hz * t)) * Math.exp(-t * decay) * attack(t, 0.002) * amp;
    out[0]![i]! += v * (1 - pan) * 0.5;
    out[1]![i]! += v * (1 + pan) * 0.5;
  }
};

sfx("notif", 0.5, (out) => {
  pluck(out, 0, 1318.5, 0.8, 14, -0.15);
  pluck(out, 0.075, 1975.5, 0.7, 12, 0.15);
}, 0.35);

sfx("success", 0.7, (out) => {
  pluck(out, 0, 880, 0.6, 10, -0.3);
  pluck(out, 0.06, 1108.7, 0.6, 10, 0);
  pluck(out, 0.12, 1318.5, 0.7, 8, 0.3);
  pluck(out, 0.12, 1760, 0.25, 6, 0);
}, 0.45);

sfx("tick", 0.12, (out, n) => {
  const r = rng(71);
  const hp = new Biquad(SR, "highpass", 3000, 0.7);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const v = hp.process(r() * 2 - 1) * Math.exp(-t * 320) * 0.7 + Math.sin(2 * Math.PI * 1750 * t) * Math.exp(-t * 140) * 0.6;
    out[0]![i] = v;
    out[1]![i] = v;
  }
});

sfx("alert", 0.72, (out, n) => {
  const lp = [new Biquad(SR, "lowpass", 2600, 0.8), new Biquad(SR, "lowpass", 2600, 0.8)];
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const gate = (t < 0.22 ? 1 : 0) + (t >= 0.3 && t < 0.52 ? 1 : 0);
    const ge = gate * Math.min(1, ((t % 0.3) / 0.005)) * Math.min(1, Math.max(0, ((t < 0.3 ? 0.22 : 0.52) - t) / 0.01));
    const sq = Math.sign(Math.sin(2 * Math.PI * 220 * t)) * 0.5 + Math.sign(Math.sin(2 * Math.PI * 233 * t)) * 0.5;
    const v = Math.tanh(sq * 1.5) * ge;
    out[0]![i] = lp[0]!.process(v);
    out[1]![i] = lp[1]!.process(v);
  }
}, 0.2);

sfx("typing", 1.0, (out, n) => {
  const r = rng(81);
  let t0 = 0.01;
  while (t0 < 0.92) {
    const s0 = sec(t0);
    const bp = new Biquad(SR, "bandpass", 2600 + r() * 1600, 1.4);
    const amp = 0.55 + r() * 0.45;
    const pan = (r() * 2 - 1) * 0.4;
    for (let i = 0; i < sec(0.05) && s0 + i < n; i++) {
      const t = i / SR;
      const v = (bp.process(r() * 2 - 1) * Math.exp(-t * 260) + Math.sin(2 * Math.PI * 150 * t) * Math.exp(-t * 90) * 0.25) * amp;
      out[0]![s0 + i]! += v * (1 - pan) * 0.5;
      out[1]![s0 + i]! += v * (1 + pan) * 0.5;
    }
    t0 += 0.055 + r() * 0.06;
  }
});

console.log("done");
