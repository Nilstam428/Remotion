# Remotion video workspace

A shared Bun/Remotion workspace with reusable presets and individual video projects. Read [CLAUDE.md](CLAUDE.md) and [AGENTS.md](AGENTS.md) before making changes.

## Royal Feel Laminates — client and product context

Royal Feel Laminates is an Ahmedabad-based interior materials brand. Its website acts as a digital showroom for homeowners, architects and interior designers selecting decorative laminates for residential and commercial spaces. Its range also includes plywood for furniture/cabinetry and high-gloss acrylic for kitchen and wardrobe doors.

The laminate catalogue covers 12 finish families, including woodgrain, marble, solid colours, matte and metallic finishes. Collection pages present texture imagery, sheet specifications and application ideas. Buying guides and the room visualizer support material selection. Customers can enquire on WhatsApp using the exact design code, request current price and stock information, order/request physical samples or catalogues, check dealer coverage and visit the Ahmedabad Experience Centre. The website also presents custom print and finish options for professional projects.

Website: https://www.royalfeellaminate.com/
Reference: previously prepared Royal-Feel-Website-Overview.md (23 November 2026). Verify specific product claims, UI workflows and current availability before publishing.

Creative direction: premium, realistic and minimal; natural Hinglish; use authentic product textures and application screens. Audience: homeowners, interior designers, architects, dealers and furniture professionals. Avoid misleading prices, unsupported durability claims, fake statistics and generic advertisement openings.

Current tracked projects: royal-feel-001 through royal-feel-004. Current scope is Royal Feel only; additional brands, including Manestro, are deferred.

## Local setup

Install Bun, then run `bun install --frozen-lockfile` once at the root. Production is on the owner's existing local computer only. The complete local asset library is already under `asset/`; GitHub is a code/context sharing mechanism, not a portable render environment. Media, voiceovers and renders are deliberately excluded. Maintain and progressively improve the existing local library; avoid redundant downloads, copies or full rebuilds, and never upload media to Git.

## Create a video

```sh
bun templates/new-project.ts royal-reel example-video "Example video"
bun templates/use-assets.ts example-video brand/logo-rayelfeel.png=images/brand/logo.png
cd projects/example-video
bun run check
bun run dev
```

See the selected preset README for its specific story, narration, alignment and rendering workflow. The example asset path requires the corresponding local file. Use the existing hard-link workflow; avoid duplicating media. Shared assets can be added, improved, replaced or removed when needed. Check affected projects and hard-link behavior before making changes; see [shared asset maintenance](docs/production-safeguards.md#shared-asset-maintenance).

## Layout

- templates/: base and preset overlays, scaffolding and asset linking
- projects/: individual compositions
- content/: campaign briefs, hooks and scripts
- plan/: posting calendar
- [Content registry](content/registry.json): stable content and hook identifiers
- [Production safeguards](docs/production-safeguards.md): pre-voice approvals, quota preservation and scoped revisions
- asset/: local shared media (not tracked)
- out/: local project deliverables (not tracked)

## Roadmap

See [docs/workspace-roadmap.md](docs/workspace-roadmap.md).
