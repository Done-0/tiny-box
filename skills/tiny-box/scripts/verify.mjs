import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

function assert(cond, msg) {
  if (!cond) throw new Error(`VERIFY FAIL: ${msg}`);
}

const scriptPath = fileURLToPath(import.meta.url);
const rootPath = path.resolve(path.dirname(scriptPath), '..');
const readRel = (rel) => fs.readFileSync(path.join(rootPath, rel), 'utf8');

export async function verifyEntity(entityPath) {
  const absPath = entityPath.startsWith('file://')
    ? fileURLToPath(entityPath)
    : path.resolve(process.cwd(), entityPath);
  const src = fs.readFileSync(absPath, 'utf8');
  const badComment = src.split('\n').findIndex((l) => /^\s*\/\//.test(l));
  assert(badComment < 0, `// comment line at ${entityPath}:${badComment + 1}`);
  for (const leak of ['C:\\', '/Users/', '/home/']) {
    assert(!src.includes(leak), `forbidden host path "${leak}" in ${entityPath}`);
  }
  const mod = await import(pathToFileURL(absPath).href);
  const factoryName = Object.keys(mod).find((k) => /^create[A-Za-z0-9_]+Definition$/.test(k) && typeof mod[k] === 'function');
  assert(Boolean(factoryName), `no exported create*Definition factory in ${entityPath}`);
  const EMod = await import('../assets/kernels/rig2d.js');
  const def = EMod.normalizeEntityDefinition(mod[factoryName](EMod));
  assert(def && def.id && def.displayName && def.states && def.defaultState, 'missing required definition fields');
  const stateKeys = Object.keys(def.states);
  assert(stateKeys.length > 0, 'states cannot be empty');

  if (def.renderer === 'three-3d') {
    assert(typeof def.buildScene === 'function' && typeof def.updateScene === 'function', '3D definition requires buildScene & updateScene');
    assert(!src.includes('PointLight'), 'PointLight forbidden in 3D dioramas; use SpotLight');
    assert(!src.includes('preserveDrawingBuffer: true'), 'preserveDrawingBuffer must remain false');
    return { entity: def.id, renderer: 'three-3d', factory: factoryName, states: stateKeys, dnaFields: (def.dnaSchema || []).length, hygiene: 'PASS' };
  }

  let nanCount = 0;
  const checkFinite = (v) => {
    if (typeof v === 'number' && !Number.isFinite(v)) nanCount++;
    else if (Array.isArray(v)) v.forEach(checkFinite);
    else if (v && typeof v === 'object') Object.values(v).forEach(checkFinite);
  };
  const actor = new EMod.CharacterActor(def, { isDark: true });
  for (const facing of [1, -1]) {
    actor.setFacing(facing);
    for (const st of stateKeys) {
      actor.setState(st);
      for (let f = 0; f < 30; f++) {
        actor.update(1 / 60);
        checkFinite(actor.rig);
      }
    }
  }
  assert(nanCount === 0, `${nanCount} NaN/Infinity values detected in 2D rig`);
  return { entity: def.id, renderer: 'canvas-2d', factory: factoryName, states: stateKeys, dnaFields: (def.dnaSchema || []).length, nanCount, hygiene: 'PASS' };
}

export async function verifyFullKit() {
  const skillMd = readRel('SKILL.md');
  assert(skillMd.includes('name: tiny-box'), 'SKILL.md name must be tiny-box');
  assert(skillMd.includes('version: "1.0.0"'), 'SKILL.md version must be 1.0.0');
  assert(!skillMd.includes('**'), 'SKILL.md must have zero ** bold markers');
  const openaiYaml = readRel('agents/openai.yaml');
  assert(openaiYaml.includes('display_name:') && openaiYaml.includes('$tiny-box'), 'agents/openai.yaml must follow Codex spec');
  const evalsJson = JSON.parse(readRel('evals/evals.json'));
  assert(evalsJson.skill_name === 'tiny-box' && evalsJson.evals.length >= 3, 'evals/evals.json must contain regression evals');

  const rigJs = readRel('assets/kernels/rig2d.js');
  const rigDts = readRel('assets/kernels/rig2d.d.ts');
  const js2 = Array.from(rigJs.matchAll(/^export\s+(?:async\s+)?(?:function|class|const)\s+([A-Za-z0-9_]+)/gm), (m) => m[1]).sort();
  const dts2 = Array.from(rigDts.matchAll(/^export\s+declare\s+(?:function|class|const)\s+([A-Za-z0-9_]+)/gm), (m) => m[1]).sort();
  assert(JSON.stringify(js2) === JSON.stringify(dts2), 'rig2d TS/JS mismatch');

  const stgJs = readRel('assets/kernels/stage3d.js');
  const stgDts = readRel('assets/kernels/stage3d.d.ts');
  const js3 = Array.from(stgJs.matchAll(/^export\s+(?:function|class|const)\s+([A-Za-z0-9_]+)/gm), (m) => m[1]).sort();
  const dts3 = Array.from(stgDts.matchAll(/^export\s+declare\s+(?:function|class|const)\s+([A-Za-z0-9_]+)/gm), (m) => m[1]).sort();
  assert(JSON.stringify(js3) === JSON.stringify(dts3), 'stage3d TS/JS mismatch');

  const wbSrc = readRel('assets/workbench.html');
  assert(!wbSrc.includes('<select'), 'Workbench must not contain native <select>');
  assert(!wbSrc.includes('backdrop-filter: blur'), 'Workbench must not use backdrop-filter: blur');
  assert(!wbSrc.includes('INK CAT'), 'Workbench shell must have zero hardcoded entity names');
  assert(!/entity[-_\s]?studio/i.test(wbSrc), 'Workbench must not contain legacy brand names');

  const E = await import('../assets/kernels/rig2d.js');
  const enc = new E.Gif89aEncoder(128, 80, 4, { dither: true, perFramePalette: true });
  const f1 = new Uint8Array(128 * 80 * 4);
  const f2 = new Uint8Array(128 * 80 * 4);
  for (let i = 0; i < 128 * 80; i++) {
    f1[i * 4] = i & 255; f1[i * 4 + 1] = (i >> 3) & 255; f1[i * 4 + 2] = 255 - (i & 255); f1[i * 4 + 3] = 255;
    f2[i * 4] = 255 - (i & 255); f2[i * 4 + 1] = i & 255; f2[i * 4 + 2] = (i >> 2) & 255; f2[i * 4 + 3] = 255;
  }
  enc.addFrame(f1);
  enc.addFrame(f2);
  const gifBytes = enc.encode();
  assert(gifBytes[0] === 0x47 && gifBytes[gifBytes.length - 1] === 0x3b, 'GIF89a encode check failed');

  const konbini = await verifyEntity(path.join(rootPath, 'assets/examples/tsukimi-rainy-konbini-3d.js'));
  const cafe = await verifyEntity(path.join(rootPath, 'assets/examples/midnight-vinyl-cafe-3d.js'));
  const onsen = await verifyEntity(path.join(rootPath, 'assets/examples/hotaru-valley-onsen-3d.js'));
  const cat = await verifyEntity(path.join(rootPath, 'assets/examples/ink-cat.js'));

  return {
    skill: 'tiny-box',
    version: '1.0.0',
    claudeSpec: 'PASS',
    codexSpec: 'PASS',
    evalsCount: evalsJson.evals.length,
    rig2dExports: js2.length,
    stage3dExports: js3.length,
    flagships: [konbini.entity, cafe.entity, onsen.entity, cat.entity],
  };
}

const isEntry = Boolean(process.argv[1]) && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isEntry) {
  const args = process.argv.slice(2);
  const idx = args.indexOf('--entity');
  if (idx >= 0 && args[idx + 1]) {
    console.log('VERIFY-ENTITY PASS:', JSON.stringify(await verifyEntity(args[idx + 1])));
  } else {
    console.log('VERIFY-KIT PASS:', JSON.stringify(await verifyFullKit()));
  }
}
