#!/usr/bin/env python3
import argparse
import json
import re
import sys
import zipfile
from pathlib import Path

SKILL_ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = SKILL_ROOT / 'assets'
KERNELS_DIR = ASSETS_DIR / 'kernels'
EXAMPLES_DIR = ASSETS_DIR / 'examples'

FORBIDDEN_WORDS = ['duality', 'dead cells', 'hades', 'tartarus', 'stygian', 'stardew', 'entity-studio', 'entity studio']
FORBIDDEN_PATHS = ['C:\\', '/Users/', '/home/']
ALLOWED_FRONTMATTER_KEYS = {'name', 'description', 'license', 'allowed-tools', 'metadata', 'compatibility'}


def extract_exports(src: str) -> list[str]:
    return sorted(set(re.findall(r'^export\s+(?:async\s+)?(?:function|class|const|let)\s+([A-Za-z0-9_]+)', src, re.M)))


def strip_module_syntax(code: str) -> str:
    lines = []
    for line in code.splitlines():
        if line.startswith('export default ') or line.startswith('import '):
            continue
        lines.append(line[7:] if line.startswith('export ') else line)
    return '\n'.join(lines)


def safe_inline(code: str) -> str:
    return code.replace('</script>', '<\\/script>').replace('</SCRIPT>', '<\\/SCRIPT>')


def detect_factory(code: str, file_path: str) -> dict:
    m = re.search(r'export\s+function\s+(create[A-Za-z0-9_]+Definition)\s*\(([^)]*)\)', code)
    if not m:
        raise ValueError(f'Missing exported create<Name>Definition(E?) factory in {file_path}')
    id_m = re.search(r"""id\s*:\s*['"]([a-z0-9-]+)['"]""", code)
    is_3d = bool(re.search(r"(?:dimension\s*:\s*['\"]3d['\"]|renderer\s*:\s*['\"]three-3d['\"])", code))
    return {
        'fn_name': m.group(1),
        'id': id_m.group(1) if id_m else 'custom-entity',
        'needs_engine': len(m.group(2).strip()) > 0,
        'is_3d': is_3d,
    }


def pascal_case(slug: str) -> str:
    parts = [p for p in re.split(r'[^a-zA-Z0-9]+', slug) if p]
    out = ''.join(p[0].upper() + p[1:] for p in parts) or 'CustomEntity'
    return re.sub(r'3d$', '3D', out, flags=re.I)


