// Gate 3 — Asset validation (bun run gate:3). Every asset referenced in scene-plan.json (plus the music bed)
// must exist under assets/, be decodable, match its planned duration, and be registered in asset-manifest.md.
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { readWav } from "./lib/wav";
import { videoConfig } from "../src/videoConfig";
import { music } from "../src/data/music";

const ROOT = join(import.meta.dir, "..");
const plan: { scene_id: string; assets: string[]; vo: { file: string; duration_frames: number } | null; sfx_cues: { file: string }[] }[] =
  JSON.parse(readFileSync(join(ROOT, "scene-plan.json"), "utf8"));
const manifestPath = join(ROOT, "asset-manifest.md");
const manifest = existsSync(manifestPath) ? readFileSync(manifestPath, "utf8") : null;

const refs = new Map<string, Set<string>>();
const add = (file: string, scene: string) => (refs.get(file) ?? refs.set(file, new Set()).get(file)!).add(scene);
for (const s of plan) {
  s.assets.forEach((a) => add(a, s.scene_id));
  if (s.vo) add(s.vo.file, s.scene_id);
  s.sfx_cues.forEach((c) => add(c.file, s.scene_id));
}
if (music.file) add(music.file, "ALL");

let missing = 0, broken = 0, unregistered = 0;
const errors: string[] = [];
const warnings: string[] = [];
if (!manifest) warnings.push("asset-manifest.md not found — registration check skipped (create it in Phase 4)");
console.log(`[GATE 3] ${refs.size} unique assets referenced`);
for (const [file, scenes] of [...refs].sort()) {
  const p = join(ROOT, "assets", file);
  if (!existsSync(p)) { missing++; errors.push(`MISSING ${file} (used in ${[...scenes].join(",")})`); continue; }
  let info = `${(statSync(p).size / 1024).toFixed(1)} KB`;
  try {
    if (file.endsWith(".wav")) {
      const w = readWav(p);
      const dur = w.channels[0]!.length / w.sampleRate;
      info += ` · ${w.sampleRate} Hz · ${w.channels.length} ch · ${dur.toFixed(3)} s`;
      if (dur <= 0) throw new Error("zero-length audio");
      const voScene = plan.find((s) => s.vo?.file === file);
      if (voScene?.vo && Math.ceil(dur * videoConfig.fps) !== voScene.vo.duration_frames) throw new Error(`VO frames ${Math.ceil(dur * videoConfig.fps)} != plan ${voScene.vo.duration_frames}`);
      const compSec = videoConfig.durationInFrames / videoConfig.fps;
      if (file === music.file && dur < compSec - 0.01) warnings.push(`music ${dur.toFixed(2)} s shorter than composition ${compSec.toFixed(2)} s`);
    } else if (file.endsWith(".woff2")) {
      if (readFileSync(p).toString("ascii", 0, 4) !== "wOF2") throw new Error("bad woff2 signature");
      info += " · woff2 OK";
    }
  } catch (e) {
    broken++;
    errors.push(`BROKEN ${file}: ${(e as Error).message}`);
    continue;
  }
  if (manifest && !manifest.includes(file.split("/").pop()!)) { unregistered++; errors.push(`UNREGISTERED ${file} (not in asset-manifest.md)`); }
  console.log(`  OK   ${file.padEnd(40)} ${info}`);
}
for (const w of warnings) console.log(`  WARN ${w}`);
for (const e of errors) console.log(`  FAIL ${e}`);
console.log(`[GATE 3] Missing: ${missing} | Broken: ${broken} | Unregistered: ${unregistered}`);
console.log(errors.length === 0 ? "[GATE 3] PASS" : "[GATE 3] FAIL");
process.exit(errors.length === 0 ? 0 : 1);
