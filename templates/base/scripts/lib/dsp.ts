// Tiny deterministic DSP toolkit for offline audio synthesis (no dependencies).

/** Seeded PRNG (mulberry32) — deterministic noise so renders are reproducible. */
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export type FilterType = "lowpass" | "highpass" | "bandpass" | "peak" | "highshelf";

/** RBJ-cookbook biquad. Call setParams() any time (e.g. per block) for sweeps. */
export class Biquad {
  private b0 = 1; private b1 = 0; private b2 = 0; private a1 = 0; private a2 = 0;
  private x1 = 0; private x2 = 0; private y1 = 0; private y2 = 0;
  constructor(private sr: number, private type: FilterType, freq: number, q = 0.707, gainDb = 0) {
    this.setParams(freq, q, gainDb);
  }
  setParams(freq: number, q = 0.707, gainDb = 0): void {
    const f = Math.min(Math.max(freq, 10), this.sr * 0.45);
    const w = (2 * Math.PI * f) / this.sr;
    const cos = Math.cos(w);
    const sin = Math.sin(w);
    const alpha = sin / (2 * q);
    const A = Math.pow(10, gainDb / 40);
    let b0: number, b1: number, b2: number, a0: number, a1: number, a2: number;
    switch (this.type) {
      case "lowpass":
        b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = (1 - cos) / 2; a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha; break;
      case "highpass":
        b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = (1 + cos) / 2; a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha; break;
      case "bandpass":
        b0 = alpha; b1 = 0; b2 = -alpha; a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha; break;
      case "peak":
        b0 = 1 + alpha * A; b1 = -2 * cos; b2 = 1 - alpha * A; a0 = 1 + alpha / A; a1 = -2 * cos; a2 = 1 - alpha / A; break;
      case "highshelf": {
        const s = 2 * Math.sqrt(A) * alpha;
        b0 = A * ((A + 1) + (A - 1) * cos + s); b1 = -2 * A * ((A - 1) + (A + 1) * cos); b2 = A * ((A + 1) + (A - 1) * cos - s);
        a0 = (A + 1) - (A - 1) * cos + s; a1 = 2 * ((A - 1) - (A + 1) * cos); a2 = (A + 1) - (A - 1) * cos - s; break;
      }
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
  }
  process(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

/** Freeverb-lite stereo reverb (Schroeder combs + allpasses). */
export class Reverb {
  private combsL: Comb[]; private combsR: Comb[]; private apL: Allpass[]; private apR: Allpass[];
  constructor(sr: number, roomSize = 0.82, damp = 0.3) {
    const scale = sr / 44100;
    const combT = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
    const apT = [556, 441, 341, 225];
    const spread = 23;
    this.combsL = combT.map((t) => new Comb(Math.round(t * scale), roomSize, damp));
    this.combsR = combT.map((t) => new Comb(Math.round((t + spread) * scale), roomSize, damp));
    this.apL = apT.map((t) => new Allpass(Math.round(t * scale)));
    this.apR = apT.map((t) => new Allpass(Math.round((t + spread) * scale)));
  }
  process(inL: number, inR: number): [number, number] {
    const input = (inL + inR) * 0.015;
    let l = 0; let r = 0;
    for (const c of this.combsL) l += c.process(input);
    for (const c of this.combsR) r += c.process(input);
    for (const a of this.apL) l = a.process(l);
    for (const a of this.apR) r = a.process(r);
    return [l, r];
  }
}

class Comb {
  private buf: Float32Array; private i = 0; private store = 0;
  constructor(size: number, private feedback: number, private damp: number) { this.buf = new Float32Array(size); }
  process(x: number): number {
    const out = this.buf[this.i]!;
    this.store = out * (1 - this.damp) + this.store * this.damp;
    this.buf[this.i] = x + this.store * this.feedback;
    this.i = (this.i + 1) % this.buf.length;
    return out;
  }
}

class Allpass {
  private buf: Float32Array; private i = 0;
  constructor(size: number) { this.buf = new Float32Array(size); }
  process(x: number): number {
    const b = this.buf[this.i]!;
    const out = -x + b;
    this.buf[this.i] = x + b * 0.5;
    this.i = (this.i + 1) % this.buf.length;
    return out;
  }
}

export const midiToHz = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);
export const dbToGain = (db: number): number => Math.pow(10, db / 20);
export const softClip = (x: number): number => Math.tanh(x);

/** Band-limited-ish saw via polyBLEP. */
export const polyBlepSaw = (phase: number, dt: number): number => {
  let v = 2 * phase - 1;
  if (phase < dt) { const t = phase / dt; v -= t + t - t * t - 1; }
  else if (phase > 1 - dt) { const t = (phase - 1) / dt; v -= t * t + t + t + 1; }
  return v;
};
