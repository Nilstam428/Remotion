# Shared AI workspace instructions

Read root CLAUDE.md before working. Its shared dependency and asset rules apply to all agents. For a project copy of this file, locate the workspace root above projects/.

- Preserve existing compositions and preset interfaces; prefer additive changes.
- Install dependencies only at the workspace root with Bun. Never install inside a project or template.
- Use templates/new-project.ts for scaffolding and templates/use-assets.ts for shared assets. Never modify hard-linked assets in place; create a new per-video asset instead.
- Never commit media, renders, credentials, or local client data. Review git diff before committing.
- Keep content briefs, story.md, scene-plan.json, narration and timing data, asset-manifest.md and source code consistent.
- Run the project's bun run check before rendering; missing local assets are blockers, not passing tests.
- Use actual product specifications and UI captures. Mark unverified claims and simulated interiors.
- Preserve CLAUDE.md and existing agent conventions. Coordinate with other agents before editing the same files.
- Work on a review branch for infrastructure changes. Do not merge or overwrite active work without approval.
- Record tests run, failures, missing assets and remaining work in the handoff.
