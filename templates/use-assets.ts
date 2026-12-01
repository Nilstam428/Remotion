// Pull files from the shared library (asset/ in the main folder) into a project WITHOUT duplicating them.
// Files are hard-linked (same bytes on disk, zero extra space); falls back to a copy only if linking fails.
// Usage:  bun templates/use-assets.ts <project-id> <library-path>[=<dest-path>] ...
//   library-path: file or folder relative to asset/   (e.g. rooms/kitchen.png, brand, sound-effects/Click)
//   dest-path:    where it lands under projects/<id>/assets/  (default: lib/<library-path>)
// Example: bun templates/use-assets.ts royal-feel-004 brand/logo-rayelfeel.png=images/brand/logo.png rooms
//   → scene-plan refers to "images/brand/logo.png" and "lib/rooms/kitchen.png"
import { copyFileSync, existsSync, linkSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";

const ROOT = join(import.meta.dir, "..");
const LIB = join(ROOT, "asset");
const [id, ...specs] = process.argv.slice(2);
if (!id || specs.length === 0) {
  console.error("Usage: bun templates/use-assets.ts <project-id> <library-path>[=<dest-path>] ...");
  process.exit(1);
}
const projectAssets = join(ROOT, "projects", id, "assets");
if (!existsSync(projectAssets)) {
  console.error(`projects/${id}/assets not found — create the project first (bun templates/new-project.ts).`);
  process.exit(1);
}

let linked = 0, copied = 0;
const place = (src: string, dest: string) => {
  if (statSync(src).isDirectory()) {
    for (const f of readdirSync(src)) place(join(src, f), join(dest, f));
    return;
  }
  mkdirSync(dirname(dest), { recursive: true });
  rmSync(dest, { force: true });
  try { linkSync(src, dest); linked++; } catch { copyFileSync(src, dest); copied++; }
};

for (const spec of specs) {
  const [from, to] = spec.split("=");
  const src = join(LIB, from);
  if (!existsSync(src)) { console.error(`MISSING asset/${from}`); process.exitCode = 1; continue; }
  const dest = join(projectAssets, to ?? join("lib", from));
  place(src, dest);
  console.log(`asset/${from} -> ${relative(projectAssets, dest).replaceAll("\\", "/")}`);
}
console.log(`${linked} hard-linked, ${copied} copied.`);
