# 3D Exterior, Cutaway Interior & Architectural Diorama Recipes

Read `assets/kernels/stage3d.d.ts` for exact signatures. Every 3D scene uses the unified schema (`dimension: '3d'`, `archetype`, `camera`, `states`, `params`, `setup`, `update`).

## 1. Real-Time Wet Asphalt & Mirror Water Reflections (`createPlanarReflector`)

Flat standard materials cannot reflect neon signs, illuminated storefronts, or paper lanterns. Use `api.createPlanarReflector(THREE, parent, opts)` to automatically attach a 512x512 mirrored-camera reflection pass managed by `Diorama3DHost`:

- Rainy street puddles (`puddleContrast: 0.65`, `reflectivity: 0.85`, `rippleAmp: 0.0055`): supply a high-resolution `makeCanvasTexture` asphalt map with crosswalk stripes, road markings, and cast-iron manholes. Puddle basins reflect neon signs sharply while damp asphalt shows soft diffused bloom.
- Mirror ponds and hot springs (`puddleContrast: 0.0`, `reflectivity: 0.78..0.85`, `rippleAmp: 0.006`): reflects illuminated shoji windows, lanterns, and autumn trees across the full water plane.
- Reference: `assets/examples/tsukimi-rainy-konbini-3d.js` and `assets/examples/hotaru-valley-onsen-3d.js`.

## 2. True Cutaway Interior Rooms (`createCutawayRoomShell` + `addDisplayRack`)

Never represent interiors as hollow boxes with yellow window decals:

- For standalone interior scenes (cafes, libraries, studios, bedrooms, workshops), call `api.createCutawayRoomShell(THREE, root, opts)`. It constructs a beveled display plinth, planked timber flooring, thick L-shaped cutaway walls with baseboards, wainscoting, crown trim, and true extruded window openings complete with frames, sills, illuminated vistas, and slatted blinds.
- Populate interior walls and shop floors with `api.addDisplayRack` (`variant: 'store-gondola' | 'bookshelf' | 'bar-back'`), which instances dozens of colorful bottles, packages, books, or vinyl records with integrated shelf LED strips in just 2 draw calls.
- For exterior shopfronts, leave the facade open behind translucent glass mullions (`opacity: 0.22`) and build real interior floor tiles, lit ceiling panels, counters, and full display racks visible from outside.
- Reference: `assets/examples/midnight-vinyl-cafe-3d.js` and `assets/examples/tsukimi-rainy-konbini-3d.js`.

## 3. Watertight Swept Roofs & Closed Gables (`addSweptRoof`)

Always pass `wallWidth` and `wallDepth` matching the supporting wall footprint when calling `api.addSweptRoof`. With default `closedGable: true`, the engine extrudes solid tympanum gable walls from slightly below the eave line right up to the curved roof underside and adds king-post timber trusses, bargeboards, and golden ridge finials. Inspect from low horizontal orbit angles to verify zero gaps between wall tops and roof slopes.

## 4. Storytelling Micro-Props & Living Motion

Great dioramas feel inhabited. Pair architectural shells with recognizable miniature props and gentle continuous motion:

- Street life: sheltering animals in cardboard boxes, spoked bicycles, illuminated vending machines, umbrella stands, floral planters, traffic signals cycling green/amber/red, spinning rooftop HVAC fans, utility poles with catenary `addHangingWire` cables.
- Interior life: rotating vinyl LP discs, oscillating brass clock pendulums, subtle woofer pulses, rising steam puffs above coffee cups or hot springs, floating dust motes or fireflies.
- 2.5D Isometric Presentation: switch the Tiny Box Workbench lens to `14° 2.5D Isometric` (or set `camera.fov: 16..20`) for crisp axonometric diorama framing.
