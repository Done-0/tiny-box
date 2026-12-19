<div align="center">

# Tiny Box

**Procedural 2D/2.5D character rigs & 3D miniature dioramas for AI coding agents.**

Zero external build tools. Interactive offline workbench with 1-click GIF & 60FPS video export.

<p>
  <a href="https://skills.sh/Done-0/tiny-box"><img alt="skills.sh" src="https://img.shields.io/static/v1?label=skills.sh&message=tiny-box&labelColor=24292f&color=475569&style=flat-square"></a>
  <img alt="Agents: Claude Code and Codex" src="https://img.shields.io/static/v1?label=Agents&message=Claude%20Code%20%C2%B7%20Codex&labelColor=24292f&color=475569&style=flat-square">
  <img alt="Zero Dependencies" src="https://img.shields.io/static/v1?label=Deps&message=Zero&labelColor=24292f&color=475569&style=flat-square">
  <a href="./LICENSE"><img alt="License: MIT + Commercial" src="https://img.shields.io/static/v1?label=License&message=MIT%20%2B%20Commercial&labelColor=24292f&color=475569&style=flat-square"></a>
</p>

<br>

<img src="./media/hero-konbini.gif" alt="Tsukimi Rainy Konbini 3D — Noir Night Ink Render Pipeline" width="840">

<sub><b>Tsukimi Rainy Konbini 3D</b> — <code>Noir Night Ink</code> pipeline · <code>Midnight Rain</code> lighting · planar puddle reflections & procedural rain</sub>

</div>

---

## Showcase

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./media/showcase-onsen.gif" alt="Hotaru Valley Onsen 3D — Noir Night Ink" width="100%">
      <br>
      <sub><b>Hotaru Valley Onsen 3D</b> · <code>Noir Night Ink</code> · Firefly Autumn Night</sub>
    </td>
    <td align="center" width="50%">
      <img src="./media/showcase-cafe.gif" alt="Midnight Vinyl Cafe 3D — Noir Night Ink" width="100%">
      <br>
      <sub><b>Midnight Vinyl Cafe &amp; Loft 3D</b> · <code>Noir Night Ink</code> · Late Night Jazz</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="./media/showcase-ink-cat.gif" alt="Ink Cat Companion 2D Rig — Graphic Cel Ink" width="100%">
      <br>
      <sub><b>Ink Cat Companion 2D/2.5D</b> · <code>Graphic Cel Ink</code> · Multi-State Rig</sub>
    </td>
    <td align="center" width="50%">
      <img src="./media/showcase-workbench.png" alt="Tiny Box Interactive Offline Workbench — Sakura Night" width="100%">
      <br>
      <sub><b>Offline Studio Workbench</b> · <code>Sakura Night</code> · Live Controls &amp; 1-Click Export</sub>
    </td>
  </tr>
</table>

## Install

Install only the skill package (`skills/tiny-box`) via [skills.sh](https://skills.sh) — repository docs and `media/` previews are excluded:

```bash
# Project install
npx skills add https://github.com/Done-0/tiny-box --skill tiny-box

# Global install (all projects)
npx skills add https://github.com/Done-0/tiny-box --skill tiny-box -g

# Target a specific agent
npx skills add https://github.com/Done-0/tiny-box --skill tiny-box -a claude-code
```

Or run once without installing:

```bash
npx skills use Done-0/tiny-box@tiny-box --agent claude-code
```

## What's Inside

| Module | Scope | Highlights |
| --- | --- | --- |
| `rig2d.js` | 2D / 2.5D | Springs, two-bone IK, `PhaseWaveChain`, 8FPS boil outlines, 4 pipelines, alpha GIF89a encoder |
| `stage3d.js` | 3D Diorama | Bundled Three.js r160, PMREM IBL, planar puddle/water reflections, 3 render pipelines (`Craft PBR`, `Anime Cel`, `Noir Night Ink`) |
| `workbench.html` | Studio UI | Flex split-pane inspector, live DNA sliders, 1-click Standalone HTML, GIF, 60FPS MP4/WebM & SpriteSheet |
| `examples/` | 4 Flagships | Rainy Konbini 3D, Midnight Vinyl Cafe 3D, Hotaru Valley Onsen 3D, Ink Cat Companion 2D |

## Local CLI

Requires Python 3 (stdlib only) and optionally Node.js 18+ or Deno:

```bash
cd skills/tiny-box

# Verify manifests, TS/JS parity, and bundled exemplars
python3 scripts/forge.py verify
node scripts/verify.mjs

# Build the interactive showcase (single offline HTML)
python3 scripts/forge.py build -o tiny-box-showcase.html

# Scaffold a new 2D character or 3D miniature scene
python3 scripts/forge.py scaffold my-scene --kind 3d
python3 scripts/forge.py build my-scene.js -o my-scene-tinybox.html
```

## Layout

```text
tiny-box/
├── README.md                 # Repository overview (excluded from skill installs)
├── LICENSE                   # MIT with commercial authorization clause
├── media/                    # Showcase GIFs & workbench preview (excluded from skill installs)
└── skills/
    └── tiny-box/             # Self-contained Agent Skill installed by `npx skills add`
        ├── SKILL.md
        ├── agents/           # Codex interface (openai.yaml) & visual auditor
        ├── assets/           # Kernels, Three.js r160, Workbench UI & 4 flagships
        ├── references/       # 2D, 3D & React embedding guides
        ├── scripts/          # forge.py & cross-runtime verify.mjs
        └── evals/            # Trigger & regression evals
```

## License

Free for personal, educational, academic, and non-commercial open-source use.
Commercial integration, paid SaaS hosting, or redistribution requires prior written authorization from **Done-0** — open an inquiry in [Issues](https://github.com/Done-0/tiny-box/issues). See [`LICENSE`](./LICENSE) for full terms.
