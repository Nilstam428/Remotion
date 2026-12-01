# Remotion video workspace

A shared Bun/Remotion workspace with reusable presets and individual video projects. Read [CLAUDE.md](CLAUDE.md) and [AGENTS.md](AGENTS.md) before making changes.

## Local setup

Install Bun, then run `bun install --frozen-lockfile` once at the root. Restore the local asset library under `asset/` separately; media, project assets and renders are intentionally excluded from Git. A code-only clone is not a complete render environment.

## Create a video

```sh
bun templates/new-project.ts royal-reel example-video "Example video"
bun templates/use-assets.ts example-video brand/logo-rayelfeel.png=images/brand/logo.png
cd projects/example-video
bun run check
bun run dev
```

See the selected preset README for its specific story, narration, alignment and rendering workflow. The example asset path requires the corresponding local file. Asset linking preserves existing different files by default; use --replace only for deliberate replacements. Never edit hard-linked files in place.

## Layout

- templates/: base and preset overlays, scaffolding and asset linking
- projects/: individual compositions
- content/: campaign briefs, hooks and scripts
- asset/: local shared media (not tracked)
- out/: local project deliverables (not tracked)

## Roadmap

See [docs/workspace-roadmap.md](docs/workspace-roadmap.md).
