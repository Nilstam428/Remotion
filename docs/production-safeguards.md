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

## Shared asset maintenance

The local asset library is a progressive, reusable resource, not a read-only archive. Agents may independently add, improve, replace, rename, reorganize and delete shared assets when justified by the task.

- Reuse existing files and hard links when suitable; do not create redundant copies or rebuild the library.
- Before changing or removing a shared asset, identify references in scene plans, manifests, source code and existing hard-linked project paths. Inspect only relevant paths, not entire large media trees.
- Editing a hard-linked file in place changes the underlying bytes for all its links. Replacing the library path via rename or unlink/recreate leaves old project hard links pointing to the old bytes. Choose intentionally: compatible shared updates may propagate in place; replacement paths may require relinking selected projects. For incompatible changes, create a versioned asset and migrate only intended references.
- Remove obsolete or duplicate assets after checking dependent references; update manifests and affected links as needed. Removing one hard-link path does not delete the file data while other links remain.
- Preserve accepted project behavior unless the task calls for changing it. Validate affected projects, document material changes, and avoid broad destructive cleanup without an explicit scope.
- Keep shared assets and generated media local; do not commit them to Git.

## Scoped revisions

- Read current files and git status. Identify the exact requested change and preserve all other accepted behavior.
- Freeze approved narration, timing and scene IDs unless explicitly in scope. Shared assets may evolve under the maintenance rules above; preserve unrelated project behavior.
- Never overwrite local modifications, duplicate the workspace, replace a template wholesale or modify existing projects without selection.
- Prefer optional components and backward-compatible fields. Keep legacy mode available.
- Compare before/after diff; run targeted checks and local preview when possible.
- Report changed files, unchanged features, tests, blockers and any remaining approval.
- Use review branches for infrastructure; no automatic merge.
