# Shared AI workspace instructions

Read root CLAUDE.md before working. Its shared dependency and asset rules apply to all agents. For a project copy of this file, locate the workspace root above projects/.

- Preserve existing compositions and preset interfaces; prefer additive changes.
- Install dependencies only at the workspace root with Bun. Never install inside a project or template.
- Production is local-only. Git is for code and context, not media portability. Do not duplicate the owner's asset library unnecessarily; maintain and evolve it as production needs change.
- Use templates/new-project.ts for scaffolding and templates/use-assets.ts for shared assets. Agents may add, improve, replace, reorganize and remove shared assets as needed. Check dependent projects and hard links first; use a new version for incompatible or project-specific changes, and update/relink affected references when replacing or moving assets. Follow the shared asset maintenance rules in docs/production-safeguards.md.
- Never commit media, renders, credentials, or local client data. Review git diff before committing.
- Keep content briefs, story.md, scene-plan.json, narration and timing data, asset-manifest.md and source code consistent.
- Run the project's bun run check before rendering; missing local assets are blockers, not passing tests.
- Use actual product specifications and UI captures. Mark unverified claims and simulated interiors.
- Preserve CLAUDE.md and existing agent conventions. Coordinate with other agents before editing the same files.
- Work on a review branch for infrastructure changes. Do not merge or overwrite active work without approval.
- Record tests run, failures, missing assets and remaining work in the handoff.

## Required safeguards

Follow docs/production-safeguards.md at the workspace root. Read content/registry.json before producing campaign content. Before paid voice generation, complete script/visual feasibility QA and obtain explicit authorization for one generation. Reuse existing master audio; visual-only edits must not trigger TTS. Never automatically retry paid calls or regenerate audio due to a downstream QA failure. Preserve approved artifacts and all unrelated features; scope each revision to the requested component, record the diff, and verify regressions. Existing projects are frozen unless explicitly selected. New Royal Reel scenes use editorial, comparison, cinematic or ui modes as appropriate; circle is legacy, not the default creative direction.
