# Production safeguards

## Existing local pipeline — do not replace

1. Idea and content ID.
2. Script, claims, pronunciation, estimated duration and scene plan.
3. Pre-voice QA: verify local asset availability, layouts, real product UI, visual feasibility, brand and script. Use silent preview if necessary.
4. Freeze narration and voice settings; require explicit user approval for one paid TTS attempt, or reuse an approved master.
5. Generate voice only if needed. Preserve master audio locally.
6. Align locally; animate, add captions and mix.
7. Non-generative post-voice QA: inspect audio integrity, timing, captions and render. Fix visuals/timing locally. Never trigger paid TTS automatically.
8. Preview, render, post copy.

## Voice quota protection

- Check for existing approved master before any paid call. Reuse it when script, model, voice ID and settings are unchanged.
- One designated voice agent; no parallel generations, auto retries, alternative takes or paid previews without explicit authorization.
- Reserve the approved attempt before calling the provider. On timeout or unclear result, inspect provider history; do not retry.
- Record narration identity, settings, approved attempt count, master path and result in a local handoff. Keep audio and keys local.
- Visual-only revisions never invalidate audio. If narration must change, report the exact reason and request approval before spending more credits.
- QA may identify an audio defect but must stop at a report, not regenerate.
- These are agent workflow rules, not a provider-level technical quota lock; do not claim enforcement for external tools.

## Scoped revisions

- Read current files and git status. Identify the exact requested change and preserve all other accepted behavior.
- Freeze approved narration, assets, timing and scene IDs unless explicitly in scope.
- Never overwrite local modifications, duplicate the workspace, replace a template wholesale or modify existing projects without selection.
- Prefer optional components and backward-compatible fields. Keep legacy mode available.
- Compare before/after diff; run targeted checks and local preview when possible.
- Report changed files, unchanged features, tests, blockers and any remaining approval.
- Use review branches for infrastructure; no automatic merge.
