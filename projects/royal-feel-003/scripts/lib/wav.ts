// Minimal PCM WAV read/write (16-bit integer and 32-bit float input) — no dependencies.
import { readFileSync, writeFileSync } from "node:fs";

export interface AudioBuffer {
  sampleRate: number;
  channels: Float32Array[]; // one Float32Array per channel, range [-1, 1]
}

export const readWav = (path: string): AudioBuffer => {
  const buf = readFileSync(path);
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error(`${path}: not a RIFF/WAVE file`);
  }
  let offset = 12;
  let fmt: { format: number; channels: number; sampleRate: number; bits: number } | null = null;
  let dataStart = -1;
  let dataLen = 0;
  while (offset + 8 <= buf.length) {
    const id = buf.toString("ascii", offset, offset + 4);
    const size = view.getUint32(offset + 4, true);
    const body = offset + 8;
    if (id === "fmt ") {
      fmt = {
        format: view.getUint16(body, true),
        channels: view.getUint16(body + 2, true),
        sampleRate: view.getUint32(body + 4, true),
        bits: view.getUint16(body + 14, true),
      };
    } else if (id === "data") {
      dataStart = body;
      dataLen = Math.min(size, buf.length - body);
      break;
    }
    offset = body + size + (size % 2);
  }
  if (!fmt || dataStart < 0) throw new Error(`${path}: missing fmt/data chunk`);
  const bytesPerSample = fmt.bits / 8;
  const frames = Math.floor(dataLen / (bytesPerSample * fmt.channels));
  const channels = Array.from({ length: fmt.channels }, () => new Float32Array(frames));
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < fmt.channels; c++) {
      const p = dataStart + (i * fmt.channels + c) * bytesPerSample;
      let v: number;
      if (fmt.format === 3 && fmt.bits === 32) v = view.getFloat32(p, true);
      else if (fmt.bits === 16) v = view.getInt16(p, true) / 32768;
      else if (fmt.bits === 24) {
        const b = (view.getUint8(p) | (view.getUint8(p + 1) << 8) | (view.getInt8(p + 2) << 16));
        v = b / 8388608;
      } else throw new Error(`${path}: unsupported ${fmt.bits}-bit format ${fmt.format}`);
      channels[c]![i] = v;
    }
  }
  return { sampleRate: fmt.sampleRate, channels };
};

/** Writes 16-bit PCM WAV with TPDF-free simple rounding and hard clip safety. */
export const writeWav = (path: string, audio: AudioBuffer): void => {
  const nCh = audio.channels.length;
  const frames = audio.channels[0]!.length;
  const dataLen = frames * nCh * 2;
  const buf = Buffer.alloc(44 + dataLen);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + dataLen, 4);
  buf.write("WAVE", 8, "ascii");
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(nCh, 22);
  buf.writeUInt32LE(audio.sampleRate, 24);
  buf.writeUInt32LE(audio.sampleRate * nCh * 2, 28);
  buf.writeUInt16LE(nCh * 2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(dataLen, 40);
  let p = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < nCh; c++) {
      const s = Math.max(-1, Math.min(1, audio.channels[c]![i]!));
      buf.writeInt16LE(Math.round(s * 32767), p);
      p += 2;
    }
  }
  writeFileSync(path, buf);
};

/** Cubic (Catmull-Rom) resampler — adequate for speech/SFX rate conversion. */
export const resample = (a: AudioBuffer, targetRate: number): AudioBuffer => {
  if (a.sampleRate === targetRate) return a;
  const ratio = a.sampleRate / targetRate;
  const outLen = Math.floor(a.channels[0]!.length / ratio);
  const channels = a.channels.map((x) => {
    const y = new Float32Array(outLen);
    const at = (i: number) => x[Math.min(Math.max(i, 0), x.length - 1)]!;
    for (let n = 0; n < outLen; n++) {
      const pos = n * ratio;
      const i = Math.floor(pos);
      const t = pos - i;
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      y[n] = p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
    }
    return y;
  });
  return { sampleRate: targetRate, channels };
};

export const durationSec =(a: AudioBuffer): number => a.channels[0]!.length / a.sampleRate;

export const peak = (a: AudioBuffer): number => {
  let m = 0;
  for (const ch of a.channels) for (let i = 0; i < ch.length; i++) m = Math.max(m, Math.abs(ch[i]!));
  return m;
};

export const normalize = (a: AudioBuffer, targetDb = -1): AudioBuffer => {
  const p = peak(a);
  if (p === 0) return a;
  const g = Math.pow(10, targetDb / 20) / p;
  for (const ch of a.channels) for (let i = 0; i < ch.length; i++) ch[i] = ch[i]! * g;
  return a;
};