def validate_skill_manifest() -> dict:
    skill_md_path = SKILL_ROOT / 'SKILL.md'
    if not skill_md_path.exists():
        raise FileNotFoundError('SKILL.md missing')
    content = skill_md_path.read_text(encoding='utf-8')
    m = re.match(r'^---\n(.*?)\n---', content, re.S)
    if not m:
        raise ValueError('SKILL.md missing valid YAML frontmatter')
    fm_text = m.group(1)
    top_keys = set(re.findall(r'^([a-zA-Z0-9_-]+)\s*:', fm_text, re.M))
    unexpected = top_keys - ALLOWED_FRONTMATTER_KEYS
    if unexpected:
        raise ValueError(f'Unexpected SKILL.md frontmatter keys: {sorted(unexpected)}')
    for req in ('name', 'description'):
        if req not in top_keys:
            raise ValueError(f'Missing required frontmatter field: {req}')

    name_m = re.search(r'^name:\s*["\']?([a-z0-9-]+)["\']?\s*$', fm_text, re.M)
    if not name_m:
        raise ValueError('SKILL.md name must be lowercase kebab-case')
    skill_name = name_m.group(1)
    if len(skill_name) > 64 or skill_name.startswith('-') or skill_name.endswith('-') or '--' in skill_name:
        raise ValueError(f'Invalid skill name: {skill_name}')

    desc_m = re.search(r'^description:\s*"([^"]+)"', fm_text, re.M)
    if not desc_m:
        raise ValueError('SKILL.md description must be a quoted single-line string')
    desc = desc_m.group(1)
    if '<' in desc or '>' in desc or len(desc) > 1024:
        raise ValueError('SKILL.md description violates Claude spec (angle brackets or >1024 chars)')
    if '**' in content:
        raise ValueError('SKILL.md contains ** bold markers; keep markdown clean')

    openai_yaml = SKILL_ROOT / 'agents' / 'openai.yaml'
    if not openai_yaml.exists():
        raise FileNotFoundError('agents/openai.yaml missing (Codex spec)')
    oy = openai_yaml.read_text(encoding='utf-8')
    for field in ('display_name:', 'short_description:', 'default_prompt:'):
        if field not in oy:
            raise ValueError(f'agents/openai.yaml missing {field}')

    for f in sorted(SKILL_ROOT.rglob('*')):
        if f.is_file() and f.suffix in ('.js', '.ts', '.tsx', '.mjs') and f.name != 'three.min.js':
            txt = f.read_text(encoding='utf-8')
            for ln, line in enumerate(txt.splitlines(), 1):
                if re.match(r'^\s*//', line):
                    raise ValueError(f'Comment line // found in {f.relative_to(SKILL_ROOT)}:{ln}')

    for k_js, k_dts in [('rig2d.js', 'rig2d.d.ts'), ('stage3d.js', 'stage3d.d.ts')]:
        js_ex = extract_exports((KERNELS_DIR / k_js).read_text(encoding='utf-8'))
        dts_ex = sorted(set(re.findall(r'^export\s+declare\s+(?:function|class|const)\s+([A-Za-z0-9_]+)', (KERNELS_DIR / k_dts).read_text(encoding='utf-8'), re.M)))
        if js_ex != dts_ex:
            raise ValueError(f'Kernel TS/JS parity mismatch ({k_js} vs {k_dts}): {set(js_ex) ^ set(dts_ex)}')

    return {'skill': skill_name, 'claudeSpec': 'PASS', 'codexSpec': 'PASS', 'kernelParity': 'PASS'}


def verify_entity_file(file_path: Path) -> dict:
    if not file_path.exists():
        raise FileNotFoundError(f'Entity file not found: {file_path}')
    src = file_path.read_text(encoding='utf-8')
    for idx, line in enumerate(src.splitlines(), 1):
        if re.match(r'^\s*//', line):
            raise ValueError(f'Forbidden // comment line at {file_path}:{idx}')
    low = src.lower()
    for w in FORBIDDEN_WORDS:
        if w in low:
            raise ValueError(f'Forbidden reference string "{w}" in {file_path}')
    for p in FORBIDDEN_PATHS:
        if p in src:
            raise ValueError(f'Forbidden machine-specific path "{p}" in {file_path}')

    meta = detect_factory(src, str(file_path))
    if not (re.search(r'\btitle\s*:', src) or re.search(r'\bdisplayName\s*:', src)):
        raise ValueError(f'Missing "title" property in {file_path}')
    if not re.search(r'\bstates\s*:', src):
        raise ValueError(f'Missing "states" property in {file_path}')
    if not (re.search(r'\bparams\s*:', src) or re.search(r'\bdefaultDna\s*:', src)):
        raise ValueError(f'Missing "params" schema in {file_path}')

    if meta['is_3d']:
        has_unified = re.search(r'\bsetup\s*(?:\(|:)', src) and re.search(r'\bupdate\s*(?:\(|:)', src)
        has_legacy = re.search(r'\bbuildScene\s*(?:\(|:)', src) and re.search(r'\bupdateScene\s*(?:\(|:)', src)
        if not (has_unified or has_legacy):
            raise ValueError(f'3D module requires setup() & update() methods in {file_path}')
        if 'PointLight' in src:
            raise ValueError(f'PointLight forbidden in {file_path}; use SpotLight or createStageLightingRig')
        if 'preserveDrawingBuffer: true' in src:
            raise ValueError(f'preserveDrawingBuffer: true forbidden in {file_path}')
    else:
        has_unified = all(re.search(rf'\b{fn}\s*(?:\(|:)', src) for fn in ('setup', 'update', 'render'))
        has_legacy = all(re.search(rf'\b{fn}\s*(?:\(|:)', src) for fn in ('createRig', 'updatePose', 'renderCharacter'))
        if not (has_unified or has_legacy):
            raise ValueError(f'2D module requires setup(), update(), render() methods in {file_path}')

    return {
        'file': file_path.name,
        'id': meta['id'],
        'factory': meta['fn_name'],
        'renderer': 'three-3d' if meta['is_3d'] else 'canvas-2d',
        'lines': len(src.splitlines()),
        'status': 'PASS',
    }


