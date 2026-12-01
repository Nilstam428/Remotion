# Workspace improvement roadmap

## Phase 1 — foundations
- Preserve shared Bun dependencies and existing preset contracts.
- Harden scaffold and asset linking, add shared agent instructions and root documentation.
- Test on Windows with local media before merging.

## Phase 2 — validation
- Add asset-free scaffold and linker tests (temporary fixtures, traversal, collision, missing folders, repeated links).
- Validate actual media decoding, nonzero size, exact manifest paths and dynamic staticFile references.
- Make missing manifests explicit; distinguish code-only checks from asset-dependent render checks.
- Add CI for code-only checks without client media.

## Phase 3 — content and brands
- Use stable campaign/content IDs linking hooks, posting dates, scripts and project IDs.
- Introduce brand configs incrementally; preserve existing Royal Reel defaults.
- Separate approved visual references, product claims and local asset paths.
- Add reusable material comparisons, moodboards, UI mockups and transformations where needed; keep existing custom scene registration.

## Phase 4 — orchestration
- Validate one idea-to-render slice before expanding.
- Define agent ownership for script, art direction, asset sourcing, audio, motion and QA.
- Track stage outputs and blockers; do not report renders as successful without checking files.
- Add performance benchmarks and reviewable handoff notes.

## Acceptance
No duplicated dependency trees, no media committed, no existing project overwritten, checks pass on a local fixture and an actual representative project. Review the branch before merging.
