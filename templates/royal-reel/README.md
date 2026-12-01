# royal-reel preset

A 9:16 brand reel originally built from the hand-drawn schema in `sample/`. The following is the legacy circle layout, retained for compatibility:

```
┌──────────────────────┐   INTRO            MAIN (repeat per story beat)         OUTRO
│ Hook text      LOGO  │   logo             hook text (top-left, *accent* gold)  logo + tagline
│                      │   + question       logo (top-right)                     contact rows
│      ( content )     │                    round content window                 pulsing CTA
│  ▬▬▬ ▬▬▬ ▬▬▬ ▬▬▬     │                    chapter progress bar
│  [ caption box ]     │                    word-by-word caption box
│      presenter       │                    illustrated presenter (optional)
└──────────────────────┘
```

New scaffold scenes explicitly use editorial mode. Missing visual_mode continues to mean circle for older scene plans.

Look: warm cream → brown gradient, antique gold accents, Playfair Display (serif) + Poppins.

## Make a new video

```powershell
bun templates/new-project.ts royal-reel royal-feel-002 "Royal Feel — Kitchen special"
bun templates/use-assets.ts royal-feel-002 brand/logo-rayelfeel.png=images/brand/logo.png rooms
cd projects/royal-feel-002
```

No `bun install` in the project: dependencies are installed once in the main folder and resolved from
there. Images/SFX come from the main `asset/` library via `use-assets.ts` (hard links, no duplicate copies).

1. **Story** — write `story.md` (hook → problem → solution → proof → result → CTA).
2. **Scene plan** — edit `scene-plan.json`. One scene per story beat; each has a `narration` line and a `reel` block:
   - `layout`: `intro` | `main` | `outro`
   - `visual_mode` (main only): `editorial` (large rectangular panel), `comparison` (exactly two carousel images shown side by side), `cinematic` (full-bleed still with readable overlay), `ui` (uncropped single image), or `circle` (legacy). Choose scene-by-scene; do not rewrite existing projects.
   - `chapter`: one of `brand.chapters` (drives the progress bar)
   - `hook`: headline, wrap accent words in `*asterisks*`
   - `content`: `image` (slow Ken Burns; `fit: "contain"` for phone mockups / icons) · `carousel` (items cycle, each item can set `fit`) · `badges` (2×2 pop-in, `tone: "warning"` adds ✕ stamps) · `logo`
     No video in the round window: stills only (gate 2 rejects `video`).
     Items take `at_word` (narration word index) so they land on the spoken word.
   - `presenter`: `{ "src": "images/presenter/…png", "side": "center" }` or `null`
   - `highlight_words`: narration word indices shown in gold in the caption box
   - Every file used must also be listed in the scene's `assets`.
3. **Brand** — `src/brand.ts` (logo, tagline, chapter names, outro details, CTA).
4. **Pre-voice QA** — check script, claims, pronunciation, duration estimate, visual feasibility and shot/layout choices. Follow root docs/production-safeguards.md. Reuse an existing approved master if narration/settings are unchanged; otherwise obtain explicit permission for one paid generation.
5. **Voiceover** — record or generate ONE approved take of the whole script with a clear pause between scene
   lines; save it as `assets/audio/vo/master.mp3`, then:
   ```powershell
   bun run align
   ```
   This cuts per-scene clips, measures word timings and re-times `scene-plan.json` automatically.
   By default (`--mode continuous`) scenes are cut inside the natural pauses, so the voice flows exactly
   like the original take with no added gaps. `lead_frames` (first scene) and `tail_frames` (last scene)
   add silence at the ends; `hold_frames` adds a deliberate pause after any scene. `--mode padded` gives
   every scene its own lead and tail instead.
   Uses whisper.cpp when `whisper-cli` is found (`$env:WHISPER_CLI`, `$env:WHISPER_MODEL`), otherwise
   silence-based timing.
6. **Check & preview** — `bun run check` (typecheck + gate 2 + gate 3), `bun run dev`.
7. **Render** — `bun run render` → `out/final_video.mp4`.
8. **Post copy** — write `out/post.md` next to the video: YouTube Shorts title, Hinglish description
   (story beats + claims exactly as spoken, emoji bullets, address / phone / WhatsApp / email) and ~20 hashtags
   (brand tags + topic tags + #Ahmedabad / #IndianHomes reach tags). See any `projects/royal-feel-00x/out/post.md`.

## Custom scenes

Need something the data blocks can't express? Write `src/scenes/MyScene.tsx`, register it in
`src/scenes/index.ts` under its `scene_id`; it replaces the generic `ReelScene` for that scene only.
Reusable parts live in `src/components/Royal.tsx`.

## Revision discipline

For visual-only revisions, retain narration, master audio, alignment, scene IDs and unaffected components. Do not invoke paid TTS from post-voice validation. Existing projects are unchanged by template edits. Use a local preview before adopting any new visual mode.