def cmd_scaffold(args: argparse.Namespace) -> int:
    slug = re.sub(r'[^a-z0-9-]+', '-', args.slug.lower()).strip('-') or 'custom-entity'
    pascal = pascal_case(slug)
    title = slug.replace('-', ' ').upper()
    out_path = Path(args.out or f'{slug}.js')

    if args.kind == '3d':
        tpl = f"""export function create{pascal}Definition() {{
  return {{
    id: '{slug}',
    title: '{title}',
    dimension: '3d',
    archetype: 'architecture',
    camera: {{
      fov: 30,
      target: [0, 1.45, 0],
      yaw: 0.64,
      pitch: 1.02,
      distance: 20.5,
      exposure: 1.24,
      background: '#0d1629',
    }},
    states: {{
      night: {{ label: 'Night Glow' }},
      dusk: {{ label: 'Golden Dusk' }},
      mist: {{ label: 'Dawn Mist' }},
    }},
    params: {{
      warmGlow: {{ label: 'Lantern Warmth', type: 'range', default: 1.0, min: 0.2, max: 1.8, step: 0.05 }},
      atmosphere: {{ label: 'Atmosphere Particles', type: 'range', default: 0.85, min: 0.0, max: 1.5, step: 0.05 }},
      motionRate: {{ label: 'Motion Cadence', type: 'range', default: 1.0, min: 0.2, max: 2.0, step: 0.05 }},
    }},

    setup({{ THREE, scene, api }}) {{
      const root = new THREE.Group();
      scene.add(root);

      const lights = api.createStageLightingRig(THREE, scene, {{
        skyColor: 0x89b4f8,
        groundColor: 0x1a1f2e,
        hemiIntensity: 0.82,
        keyColor: 0xffe9c8,
        keyIntensity: 1.8,
        keyPos: [10, 15, 9],
        spots: [
          {{ color: 0xff9f4a, intensity: 6.5, distance: 11, pos: [0, 4.2, 2.2], target: [0, 0.5, 0.5] }},
        ],
      }});

      api.createDioramaPlinth(THREE, root, {{ shape: 'rounded-rect', width: 11.6, depth: 9.6, yTop: 0 }});
      api.sculptTerrainBlock(THREE, root, {{
        width: 11.2,
        depth: 9.2,
        color: 0x2b394a,
        heightFn: (x, z) => (api.fbm2D(x * 0.28, z * 0.28, 3) - 0.45) * 0.32,
      }});

      const wallMat = api.createCraftMaterial(THREE, {{ color: 0xe6dccb, roughness: 0.76 }});
      api.addBox(THREE, root, 3.6, 2.4, 2.8, wallMat, [0, 1.25, -0.4], {{ edges: true }});
      api.addSweptRoof(THREE, root, {{ width: 4.1, depth: 3.3, height: 1.18, pos: [0, 2.42, -0.4] }});
      const win = api.addShojiWindow(THREE, root, {{ width: 1.25, height: 1.15, pos: [0, 1.32, 1.02] }});
      const lantern = api.addPaperLantern(THREE, root, {{ pos: [1.45, 1.95, 1.25] }});
      api.addInstancedMasonryPath(THREE, root, [[0, 0.05, 0.9], [0.2, 0.04, 2.4], [-0.3, 0.03, 4.1]], {{ count: 38, width: 1.15 }});
      api.addFoliageTree(THREE, root, {{ kind: 'maple', pos: [-3.1, 0.05, 1.2], scale: 1.05 }});
      api.addFoliageTree(THREE, root, {{ kind: 'pine', pos: [3.2, 0.05, -1.5], scale: 1.1 }});

      const particles = api.createAtmosphericParticles(THREE, root, {{ mode: 'fireflies', count: 64 }});
      return {{ lights, win, lantern, particles, skyState: '' }};
    }},

    update({{ rig, time, state, params, setSky }}) {{
      const t = time * (params.motionRate ?? 1.0);
      if (rig.skyState !== state) {{
        rig.skyState = state;
        if (state === 'dusk') {{
          setSky('#2a1c3d', '#6e3a52', '#1b1426');
          rig.lights.key.color.setHex(0xffb26b);
          rig.lights.key.intensity = 2.15;
        }} else if (state === 'mist') {{
          setSky('#243b55', '#466885', '#172636');
          rig.lights.key.color.setHex(0xdceeff);
          rig.lights.key.intensity = 1.95;
        }} else {{
          setSky('#0c1528', '#1b3054', '#080d18');
          rig.lights.key.color.setHex(0xc8dcff);
          rig.lights.key.intensity = 1.15;
        }}
      }}
      const glow = (params.warmGlow ?? 1.0) * (0.92 + Math.sin(t * 2.8) * 0.08);
      rig.lantern.position.y = 1.95 + Math.sin(t * 1.9) * 0.025;
      rig.lantern.rotation.z = Math.sin(t * 1.5) * 0.05;
      rig.lantern.userData.glowMat.emissiveIntensity = 1.4 * glow;
      rig.win.userData.paneMaterial.emissiveIntensity = 1.2 * glow;
      if (rig.lights.spots[0]) rig.lights.spots[0].intensity = 6.5 * glow;
      rig.particles.update(t, params.atmosphere ?? 0.85);
    }},
  }};
}}
"""
    else:
        tpl = f"""export function create{pascal}Definition(E) {{
  return {{
    id: '{slug}',
    title: '{title}',
    dimension: '2d',
    archetype: 'character',
    canvas: [320, 300],
    states: {{
      idle: {{ label: 'Idle', duration: 2.4, loop: true }},
      working: {{ label: 'Working', duration: 1.6, loop: true }},
      happy: {{ label: 'Happy', duration: 1.4, loop: false, next: 'idle' }},
      sleep: {{ label: 'Sleep', duration: 3.2, loop: true }},
    }},
    params: {{
      bodyColor: {{ label: 'Primary Coat', type: 'color', default: '#232733' }},
      accentColor: {{ label: 'Accent Trim', type: 'color', default: '#f59e0b' }},
      bounce: {{ label: 'Springiness', type: 'range', default: 1.0, min: 0.4, max: 1.6, step: 0.05 }},
    }},

    setup() {{
      return {{
        lookX: new E.Spring(0, 180, 18),
        lookY: new E.Spring(0, 180, 18),
        squish: new E.Spring(0, 260, 14),
        tail: new E.PhaseWaveChain(5, 14),
        blinkTimer: 2.2,
        blinkAmt: 0,
        pose: {{ breath: 0, blink: 0, sq: 0 }},
      }};
    }},

    update({{ rig, dt, state, stateTime, params }}) {{
      rig.lookX.step(dt);
      rig.lookY.step(dt);
      rig.squish.step(dt);
      rig.blinkTimer -= dt;
      if (rig.blinkTimer <= 0) {{
        rig.blinkTimer = 2.6 + (Math.sin(stateTime * 7.3) + 1) * 1.1;
        rig.blinkAmt = 1.0;
      }}
      rig.blinkAmt = Math.max(0, rig.blinkAmt - dt * 7.5);
      const rate = state === 'working' ? 5.2 : (state === 'sleep' ? 1.2 : 2.6);
      rig.tail.step(dt, -36, 18, {{ baseAngle: -2.4, waveTime: stateTime, waveFreq: rate, waveAmp: 0.25 * (params.bounce ?? 1.0) }});
      const breath = Math.sin(stateTime * rate) * 3.2 * (params.bounce ?? 1.0);
      rig.pose = {{ breath, blink: state === 'sleep' ? 1 : rig.blinkAmt, sq: rig.squish.value }};
    }},

    interact({{ actor, rig, kind, x, y }}) {{
      if (kind === 'look') {{
        rig.lookX.set(E.clamp(x, -1, 1) * 5);
        rig.lookY.set(E.clamp(y, -1, 1) * 3.5);
        return '';
      }}
      const lx = (x - 160) * actor.facing;
      const ly = y - 172;
      const hit = lx * lx + ly * ly < 64 * 64;
      if (kind === 'down' && hit) {{
        rig.squish.impulse(12);
        actor.setState('happy');
        return 'pointer';
      }}
      return hit ? 'pointer' : 'default';
    }},

    render({{ actor, rig, ctx, params }}) {{
      const {{ breath, blink, sq }} = rig.pose;
      ctx.save();
      ctx.translate(160, 185 + breath * 0.4);
      ctx.scale(actor.facing * (1 + sq * 0.012), 1 - sq * 0.012);

      ctx.strokeStyle = params.accentColor || '#f59e0b';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-36, 18);
      for (const nd of rig.tail.nodes) {{
        ctx.lineTo(nd.x, nd.y);
      }}
      ctx.stroke();

      ctx.fillStyle = params.bodyColor || '#232733';
      ctx.strokeStyle = actor.isDark ? '#f3f4f6' : '#111827';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      E.traceRoundedRect(ctx, -46, -54, 92, 86, 36);
      ctx.fill();
      ctx.stroke();

      const gx = rig.lookX.value;
      const gy = rig.lookY.value;
      ctx.fillStyle = '#f9fafb';
      for (const ex of [-17, 17]) {{
        ctx.beginPath();
        ctx.ellipse(ex + gx, -16 + gy, 6.5, Math.max(1.1, 6.5 * (1 - blink)), 0, 0, Math.PI * 2);
        ctx.fill();
      }}
      ctx.restore();
    }},
  }};
}}
"""
    out_path.write_text(tpl, encoding='utf-8')
    print(f'SCAFFOLD OK: {out_path} ({args.kind.upper()}, factory=create{pascal}Definition)')
    return 0


