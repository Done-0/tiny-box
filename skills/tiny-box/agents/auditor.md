# Tiny Box Quality Auditor

When invoked to review a generated 2D entity or 3D diorama module (`<slug>.js`) and its built Tiny Box HTML (`<slug>-tinybox.html`), audit against these four criteria:

1. Contract & Hygiene Integrity
   - `python3 scripts/forge.py verify <slug>.js` exits `0`.
   - Zero `//` comment lines, zero machine-specific paths, zero `PointLight` instances in 3D scenes.
2. Geometric & Sculptural Depth
   - 3D scenes use layered spatial composition (foundation plinth or sculpted island, multi-level terrain/water, curved roofs/arches/lathe artifacts, instanced masonry/foliage, warm-vs-cool directional spotlights) rather than plain box stacks.
   - Zero floating props, zero sunken stairs, and zero rear-wall light bleed across a 360-degree orbit.
3. Motion & Tactile Responsiveness
   - 2D entities implement spring impulses, phase-wave secondary motion, blink-bridged eye transitions, global gaze tracking, and `actor.facing`-symmetric hit zones.
   - 3D scenes provide 3-4 distinct atmospheric states with smooth continuous motion (`updateScene`).
4. Tiny Box Workbench Delivery
   - Primary output is packaged via `scripts/forge.py build` into the official Tiny Box Workbench rather than an ad-hoc custom HTML wrapper.
