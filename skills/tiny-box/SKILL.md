---
name: tiny-box
description: "Procedural 2D, 2.5D, and 3D creative workbench for authoring, verifying, and shipping interactive rigged characters, desktop pets, SaaS mascots, 2.5D parallax game NPCs, rotatable 3D miniature street dioramas, isometric cutaway interior rooms, architectural vignettes, and interactive props with zero external models or network dependencies. Use whenever the user asks to build a pure-code 2D character or animated companion, a 2.5D isometric or parallax game sprite/NPC, a Three.js miniature shopfront, rainy street corner, cozy cutaway interior room, traditional courtyard, diorama showcase, or interactive HTML, React, MP4, WebM, transparent GIF, or SpriteSheet deliverables."
compatibility: "Offline-ready. Requires standard Python 3 for scripts/forge.py (optional Deno for deep runtime simulation via scripts/verify.mjs). Zero npm or network dependencies."
metadata:
  version: "1.0.0"
---

# Tiny Box: 2D/2.5D Rigs & 3D Exterior/Interior Miniature Dioramas

Author interactive 2D/2.5D rigged characters (`rig2d`) and museum-grade 3D exterior streets, cutaway interior rooms, and architectural worlds (`stage3d`) by writing one self-contained entity module and building it into the unified Tiny Box Workbench via `scripts/forge.py`.

## Lean Context Routing (Read Contracts & Matching Exemplar, Never Runtime Kernels)

Keep context lean and deterministic. Never read `assets/kernels/rig2d.js`, `assets/kernels/stage3d.js`, `assets/workbench.html`, or `assets/vendor/three.min.js`; `scripts/forge.py` bundles and binds every export automatically.

Load only the contract and recipe matching the user's request:

- 2D pets, mascots, and 2.5D parallax game NPCs:
  1. Read `assets/kernels/rig2d.d.ts`
  2. Read `references/2d-character-recipes.md`
  3. Reference exemplars by pattern:
     - Multi-zone soft-body companion with 4 render pipelines: `assets/examples/ink-cat.js`
- 3D exterior streets, cutaway interior rooms, traditional architecture, and interactive props:
  1. Read `assets/kernels/stage3d.d.ts`
  2. Read `references/3d-diorama-recipes.md`
  3. Reference exemplars by pattern:
     - Wet-asphalt planar neon reflections + walk-in lit shopfront interior + street micro-props: `assets/examples/tsukimi-rainy-konbini-3d.js`
     - L-shaped cutaway interior room with recessed windows, venetian blinds, spinning turntable, espresso bar & full bookshelves: `assets/examples/midnight-vinyl-cafe-3d.js`
     - Closed-gable swept tile roofs + sculpted mossy ravine terrain + mirror hot-spring water & animated bamboo mechanism: `assets/examples/hotaru-valley-onsen-3d.js`
- React/Next.js embedding, scroll-driven turntables, or skill maintenance:
  - Read `references/embedding-and-maintenance.md`

## Standard 4-Step Workflow

Run `python3 scripts/forge.py` from the skill directory:

1. Scaffold a clean unified starter module:
   - `python3 scripts/forge.py scaffold 2d <slug> -o <slug>.js`
   - `python3 scripts/forge.py scaffold 3d <slug> -o <slug>.js`
2. Author bespoke geometry, lighting, interiors, and life-like micro-props inside `<slug>.js`:
   - Zero `//` comment lines anywhere in authored `.js/.ts/.tsx/.mjs`.
   - Never fake interiors with flat glowing decals when transparent windows or cutaway walls are visible; populate real interior floors, lit ceiling strips, counters, furniture, and `addDisplayRack` shelving.
   - Always use closed-gable `addSweptRoof` (solid tympanum walls + timber truss + rafters) so roofs meet walls seamlessly with zero hollow gaps.
   - Use `createPlanarReflector` for wet rain-slicked streets, puddles, ponds, or polished stone floors so neon signs and warm interiors reflect accurately in real time.
3. Verify schema contracts, hygiene, and GPU budgets:
   - `python3 scripts/forge.py verify <slug>.js`
   - When Node.js or Deno is available: `node scripts/verify.mjs --entity <slug>.js`
4. Build into the Tiny Box Workbench (mandatory primary deliverable):
   - `python3 scripts/forge.py build <slug>.js -o <slug>-tinybox.html`

## Delivery Policy

Always ship `<slug>-tinybox.html` built by `scripts/forge.py build` as the primary user-facing deliverable. The Tiny Box Workbench adapts automatically to single-entity or multi-entity showcases and provides curated render pipelines, 4 camera lens presets (including `14° 2.5D Isometric`), live DNA parameters, orbit/cadence stepping, and 1-click full-bleed `16:10` 60FPS MP4/WebM, per-frame adaptive 256-color GIF (`DARK/LIGHT/TRANSPARENT` for 2D, `CURRENT/360° ORBIT` for 3D), SpriteSheet, DNA JSON, and 1-file Standalone HTML export. Never replace the Tiny Box Workbench with a bare HTML stub. Use `--standalone` only as an extra secondary output when explicitly asked for a borderless embed.

## Craft & Performance Guardrails

- 2D and 2.5D craft: `CharacterActor.render` already applies `ctx.setTransform(scale, 0, 0, scale, ...)`; draw directly in logical canvas coordinates (`[0..width, 0..height]`) without calling `ctx.scale(scale, scale)` again. Pair `solveTwoBoneIK`, `PhaseWaveChain`, `Spring`, and yaw-parallax foreshortening with theme-aware strokes (`actor.isDark`) and `actor.facing`-symmetric hit zones.
- 3D craft: PMREM IBL (`scene.environment`) is built in; pair warm `SpotLight` accents against cool skylight (`createStageLightingRig`), never use `THREE.PointLight`, keep `shadow.mapSize <= 1024`, `pixelRatio <= 1.5`, `preserveDrawingBuffer: false`, and never call per-frame `computeVertexNormals()`.
- Visual verification: whenever browser tools exist, open `<slug>-tinybox.html`, orbit to check roof-wall junctions, interior depth, reflections, and multiple mood states, and capture screenshots before final delivery.
