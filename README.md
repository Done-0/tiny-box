<div align="center">

# Tiny Box

**Procedural 2D/2.5D character rigs & 3D miniature dioramas for AI coding agents.**

Zero external build tools. Interactive offline workbench with 1-click GIF & 60FPS video export.

<p>
  <a href="https://skills.sh/Done-0/tiny-box"><img alt="skills.sh" src="https://skills.sh/b/Done-0/tiny-box?style=for-the-badge" height="26"></a>
  <img alt="Claude Code & Codex" src="https://img.shields.io/badge/AGENTS-CLAUDE%20CODE%20%7C%20CODEX-0a0a0a?style=for-the-badge&labelColor=000000" height="26">
  <img alt="Zero Dependencies" src="https://img.shields.io/badge/DEPS-ZERO-0a0a0a?style=for-the-badge&labelColor=000000" height="26">
  <a href="./LICENSE"><img alt="License" src="https://img.shields.io/badge/LICENSE-MIT%20%2B%20COMMERCIAL-0a0a0a?style=for-the-badge&labelColor=000000" height="26"></a>
</p>

</div>

---

## Install

Install only the skill package (`skills/tiny-box`) via [skills.sh](https://skills.sh):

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
| `stage3d.js` | 3D Diorama | Bundled Three.js r160, PMREM IBL, planar puddle/water reflections, closed-gable roofs, cutaway rooms |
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
├── README.md                 # Repository overview (not bundled into skill installs)
├── LICENSE                   # MIT with commercial authorization clause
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