def cmd_verify(args: argparse.Namespace) -> int:
    manifest_info = validate_skill_manifest()
    targets = [Path(p) for p in args.entities] if args.entities else [
        EXAMPLES_DIR / 'tsukimi-rainy-konbini-3d.js',
        EXAMPLES_DIR / 'midnight-vinyl-cafe-3d.js',
        EXAMPLES_DIR / 'hotaru-valley-onsen-3d.js',
        EXAMPLES_DIR / 'ink-cat.js',
    ]
    reports = [verify_entity_file(t) for t in targets]
    print('FORGE VERIFY PASS:', json.dumps({**manifest_info, 'entities': reports}))
    return 0


def cmd_build(args: argparse.Namespace) -> int:
    entity_paths = [Path(p) for p in args.entities] if args.entities else [
        EXAMPLES_DIR / 'tsukimi-rainy-konbini-3d.js',
        EXAMPLES_DIR / 'midnight-vinyl-cafe-3d.js',
        EXAMPLES_DIR / 'hotaru-valley-onsen-3d.js',
        EXAMPLES_DIR / 'ink-cat.js',
    ]
    loaded = []
    for p in entity_paths:
        rep = verify_entity_file(p)
        code = p.read_text(encoding='utf-8')
        loaded.append({'path': p, 'code': code, 'meta': detect_factory(code, str(p)), 'report': rep})

    three_src = (ASSETS_DIR / 'vendor' / 'three.min.js').read_text(encoding='utf-8')
    rig2d_src = (KERNELS_DIR / 'rig2d.js').read_text(encoding='utf-8')
    stage3d_src = (KERNELS_DIR / 'stage3d.js').read_text(encoding='utf-8')
    rig2d_exports = extract_exports(rig2d_src)
    stage3d_exports = extract_exports(stage3d_src)

    out_path = Path(args.out or (f"{loaded[0]['meta']['id']}-standalone.html" if args.standalone else (
        f"{loaded[0]['meta']['id']}-tinybox.html" if len(loaded) == 1 else 'tiny-box-showcase.html'
    )))

    if args.standalone:
        item = loaded[0]
        if item['meta']['is_3d']:
            bg_m = re.search(r"""bgHex\s*:\s*['"]([^'"]+)['"]""", item['code'])
            bg_hex = bg_m.group(1) if bg_m else '#0d1629'
            html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>{item['meta']['id']}</title>
