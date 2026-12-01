// Remotion CLI config — project-001 (template: social-media v1.0.0)
import { Config } from "@remotion/cli/config";
import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";

// Canonical asset folder per agents.md §6 (instead of Remotion's default `public/`)
Config.setPublicDir("./assets");
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
Config.setCodec("h264");
Config.setCrf(18);
Config.setPixelFormat("yuv420p");
Config.setAudioCodec("aac");
Config.setAudioBitrate("192k");
Config.setConcurrency(8);

// Shared render browser + no per-project build cache (main-folder rule: nothing duplicated per project).
// Remotion otherwise downloads Chrome (~300 MB) and writes a webpack cache (~270 MB) into EVERY project.
{
  let dir = process.cwd();
  for (let i = 0; i < 6 && !existsSync(join(dir, "node_modules", "remotion")); i++) dir = dirname(dir);
  const shells = join(dir, "node_modules", ".remotion", "chrome-headless-shell");
  const version = existsSync(shells) ? readdirSync(shells).sort().pop() : undefined;
  const exe = version ? join(shells, version, "win64", "chrome-headless-shell-win64", "chrome-headless-shell.exe") : "";
  if (exe && existsSync(exe)) Config.setBrowserExecutable(exe);
}
Config.setCachingEnabled(false);
