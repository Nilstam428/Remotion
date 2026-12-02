# Video workspace (main folder) — rules for AI

## Shared setup — never duplicate
- **node_modules exists ONCE, in this main folder.** Projects under `projects/` resolve packages from here
  (Node/Bun/TypeScript/Remotion walk up parent folders).
  - NEVER run `bun install` / `npm install` inside `projects/*` or `templates/*`.
  - Need a new package? Add it to the main `package.json` and run `bun install` here, once.
  - Project `package.json` files carry scripts only, no dependencies.
  - Render caches are shared too: every `remotion.config.ts` points at the ONE Chrome in
    `node_modules/.remotion/` (main folder) and disables the per-project webpack cache. A `node_modules`
    folder appearing inside a project after a render means that config block is missing; copy it from
    `templates/base/remotion.config.ts`.
- **Asset library = `asset/`** (brand, rooms, ui, sound-effects, videos, sprites-hd, ...).
  - NEVER copy library files into a project by hand (no cp/Copy-Item, no redundant re-downloading).
  - Link exactly the files a scene needs:
    `bun templates/use-assets.ts <project-id> <library-path>[=<dest-path>] ...`
    Hard links: zero extra disk; default destination `assets/lib/<library-path>`.
  - Only per-video files (voiceover, generated images) are created inside the project's `assets/`.
- Don't list or read big trees (`node_modules`, `asset/sound-effects`, `asset/videos`) in full —
  `ls` one level or search by name.

## New video
```
bun templates/new-project.ts <preset> <project-id> "Title"     # presets: base, royal-reel, social-media, explainer, documentary, promotional
bun templates/use-assets.ts <project-id> brand/logo-rayelfeel.png=images/brand/logo.png rooms/kitchen.png
cd projects/<project-id>; bun run check; bun run dev
```
Preset workflow details: `templates/<preset>/README.md`.

Every rendered video gets `out/post.md` beside `out/final_video.mp4`: title, description (Hinglish, same claims as the
voiceover, contact details) and hashtags. It is part of "done", not an extra.

## Production safeguards — required

Read `AGENTS.md` and `docs/production-safeguards.md` at the workspace root. Production runs on the owner's existing local machine; GitHub shares code/context only. Never unnecessarily duplicate the shared asset library. It is a progressive library: agents may add, improve, replace, reorganize and delete assets. Check hard-link relationships and project dependencies before modifying, replacing or removing shared files; use versioned assets for incompatible changes and relink or update references where intended. Follow the shared asset maintenance rules in `docs/production-safeguards.md`.

Use `content/registry.json` for stable content IDs across hooks, posting plans and scripts. Before generating any paid voiceover, finish script, claim, pronunciation and visual-feasibility QA. Obtain explicit approval for one voice generation. Reuse the existing master audio for visual/layout edits. Never automatically regenerate voiceover or retry paid calls after a downstream QA failure; report the blocker and request approval only for an actual narration/voice change. Preserve accepted features and existing projects. Make narrowly scoped patches; avoid rewriting full templates for a visual change. Royal Reel visual modes are scene-level; use editorial by default for new scenes, comparison/cinematic/ui as appropriate, and preserve legacy circle support.
