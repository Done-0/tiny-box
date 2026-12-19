# 2D Character, Pet & 2.5D Parallax NPC Recipes

Read `assets/kernels/rig2d.d.ts` for exact signatures. Every 2D or 2.5D entity uses `dimension: '2d'`, `archetype`, `canvas: [320, 300]`, `states`, `params`, `setup`, `update`, `render`, and `interact`.

## 1. Coordinate System Rule

`CharacterActor.render(ctx, opts)` sets `ctx.setTransform(scale, 0, 0, scale, x * scale, y * scale)` before calling your `render()` callback. Always draw directly in logical coordinates (`0..width`, `0..height`) and never call `ctx.scale(scale, scale)` inside `render()`.

## 2. Achieving True 2.5D Depth on Canvas 2D

Create crisp 2.5D volume without WebGL by combining four techniques:

- Elliptical 2.5D Ground Disc: place a perspective-foreshortened circular stone or rune pedestal beneath the feet with rotating depth markers.
- Yaw & Pitch Parallax (`yaw`, `pitch` springs): offset facial features, ears (scaling depth width asymmetrically), collar ornaments, and torso highlights horizontally by `yaw * depthMul` as the pointer moves or the character turns.
- Layered Z-Sorted Secondary Motion: drive back tail, cloak/scarf ribbons, and front tail with separate `E.PhaseWaveChain` instances drawn behind and in front of the torso.
- Two-Bone IK Grounded Gait (`E.solveTwoBoneIK`): compute foot targets along an elliptical walk/sprint cycle anchored to `groundY`, then solve hip-knee-ankle geometry so feet plant cleanly on the 2.5D ground disc without sliding.
- Pendulum Held Props: attach lanterns, charms, or weapons to hand sockets driven by a low-damping `Spring` so acceleration produces natural follow-through swing.

## 3. Multi-Zone Soft-Body Companion (`ink-cat.js`)

For desktop companions and expressive pets, combine silhouette union outlining, 8FPS boiling ink lines, blink-bridged mood transitions, `actor.facing`-mirrored hit zones (`head`, `ear`, `paw`, `back`, `tail`), and theme-adaptive contrast (`actor.isDark`).

## 4. Supporting All 4 Render Pipelines & Transparent Exports

Honor `style` (`cel-comic`, `painterly-soft`, `noir-ink`, `hi-bit-pixel`) and `actor.isDark` inside `render()`. Never paint an opaque full-canvas backdrop inside `render()`; leave empty pixels transparent so `DARK BG`, `LIGHT BG`, `TRANSPARENT` GIF exports, SpriteSheets, and Studio Videos composite cleanly.
