# Embedding, React Integration & Skill Maintenance Guide

## 1. React / Next.js & Scroll Choreography

Use `assets/kernels/TinyBoxReact.tsx` for 2D components or mount `Diorama3DHost` from `assets/kernels/stage3d.js` in a `useEffect` hook:

```tsx
useEffect(() => {
  if (!ref.current) return;
  const host = new Diorama3DHost(THREE, ref.current, createRojiLanternAlley3DDefinition());
  const unbindScroll = host.bindScrollProgress(window, { startTheta: 0.55, endTheta: 3.8 });
  let raf = 0, last = 0;
  const loop = (now: number) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    if (!document.hidden) host.step(dt);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(raf);
    unbindScroll();
    host.dispose();
  };
}, []);
```

## 2. Architecture & Decoupled Module Boundaries

`tiny-box` is strictly decoupled into four layers so future evolution never breaks existing assets:

1. Kernels (`assets/kernels/`):
   - `rig2d.js` + `rig2d.d.ts`: Pure 2D kinematics, springs, pixel/cel compositors, and media encoders (GIF89a adaptive local palette, MP4/WebM `MediaRecorder`, ZIP packer). Zero DOM layout coupling.
   - `stage3d.js` + `stage3d.d.ts`: Pure Three.js miniature sculpting primitives, PMREM environment map, orbit/scroll camera controller, and deterministic GPU disposal (`WEBGL_lose_context`). Zero UI shell coupling.
2. Console Shell (`assets/workbench.html`):
   - Entity-agnostic Tiny Box UI. Consumes `window.RIG2D`, `window.STAGE3D`, and `window.ENTITY_DEFINITIONS`. Automatically adapts to 1 entity (title badge) or N entities (custom selector) and dynamically extracts export lists when generating standalone embeds.
3. Entity Modules (`assets/examples/*.js` or user modules):
   - Pure declarative ES modules exporting `create<Name>Definition(E?)`. Zero HTML/CSS coupling.
4. Deterministic Tooling (`scripts/forge.py` & `scripts/verify.mjs`):
   - `forge.py` dynamically parses `export` identifiers from `rig2d.js` and `stage3d.js`, so adding a new helper function to a kernel never requires updating hardcoded export lists in the bundler or workbench.

## 3. How to Extend & Maintain This Skill

- Adding a new 3D or 2D primitive:
  1. Export the function from `assets/kernels/stage3d.js` (and register it on `this.api` inside `Diorama3DHost` if it is a scene-building helper) or `assets/kernels/rig2d.js`.
  2. Add its matching `export declare function ...` signature to `stage3d.d.ts` or `rig2d.d.ts` (and `DioramaApi` interface).
  3. Run `python3 scripts/forge.py verify` and `node scripts/verify.mjs` — the parity gate automatically checks 1:1 JS/TS export equality, frontmatter validity, `agents/openai.yaml` fields, and comment-free hygiene.
- Packaging a new release:
  - Run `python3 scripts/forge.py package -o tiny-box.zip` to produce a clean distribution archive verified against both Claude and Codex skill specifications.
