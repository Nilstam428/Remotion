// Scaffold a new video project from templates/base + a preset overlay.
// Usage:  bun templates/new-project.ts <preset> <project-id> ["Video title"]
//   preset: base | social-media | explainer | documentary | promotional | royal-reel
// Example: bun templates/new-project.ts royal-reel royal-feel-002 "Royal Feel — Kitchen"
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";

const ROOT = join(import.meta.dir, "..");
const TEMPLATES = join(ROOT, "templates");
const presets = ["base", ...readdirSync(TEMPLATES).filter((d) => existsSync(join(TEMPLATES, d, "overlay")))];

const [preset, id, title] = process.argv.slice(2);
if (!preset || !id || !presets.includes(preset)) {
  console.error(`Usage: bun templates/new-project.ts <${presets.join(" | ")}> <project-id> ["Video title"]`);
  process.exit(1);
}
if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) {
  console.error(`Invalid project id "${id}" — use lowercase letters, digits and dashes (e.g. project-002).`);
  process.exit(1);
}
const dest = join(ROOT, "projects", id);
if (existsSync(dest)) {
  console.error(`projects/${id} already exists — refusing to overwrite.`);
  process.exit(1);
}

const skip = [`${sep}node_modules`, `${sep}build`, `${sep}out${sep}`, `${sep}.remotion`, `${sep}bun.lock`];
if (!existsSync(join(ROOT, "node_modules", "remotion"))) {
  console.error("Shared node_modules missing — run `bun install` once in the main folder first.");
  process.exit(1);
}
cpSync(join(TEMPLATES, "base"), dest, { recursive: true, filter: (src) => !skip.some((s) => src.includes(s)) });
if (preset !== "base") cpSync(join(TEMPLATES, preset, "overlay"), dest, { recursive: true });
mkdirSync(join(dest, "out"), { recursive: true });
mkdirSync(join(dest, "assets"), { recursive: true });
const agentRules = ["AGENTS.md", "agents.md"].find((name) => existsSync(join(ROOT, name)));
if (agentRules) cpSync(join(ROOT, agentRules), join(dest, agentRules));

// Presets can list base files they replace or drop in overlay/.remove (one relative path per line).
const removeList = join(dest, ".remove");
if (existsSync(removeList)) {
  const rels = readFileSync(removeList, "utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  const paths = rels.map((rel) => {
    const target = resolve(dest, rel);
    const within = relative(dest, target);
    if (!within || within === ".." || within.startsWith(`..${sep}`) || isAbsolute(within)) {
      throw new Error(`Unsafe .remove entry: ${rel}`);
    }
    return target;
  });
  for (const target of paths) rmSync(target, { force: true, recursive: true });
  rmSync(removeList, { force: true });
}

const pkgPath = join(dest, "package.json");
const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
pkg.name = id;
pkg.description = `${title ?? id} (${preset} template)`;
// Dependencies live ONCE in the main folder's package.json/node_modules; projects resolve them from there.
delete pkg.dependencies;
delete pkg.devDependencies;
writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");

const cfgPath = join(dest, "src", "videoConfig.ts");
let cfg = readFileSync(cfgPath, "utf8").replace(`id: "project-xxx"`, `id: "${id}"`);
if (title) cfg = cfg.replace(/title: "[^"]*"/, `title: ${JSON.stringify(title)}`);
writeFileSync(cfgPath, cfg);

const presetReadme = join(TEMPLATES, preset, "README.md");
console.log(`Created projects/${id} from templates/base + ${preset}.

Next (NO bun install here — node_modules is shared from the main folder):
  bun templates/use-assets.ts ${id} <library-path>[=<dest>] ...   # link files from asset/, no copies
  cd projects/${id}
  bun run dev            # Remotion Studio
  bun run check          # typecheck + gate:2 + gate:3
${existsSync(presetReadme) ? `\nPreset workflow: templates/${preset}/README.md` : ""}`);