<style>html,body,#stage{{margin:0;width:100%;height:100%;overflow:hidden;background:{bg_hex};}}</style>
</head>
<body>
<div id="stage"></div>
<script>{safe_inline(three_src)}</script>
<script>
const D3=(function(){{{safe_inline(strip_module_syntax(stage3d_src))}
return {{{', '.join(stage3d_exports)}}};}})();
{safe_inline(strip_module_syntax(item['code']))}
const host=new D3.Diorama3DHost(window.THREE,document.getElementById('stage'),{item['meta']['fn_name']}());
window.addEventListener('resize',()=>host.resize());
window.addEventListener('pagehide',()=>host.dispose());
let last=0;
function loop(now){{if(document.hidden){{last=0;requestAnimationFrame(loop);return;}}const dt=last?Math.min(0.05,(now-last)/1000):0.016;last=now;host.step(dt);requestAnimationFrame(loop);}}
requestAnimationFrame(loop);
</script>
</body>
</html>"""
        else:
            html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>{item['meta']['id']}</title>
<style>html,body{{margin:0;width:100%;height:100%;display:grid;place-items:center;background:#0b0b0d;overflow:hidden;user-select:none;}}canvas{{max-width:100%;max-height:100%;touch-action:none;}}</style>
</head>
<body>
<canvas id="c" width="640" height="600"></canvas>
<script>
const E=(function(){{{safe_inline(strip_module_syntax(rig2d_src))}
return {{{', '.join(rig2d_exports)}}};}})();
{safe_inline(strip_module_syntax(item['code']))}
const def=E.normalizeEntityDefinition({item['meta']['fn_name']}(E));
const actor=new E.CharacterActor(def,{{isDark:true}});
const c=document.getElementById('c');const ctx=c.getContext('2d');
const lw=def.logicalWidth||320,lh=def.logicalHeight||300;
c.width=lw*2;c.height=lh*2;
const toPt=(e)=>{{const r=c.getBoundingClientRect();return{{lx:((e.clientX-r.left)/r.width)*lw,ly:((e.clientY-r.top)/r.height)*lh}};}};
c.addEventListener('pointerdown',(e)=>{{if(def.onPointer){{const p=toPt(e);const cur=def.onPointer(actor,'down',p.lx,p.ly);if(cur)c.style.cursor=cur;}}}});
c.addEventListener('pointermove',(e)=>{{if(def.onPointer){{const p=toPt(e);const cur=def.onPointer(actor,'move',p.lx,p.ly);if(cur)c.style.cursor=cur;}}}});
window.addEventListener('pointermove',(e)=>{{if(!def.onPointer)return;const r=c.getBoundingClientRect();def.onPointer(actor,'look',Math.max(-1,Math.min(1,(e.clientX-(r.left+r.width*0.5))/320)),Math.max(-1,Math.min(1,(e.clientY-(r.top+r.height*0.44))/320)));}});
window.addEventListener('pointerup',(e)=>{{if(def.onPointer){{const p=toPt(e);const cur=def.onPointer(actor,'up',p.lx,p.ly);if(cur)c.style.cursor=cur;}}}});
let last=0;
function loop(now){{if(document.hidden){{last=0;requestAnimationFrame(loop);return;}}const dt=last?Math.min(0.05,(now-last)/1000):0.016;last=now;actor.update(dt);ctx.clearRect(0,0,c.width,c.height);actor.render(ctx,{{scale:2}});requestAnimationFrame(loop);}}
requestAnimationFrame(loop);
</script>
</body>
</html>"""
        out_path.write_text(html, encoding='utf-8')
        print(f"FORGE BUILD STANDALONE OK: {out_path} ({len(html):,} B, entity={item['meta']['id']})")
        return 0

    wb_tpl = (ASSETS_DIR / 'workbench.html').read_text(encoding='utf-8')
    sources_map = {item['meta']['id']: item['code'] for item in loaded}
    defs_expr = '\n'.join(
        f"        {item['meta']['fn_name']}({'window.RIG2D' if item['meta']['needs_engine'] else ''}),"
        for item in loaded
    )
    entities_inline = '\n'.join(safe_inline(strip_module_syntax(item['code'])) for item in loaded)

    inline_bundle = f"""  <script>{safe_inline(three_src)}</script>
  <script>
    window.THREE_VENDOR_SOURCE = {safe_inline(json.dumps(three_src))};
    window.RIG2D_SOURCE = {safe_inline(json.dumps(rig2d_src))};
    window.STAGE3D_SOURCE = {safe_inline(json.dumps(stage3d_src))};
    window.ENTITY_SOURCES = {safe_inline(json.dumps(sources_map))};

    window.RIG2D = (function() {{
{safe_inline(strip_module_syntax(rig2d_src))}
      return {{ {', '.join(rig2d_exports)} }};
    }})();

    window.STAGE3D = (function() {{
{safe_inline(strip_module_syntax(stage3d_src))}
      return {{ {', '.join(stage3d_exports)} }};
    }})();

    (function() {{
{entities_inline}
      window.ENTITY_DEFINITIONS = [
{defs_expr}
      ];
    }})();
  </script>"""

    placeholder = '  <!-- ENGINE_AND_CHARACTERS_PLACEHOLDER -->'
    if placeholder not in wb_tpl:
        raise RuntimeError('Missing ENGINE_AND_CHARACTERS_PLACEHOLDER in workbench.html')
    html = wb_tpl.replace(placeholder, inline_bundle, 1)
    if html.count('</script>') != 3:
        raise RuntimeError(f'Script tag count invariant violated: expected 3, got {html.count("</script>")}')
    out_path.write_text(html, encoding='utf-8')
    print(f"FORGE BUILD WORKBENCH OK: {out_path} ({len(html):,} B, entities={[i['meta']['id'] for i in loaded]})")
    return 0


