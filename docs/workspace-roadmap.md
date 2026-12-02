# Workspace improvement roadmap

## Phase 1 — foundations
- Preserve shared Bun dependencies and existing preset contracts.
- Preserve the local-only hard-link architecture and progressively maintain the shared asset library; avoid unnecessary asset portability work. Add shared agent instructions, brand context and root documentation.
- Test on Windows with local media before merging.

## Phase 2 — validation
- Add asset-free scaffold and linker tests (temporary fixtures, traversal, collision, missing folders, repeated links).
- Validate actual media decoding, nonzero size, exact manifest paths and dynamic staticFile references.
- Make missing manifests explicit; distinguish code-only checks from asset-dependent render checks.
- Optional code-only checks; local production is the priority, not reproducing assets in CI.

## Phase 3 — content and brands
- Use the content registry and stable IDs linking hooks, posting dates, scripts and project IDs.
- Focus on Royal Feel; defer Manestro and other brands until explicitly requested. Preserve existing Royal Reel defaults.
- Separate approved visual references, product claims and local asset paths. Allow shared asset additions, improvements, replacements and cleanup with dependency-aware validation.
- Add scene-level layout options while retaining the legacy circle, custom scene registration and existing projects. Expand through targeted reusable components, not template rewrites.

## Phase 4 — orchestration
- Existing production pipeline is already operational. Improve its stage boundaries rather than replacing it.
- Gate paid voice generation with pre-voice QA and approval; reuse the approved master audio. Downstream QA must never automatically invoke TTS.
- Define agent ownership for script, art direction, asset sourcing, audio, motion and QA.
- Track stage outputs and blockers; do not report renders as successful without checking files.
- Add performance benchmarks and reviewable handoff notes.

## Acceptance
No duplicated dependency trees, no media committed, no existing project overwritten, checks pass on a local fixture and an actual representative project. Review the branch before merging.
