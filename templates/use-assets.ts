// Link shared assets into a project without duplicating media when possible.
// Usage: bun templates/use-assets.ts <project-id> <library-path>[=<dest-path>] ... [--replace]
// Existing different files are preserved unless --replace is explicitly supplied.
import { copyFileSync, existsSync, linkSync, lstatSync, mkdirSync, readdirSync, realpathSync, renameSync, statSync, unlinkSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

const ROOT = join(import.meta.dir, "..");
const LIB = join(ROOT, "asset");
const [id, ...args] = process.argv.slice(2);
const replace = args.includes("--replace");
const specs = args.filter((arg) => arg !== "--replace");
if (!id || !/^[a-z0-9][a-z0-9-]*$/.test(id) || !specs.length) {
  console.error("Usage: bun templates/use-assets.ts <project-id> <library-path>[=<dest-path>] ... [--replace]");
  process.exit(1);
}
function inside(root: string, target: string) {
  const rel = relative(root, target);
  return !!rel && rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel);
}
function safe(root: string, input: string) {
  if (!input || isAbsolute(input) || /^[A-Za-z]:/.test(input) || input.split(/[\\/]/).includes("..")) {
    throw new Error("Unsafe relative path: " + input);
  }
  const target = resolve(root, input);
  if (!inside(root, target)) throw new Error("Path escapes root: " + input);
  return target;
}
function noSymlinks(root: string, target: string) {
  let current = target;
  while (current !== root) {
    if (!inside(root, current)) throw new Error("Path escapes root: " + target);
    try {
      if (lstatSync(current).isSymbolicLink()) throw new Error("Symlink not allowed: " + current);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    current = dirname(current);
  }
}
const project = join(ROOT, "projects", id);
const projectAssets = join(project, "assets");
if (!existsSync(join(project, "package.json")) || !existsSync(LIB)) {
  console.error("Project or shared asset library missing. Create the project and restore local assets first.");
  process.exit(1);
}
noSymlinks(ROOT, LIB);
noSymlinks(ROOT, projectAssets);
mkdirSync(projectAssets, { recursive: true });

const planned = new Map<string, string>();
function collect(src: string, dest: string) {
  noSymlinks(LIB, src);
  noSymlinks(projectAssets, dest);
  const info = statSync(src);
  if (info.isDirectory()) {
    for (const name of readdirSync(src)) collect(join(src, name), join(dest, name));
    return;
  }
  if (!info.isFile()) throw new Error("Not a regular asset: " + src);
  if (planned.has(dest) && planned.get(dest) !== src) throw new Error("Duplicate destination: " + dest);
  planned.set(dest, src);
}
function sameFile(src: string, dest: string) {
  const a = statSync(src), b = statSync(dest);
  return realpathSync(src) === realpathSync(dest) || (a.ino !== 0 && a.ino === b.ino && a.dev === b.dev);
}
let linked = 0, copied = 0, skipped = 0;
try {
  for (const spec of specs) {
    const index = spec.indexOf("=");
    const from = index < 0 ? spec : spec.slice(0, index);
    const to = index < 0 ? join("lib", from) : spec.slice(index + 1);
    collect(safe(LIB, from), safe(projectAssets, to));
  }
  // Preflight every destination before linking or replacing any files.
  for (const [dest, src] of planned) {
    if (existsSync(dest) && (!statSync(dest).isFile() || (!sameFile(src, dest) && !replace))) {
      throw new Error("Destination already exists: " + dest + " (use --replace only if intended)");
    }
    let parent = dirname(dest);
    while (parent !== projectAssets) {
      if (planned.has(parent) || (existsSync(parent) && !statSync(parent).isDirectory())) {
        throw new Error("Destination parent is not a directory: " + parent);
      }
      parent = dirname(parent);
    }
  }
  for (const [dest, src] of planned) {
    if (existsSync(dest) && sameFile(src, dest)) { skipped++; continue; }
    mkdirSync(dirname(dest), { recursive: true });
    // Stage a replacement before unlinking any existing destination.
    const stage = dest + ".asset-link-" + crypto.randomUUID();
    let usedCopy = false;
    try {
      try { linkSync(src, stage); } catch { copyFileSync(src, stage, 1); usedCopy = true; }
      if (replace) {
        renameSync(stage, dest);
      } else if (usedCopy) {
        copyFileSync(stage, dest, 1);
      } else {
        linkSync(stage, dest);
      }
      if (usedCopy) copied++; else linked++;
    } finally {
      if (existsSync(stage)) unlinkSync(stage);
    }
    console.log(relative(ROOT, src) + " -> " + relative(projectAssets, dest));
  }
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
console.log(linked + " hard-linked, " + copied + " copied, " + skipped + " already linked.");