def cmd_package(args: argparse.Namespace) -> int:
    validate_skill_manifest()
    for p in sorted(EXAMPLES_DIR.glob('*.js')):
        verify_entity_file(p)
    out_zip = Path(args.out or 'tiny-box.zip')
    with zipfile.ZipFile(out_zip, 'w', zipfile.ZIP_DEFLATED) as zf:
        for f in sorted(SKILL_ROOT.rglob('*')):
            if f.is_file() and '__pycache__' not in f.parts and not f.name.startswith('.'):
                zf.write(f, f.relative_to(SKILL_ROOT.parent).as_posix())
    print(f"FORGE PACKAGE OK: {out_zip} ({out_zip.stat().st_size:,} B)")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(prog='forge.py', description='Tiny Box CLI (scaffold, verify, build, package)')
    sub = parser.add_subparsers(dest='command', required=True)

    p_scaf = sub.add_parser('scaffold', help='Scaffold a new 2d or 3d entity module')
    p_scaf.add_argument('kind', choices=['2d', '3d'])
    p_scaf.add_argument('slug')
    p_scaf.add_argument('-o', '--out', default='')

    p_ver = sub.add_parser('verify', help='Verify skill manifest, kernel TS parity, and entity modules')
    p_ver.add_argument('entities', nargs='*')

    p_bld = sub.add_parser('build', help='Build entity module(s) into Tiny Box Workbench (default) or Standalone HTML')
    p_bld.add_argument('entities', nargs='*')
    p_bld.add_argument('-o', '--out', default='')
    p_bld.add_argument('--standalone', action='store_true')

    p_pkg = sub.add_parser('package', help='Validate and package the complete skill archive')
    p_pkg.add_argument('-o', '--out', default='tiny-box.zip')

    args = parser.parse_args()
    if args.command == 'scaffold':
        return cmd_scaffold(args)
    if args.command == 'verify':
        return cmd_verify(args)
    if args.command == 'build':
        return cmd_build(args)
    if args.command == 'package':
        return cmd_package(args)
    return 1


if __name__ == '__main__':
    sys.exit(main())
