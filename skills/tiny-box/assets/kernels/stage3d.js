export const RENDER_3D_PIPELINES = [
  { id: 'craft-pbr', label: 'Craft PBR + Ink' },
  { id: 'anime-cel', label: 'Anime Cel Lit' },
  { id: 'noir-rain', label: 'Noir Night Ink' },
];

export const LENS_3D_PRESETS = [
  { id: 'diorama-30', label: '30° Diorama Tele', fov: 30, radiusMul: 1.0 },
  { id: 'cinematic-42', label: '42° Street Cine', fov: 42, radiusMul: 0.78 },
  { id: 'ortho-20', label: '20° Isometric Look', fov: 20, radiusMul: 1.44 },
  { id: 'iso-25d-14', label: '14° 2.5D Isometric', fov: 14, radiusMul: 2.04 },
];

export function noise2D(x, z, seed = 17.3) {
  const hash = (ix, iz) => {
    const n = Math.sin(ix * 127.1 + iz * 311.7 + seed * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  };
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x, z, octaves = 3, seed = 17.3) {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * noise2D(x * freq, z * freq, seed + i * 13.1);
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return val / Math.max(0.0001, norm);
}

export function makeCanvasTexture(THREE, width, height, drawFn, opts = {}) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(c);
  if (opts.srgb !== false && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = opts.anisotropy || 4;
  if (opts.repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createSkyBackdropTexture(THREE, topHex = '#0d1629', midHex = '#1c3154', botHex = '#090e1a') {
  return makeCanvasTexture(THREE, 512, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, topHex);
    g.addColorStop(0.54, midHex);
    g.addColorStop(1.0, botHex);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const rg = c.createRadialGradient(w * 0.5, h * 0.48, 16, w * 0.5, h * 0.48, w * 0.62);
    rg.addColorStop(0.0, 'rgba(255,255,255,0.07)');
    rg.addColorStop(1.0, 'rgba(0,0,0,0.22)');
    c.fillStyle = rg;
    c.fillRect(0, 0, w, h);
  });
}

export function createBoxEnvironmentMap(THREE, renderer, skyHex = '#6c96d8', warmHex = '#ffb36b', groundHex = '#161d2b') {
  if (!THREE.PMREMGenerator) return null;
  const equirect = makeCanvasTexture(THREE, 256, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, skyHex);
    g.addColorStop(0.46, '#b8cae8');
    g.addColorStop(0.53, warmHex);
    g.addColorStop(1.0, groundHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const spot1 = ctx.createRadialGradient(w * 0.28, h * 0.34, 2, w * 0.28, h * 0.34, w * 0.22);
    spot1.addColorStop(0.0, 'rgba(255,244,218,0.92)');
    spot1.addColorStop(1.0, 'rgba(255,244,218,0.0)');
    ctx.fillStyle = spot1;
    ctx.fillRect(0, 0, w, h);

    const spot2 = ctx.createRadialGradient(w * 0.76, h * 0.38, 2, w * 0.76, h * 0.38, w * 0.20);
    spot2.addColorStop(0.0, 'rgba(155,205,255,0.78)');
    spot2.addColorStop(1.0, 'rgba(155,205,255,0.0)');
    ctx.fillStyle = spot2;
    ctx.fillRect(0, 0, w, h);
  });
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader?.();
  const rt = pmrem.fromEquirectangular(equirect);
  equirect.dispose();
  pmrem.dispose();
  return rt;
}

export function createCraftMaterial(THREE, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color: opts.color !== undefined ? opts.color : 0xffffff,
    map: opts.map || null,
    roughness: opts.roughness !== undefined ? opts.roughness : 0.68,
    metalness: opts.metalness !== undefined ? opts.metalness : 0.08,
    envMapIntensity: opts.envMapIntensity !== undefined ? opts.envMapIntensity : 0.95,
    roughnessMap: opts.roughnessMap || null,
    bumpMap: opts.bumpMap || null,
    bumpScale: opts.bumpScale !== undefined ? opts.bumpScale : 0.02,
    emissive: opts.emissive !== undefined ? opts.emissive : 0x000000,
    emissiveMap: opts.emissiveMap || null,
    emissiveIntensity: opts.emissiveIntensity !== undefined ? opts.emissiveIntensity : 0.0,
    transparent: Boolean(opts.transparent),
    opacity: opts.opacity !== undefined ? opts.opacity : 1.0,
    side: opts.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    flatShading: Boolean(opts.flatShading),
  });
  mat.userData.baseRoughness = mat.roughness;
  mat.userData.baseMetalness = mat.metalness;
  mat.userData.baseEmissiveIntensity = mat.emissiveIntensity;
  return mat;
}

export function addSubtleEdges(THREE, mesh, color = 0x0e1526, opacity = 0.30, threshold = 24) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, threshold);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
  line.userData.isEdgeLine = true;
  mesh.add(line);
  return line;
}

function applyMeshTransform(THREE, mesh, parent, pos = [0, 0, 0], opts = {}) {
  mesh.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) mesh.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  if (opts.scale) {
    if (Array.isArray(opts.scale)) mesh.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
    else mesh.scale.setScalar(opts.scale);
  }
  mesh.castShadow = opts.castShadow !== false;
  mesh.receiveShadow = opts.receiveShadow !== false;
  if (opts.edges) addSubtleEdges(THREE, mesh, opts.edgeColor || 0x0e1526, opts.edgeOpacity ?? 0.30, opts.edgeThreshold ?? 24);
  parent.add(mesh);
  return mesh;
}

export function addBox(THREE, parent, w, h, d, material, pos = [0, 0, 0], opts = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  return applyMeshTransform(THREE, mesh, parent, pos, opts);
}

export function addCylinder(THREE, parent, rTop, rBot, h, segs, material, pos = [0, 0, 0], opts = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), material);
  return applyMeshTransform(THREE, mesh, parent, pos, opts);
}

export function addLatheArtifact(THREE, parent, profilePts, segs, material, pos = [0, 0, 0], opts = {}) {
  const pts = profilePts.map((p) => new THREE.Vector2(Math.max(0.0001, p[0]), p[1]));
  const geo = new THREE.LatheGeometry(pts, segs || 24);
  const mesh = new THREE.Mesh(geo, material);
  return applyMeshTransform(THREE, mesh, parent, pos, opts);
}

export function addHangingWire(THREE, parent, p0, p1, sag = 0.25, matOrHex = 0x1a202c, radius = 0.015) {
  const v0 = new THREE.Vector3(p0[0], p0[1], p0[2]);
  const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
  const mid = v0.clone().lerp(v1, 0.5);
  mid.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(v0, mid, v1);
  const mat = typeof matOrHex === 'object' && matOrHex !== null && matOrHex.isMaterial
    ? matOrHex
    : createCraftMaterial(THREE, { color: matOrHex, roughness: 0.78, metalness: 0.22 });
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, radius, 6, false), mat);
  mesh.castShadow = false;
  parent.add(mesh);
  return mesh;
}

export function createLightGlowSprite(THREE, colorHex, size = 2.0, opacity = 0.55) {
  const tex = makeCanvasTexture(THREE, 128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 1.5, w / 2, h / 2, w / 2);
    g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    g.addColorStop(0.28, 'rgba(255,255,255,0.48)');
    g.addColorStop(0.66, 'rgba(255,255,255,0.12)');
    g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const mat = new THREE.SpriteMaterial({
    map: tex,
    color: colorHex,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(size, size, 1);
  return sp;
}

export function createStageLightingRig(THREE, scene, opts = {}) {
  const hemi = new THREE.HemisphereLight(
    opts.skyColor ?? 0x8db3ef,
    opts.groundColor ?? 0x1b2030,
    opts.hemiIntensity ?? 0.78
  );
  scene.add(hemi);

  const key = new THREE.DirectionalLight(opts.keyColor ?? 0xfff1d6, opts.keyIntensity ?? 1.85);
  const kp = opts.keyPos || [11, 16, 10];
  key.position.set(kp[0], kp[1], kp[2]);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const span = opts.shadowSpan || 11.5;
  key.shadow.camera.left = -span;
  key.shadow.camera.right = span;
  key.shadow.camera.top = span;
  key.shadow.camera.bottom = -span;
  key.shadow.camera.near = 1.0;
  key.shadow.camera.far = 46;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.022;
  scene.add(key);

  const rim = new THREE.DirectionalLight(opts.rimColor ?? 0x6ba4ff, opts.rimIntensity ?? 0.82);
  const rp = opts.rimPos || [-11, 9, -11];
  rim.position.set(rp[0], rp[1], rp[2]);
  scene.add(rim);

  const spots = [];
  const addAccentSpot = (spec) => {
    const sp = new THREE.SpotLight(
      spec.color ?? 0xffa94d,
      spec.intensity ?? 4.5,
      spec.distance ?? 11.0,
      spec.angle ?? (Math.PI * 0.34),
      spec.penumbra ?? 0.65,
      spec.decay ?? 1.35
    );
    sp.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    sp.target.position.set(spec.target[0], spec.target[1], spec.target[2]);
    sp.castShadow = Boolean(spec.castShadow);
    if (sp.castShadow) {
      sp.shadow.mapSize.set(512, 512);
      sp.shadow.bias = -0.0006;
    }
    scene.add(sp);
    scene.add(sp.target);
    spots.push(sp);
    return sp;
  };
  if (Array.isArray(opts.spots)) {
    for (const s of opts.spots) addAccentSpot(s);
  }
  return { hemi, key, rim, spots, addAccentSpot };
}

export function createDioramaPlinth(THREE, parent, opts = {}) {
  const group = new THREE.Group();
  const shapeType = opts.shape || 'rounded-rect';
  const yTop = opts.yTop ?? 0;
  const height = opts.height ?? 0.68;
  const woodMat = opts.baseMaterial || createCraftMaterial(THREE, {
    color: opts.baseColor ?? 0x181c26,
    roughness: 0.46,
    metalness: 0.16,
  });
  const trimMat = opts.trimMaterial || createCraftMaterial(THREE, {
    color: opts.trimColor ?? 0xc79c57,
    roughness: 0.28,
    metalness: 0.84,
  });

  if (shapeType === 'cylinder' || shapeType === 'octagon') {
    const r = opts.radius ?? 6.8;
    const segs = shapeType === 'octagon' ? 8 : 48;
    addCylinder(THREE, group, r, r * 1.035, height, segs, woodMat, [0, yTop - height * 0.5, 0], { edges: true });
    addCylinder(THREE, group, r * 1.015, r * 1.015, 0.065, segs, trimMat, [0, yTop - 0.08, 0], { castShadow: false });
    addCylinder(THREE, group, r * 1.045, r * 1.055, 0.08, segs, trimMat, [0, yTop - height + 0.04, 0], { castShadow: false });
  } else {
    const w = opts.width ?? 12.6;
    const d = opts.depth ?? 10.6;
    const r = Math.min(opts.cornerRadius ?? 0.72, Math.min(w, d) * 0.25);
    const makeRoundedShape = (sw, sd, sr) => {
      const hw = sw * 0.5;
      const hd = sd * 0.5;
      const s = new THREE.Shape();
      s.moveTo(-hw + sr, -hd);
      s.lineTo(hw - sr, -hd);
      s.quadraticCurveTo(hw, -hd, hw, -hd + sr);
      s.lineTo(hw, hd - sr);
      s.quadraticCurveTo(hw, hd, hw - sr, hd);
      s.lineTo(-hw + sr, hd);
      s.quadraticCurveTo(-hw, hd, -hw, hd - sr);
      s.lineTo(-hw, -hd + sr);
      s.quadraticCurveTo(-hw, -hd, -hw + sr, -hd);
      return s;
    };
    const baseGeo = new THREE.ExtrudeGeometry(makeRoundedShape(w, d, r), {
      depth: height,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.055,
      bevelSegments: 2,
      curveSegments: 10,
    });
    baseGeo.rotateX(Math.PI / 2);
    const baseMesh = new THREE.Mesh(baseGeo, woodMat);
    baseMesh.position.y = yTop;
    baseMesh.receiveShadow = true;
    baseMesh.castShadow = true;
    addSubtleEdges(THREE, baseMesh, 0x070b14, 0.26, 28);
    group.add(baseMesh);

    const trimShape = makeRoundedShape(w + 0.14, d + 0.14, r + 0.06);
    const hole = makeRoundedShape(w - 0.04, d - 0.04, Math.max(0.05, r - 0.02));
    trimShape.holes.push(hole);
    const trimGeo = new THREE.ExtrudeGeometry(trimShape, { depth: 0.065, bevelEnabled: false, curveSegments: 10 });
    trimGeo.rotateX(Math.PI / 2);
    const trimMesh = new THREE.Mesh(trimGeo, trimMat);
    trimMesh.position.y = yTop - 0.06;
    group.add(trimMesh);
  }

  parent.add(group);
  return group;
}

export function sculptTerrainBlock(THREE, parent, opts = {}) {
  const group = new THREE.Group();
  const w = opts.width ?? 12.0;
  const d = opts.depth ?? 10.0;
  const segX = opts.segX ?? 56;
  const segZ = opts.segZ ?? 48;
  const edgePinY = opts.edgePinY ?? 0.04;
  const skirtY = opts.skirtY ?? -0.06;
  const rawHeightFn = opts.heightFn || ((x, z) => (fbm2D(x * 0.26, z * 0.26, 3) - 0.5) * 0.35);

  const heightFn = opts.pinEdges !== false
    ? (x, z) => {
        const y = rawHeightFn(x, z);
        const ex = Math.max(0, 1 - (w * 0.5 - Math.abs(x)) / (opts.edgeBlend ?? 0.72));
        const ez = Math.max(0, 1 - (d * 0.5 - Math.abs(z)) / (opts.edgeBlend ?? 0.72));
        const edgeT = Math.min(1, Math.max(ex, ez));
        const smooth = edgeT * edgeT * (3 - 2 * edgeT);
        return y * (1 - smooth) + edgePinY * smooth;
      }
    : rawHeightFn;

  const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = opts.colorFn ? new Float32Array(pos.count * 3) : null;
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = heightFn(x, z);
    pos.setY(i, y);
    if (colors && opts.colorFn) {
      tmpColor.set(opts.colorFn(x, y, z));
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }
  }
  if (colors) {
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  geo.computeVertexNormals();
  const mat = opts.material || createCraftMaterial(THREE, {
    color: opts.color ?? 0xffffff,
    roughness: opts.roughness ?? 0.86,
    metalness: 0.03,
    flatShading: Boolean(opts.flatShading),
  });
  if (colors) mat.vertexColors = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = opts.castShadow !== false;
  group.add(mesh);

  if (opts.closedSkirt !== false) {
    const skirtMat = opts.skirtMaterial || createCraftMaterial(THREE, {
      color: opts.skirtColor ?? 0x2f3834,
      roughness: 0.90,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const skirtPos = [];
    const pushQuad = (x0, y0, z0, x1, y1, z1) => {
      skirtPos.push(x0, y0, z0, x1, y1, z1, x1, skirtY, z1);
      skirtPos.push(x0, y0, z0, x1, skirtY, z1, x0, skirtY, z0);
    };
    const hw = w * 0.5;
    const hd = d * 0.5;
    for (let i = 0; i < segX; i++) {
      const x0 = -hw + (i / segX) * w;
      const x1 = -hw + ((i + 1) / segX) * w;
      pushQuad(x0, heightFn(x0, hd), hd, x1, heightFn(x1, hd), hd);
      pushQuad(x1, heightFn(x1, -hd), -hd, x0, heightFn(x0, -hd), -hd);
    }
    for (let j = 0; j < segZ; j++) {
      const z0 = -hd + (j / segZ) * d;
      const z1 = -hd + ((j + 1) / segZ) * d;
      pushQuad(hw, heightFn(hw, z0), z0, hw, heightFn(hw, z1), z1);
      pushQuad(-hw, heightFn(-hw, z1), z1, -hw, heightFn(-hw, z0), z0);
    }
    const skirtGeo = new THREE.BufferGeometry();
    skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(skirtPos, 3));
    skirtGeo.computeVertexNormals();
    const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
    skirtMesh.receiveShadow = true;
    group.add(skirtMesh);
  }

  parent.add(group);
  return group;
}

export function addSweptRoof(THREE, parent, opts = {}) {
  const group = new THREE.Group();
  const spanX = opts.width ?? 4.6;
  const spanZ = opts.depth ?? 3.6;
  const ridgeH = opts.height ?? 1.25;
  const curveSag = opts.sag ?? 0.22;
  const eaveFlare = opts.flare ?? 0.26;
  const roofMat = opts.material || createCraftMaterial(THREE, {
    color: opts.color ?? 0x263040,
    roughness: 0.44,
    metalness: 0.16,
  });
  const trimMat = opts.trimMaterial || createCraftMaterial(THREE, {
    color: opts.trimColor ?? 0x3b281d,
    roughness: 0.65,
    metalness: 0.08,
  });
  const goldMat = opts.accentMaterial || createCraftMaterial(THREE, {
    color: opts.accentColor ?? 0xd8a956,
    roughness: 0.28,
    metalness: 0.84,
  });
  const gableMat = opts.gableMaterial || createCraftMaterial(THREE, {
    color: opts.gableColor ?? 0xe5dccb,
    roughness: 0.78,
    metalness: 0.04,
  });

  const halfX = spanX * 0.5 + eaveFlare;
  const steps = 12;
  const profile = new THREE.Shape();
  const yAt = (t) => {
    const u = 1 - t;
    return ridgeH * Math.pow(u, 1.32) - curveSag * Math.sin(t * Math.PI) * 0.42;
  };
  const thick = opts.thickness ?? 0.13;

  profile.moveTo(-halfX, yAt(1));
  for (let i = steps - 1; i >= 0; i--) {
    const t = i / steps;
    profile.lineTo(-halfX * t, yAt(t));
  }
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    profile.lineTo(halfX * t, yAt(t));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    profile.lineTo(halfX * t, yAt(t) - thick);
  }
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    profile.lineTo(-halfX * t, yAt(t) - thick);
  }
  profile.closePath();

  const fullDepth = spanZ + eaveFlare * 1.4;
  const roofGeo = new THREE.ExtrudeGeometry(profile, {
    depth: fullDepth,
    bevelEnabled: false,
  });
  roofGeo.translate(0, 0, -fullDepth * 0.5);
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  addSubtleEdges(THREE, roofMesh, 0x090d16, 0.25, 24);
  group.add(roofMesh);

  const wallW = opts.wallWidth ?? Math.max(0.8, spanX - 0.16);
  const wallD = opts.wallDepth ?? Math.max(0.8, spanZ - 0.16);
  const eaveFloorY = Math.min(0, yAt(1) - thick * 0.65);

  if (opts.closedGable !== false) {
    const gHalfX = Math.min(halfX * 0.92, wallW * 0.5);
    const tMax = Math.min(1, gHalfX / halfX);
    const gableShape = new THREE.Shape();
    const baseY = eaveFloorY - 0.05;
    gableShape.moveTo(-gHalfX, baseY);
    gableShape.lineTo(gHalfX, baseY);
    for (let i = steps; i >= 0; i--) {
      const t = (i / steps) * tMax;
      gableShape.lineTo(halfX * t, yAt(t) - thick * 0.45);
    }
    for (let i = 1; i <= steps; i++) {
      const t = (i / steps) * tMax;
      gableShape.lineTo(-halfX * t, yAt(t) - thick * 0.45);
    }
    gableShape.closePath();

    const coreGeo = new THREE.ExtrudeGeometry(gableShape, {
      depth: wallD,
      bevelEnabled: false,
    });
    coreGeo.translate(0, 0, -wallD * 0.5);
    const coreMesh = new THREE.Mesh(coreGeo, gableMat);
    coreMesh.castShadow = true;
    coreMesh.receiveShadow = true;
    addSubtleEdges(THREE, coreMesh, 0x161210, 0.22, 28);
    group.add(coreMesh);

    const apexY = yAt(0) - thick * 0.5;
    const midH = Math.max(0.18, apexY - baseY);
    for (const zSide of [-1, 1]) {
      const gz = zSide * (wallD * 0.5 + 0.035);
      addBox(THREE, group, gHalfX * 2 + 0.14, 0.12, 0.09, trimMat, [0, baseY + 0.05, gz], { castShadow: false });
      addBox(THREE, group, 0.12, midH * 0.92, 0.08, trimMat, [0, baseY + midH * 0.46, gz], { castShadow: false });
      if (midH > 0.48) {
        addBox(THREE, group, gHalfX * 1.18, 0.09, 0.075, trimMat, [0, baseY + midH * 0.44, gz], { castShadow: false });
        for (const sx of [-0.42, 0.42]) {
          if (Math.abs(sx * gHalfX) < gHalfX * 0.8) {
            addBox(THREE, group, 0.075, midH * 0.42, 0.065, trimMat, [sx * gHalfX, baseY + midH * 0.22, gz], { castShadow: false });
          }
        }
      }
      const pendZ = zSide * (fullDepth * 0.5 - 0.05);
      addCylinder(THREE, group, 0.02, 0.09, 0.24, 6, goldMat, [0, apexY - 0.10, pendZ], { castShadow: false });
    }
  }

  addBox(THREE, group, 0.18, 0.19, fullDepth + 0.16, roofMat, [0, ridgeH + 0.04, 0], { edges: true });
  addBox(THREE, group, 0.23, 0.25, 0.17, goldMat, [0, ridgeH + 0.11, fullDepth * 0.5 + 0.04]);
  addBox(THREE, group, 0.23, 0.25, 0.17, goldMat, [0, ridgeH + 0.11, -fullDepth * 0.5 - 0.04]);

  if (opts.tiles !== false) {
    const cols = Math.max(6, Math.floor(fullDepth / 0.31));
    const rows = Math.max(4, Math.floor(halfX / 0.34));
    const tileLen = halfX / rows;
    const tileGeo = new THREE.CylinderGeometry(0.056, 0.06, tileLen * 1.06, 7, 1, false, 0, Math.PI);
    const totalTiles = cols * rows * 2;
    const inst = new THREE.InstancedMesh(tileGeo, roofMat, totalTiles);
    inst.castShadow = true;
    inst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (const side of [-1, 1]) {
      for (let c = 0; c < cols; c++) {
        const z = -fullDepth * 0.47 + (c / Math.max(1, cols - 1)) * (fullDepth * 0.94);
        for (let r = 0; r < rows; r++) {
          const t0 = r / rows;
          const t1 = (r + 1) / rows;
          const x0 = side * halfX * t0;
          const x1 = side * halfX * t1;
          const y0 = yAt(t0);
          const y1 = yAt(t1);
          const mx = (x0 + x1) * 0.5;
          const my = (y0 + y1) * 0.5 + 0.03;
          const ang = Math.atan2(y1 - y0, x1 - x0);
          dummy.position.set(mx, my, z);
          dummy.rotation.set(0, 0, ang - Math.PI * 0.5);
          dummy.updateMatrix();
          inst.setMatrixAt(idx++, dummy.matrix);
        }
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  if (opts.rafters !== false) {
    const rCount = Math.max(4, Math.floor(fullDepth / 0.46));
    for (const side of [-1, 1]) {
      addBox(THREE, group, 0.10, 0.11, fullDepth * 0.96, trimMat, [side * (halfX - 0.06), yAt(0.98) - thick - 0.03, 0], { castShadow: false });
      for (let i = 0; i < rCount; i++) {
        const z = -fullDepth * 0.45 + (i / Math.max(1, rCount - 1)) * (fullDepth * 0.90);
        addBox(THREE, group, 0.44, 0.065, 0.065, trimMat, [side * (halfX - 0.18), yAt(0.92) - 0.11, z], {
          rot: [0, 0, side * -0.26],
          castShadow: false,
        });
      }
    }
  }

  const pos = opts.pos || [0, 0, 0];
  group.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) group.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  parent.add(group);
  return group;
}

export function addArchPortal(THREE, parent, opts = {}) {
  const group = new THREE.Group();
  const outerW = opts.width ?? 2.4;
  const outerH = opts.height ?? 3.0;
  const depth = opts.depth ?? 0.65;
  const openW = opts.openWidth ?? (outerW * 0.64);
  const springY = opts.springHeight ?? (outerH * 0.54);
  const pointed = Boolean(opts.pointed);
  const mat = opts.material || createCraftMaterial(THREE, {
    color: opts.color ?? 0x7b8394,
    roughness: 0.78,
    metalness: 0.06,
  });

  const hw = outerW * 0.5;
  const ho = openW * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-ho, 0);
  shape.lineTo(-ho, springY);

  if (pointed) {
    const apexY = Math.min(outerH - 0.24, springY + openW * 0.62);
    shape.quadraticCurveTo(-ho * 0.82, springY + (apexY - springY) * 0.66, 0, apexY);
    shape.quadraticCurveTo(ho * 0.82, springY + (apexY - springY) * 0.66, ho, springY);
  } else {
    shape.absarc(0, springY, ho, Math.PI, 0, true);
  }

  shape.lineTo(ho, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, outerH);
  shape.lineTo(-hw, outerH);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 18,
  });
  geo.translate(0, 0, -depth * 0.5);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  addSubtleEdges(THREE, mesh, 0x0b1220, 0.24, 24);
  group.add(mesh);

  if (opts.keystone !== false) {
    const apex = pointed ? Math.min(outerH - 0.24, springY + openW * 0.62) : (springY + ho);
    addBox(THREE, group, 0.24, 0.30, depth + 0.12, opts.accentMaterial || mat, [0, apex + 0.06, 0], { edges: true });
  }

  const pos = opts.pos || [0, 0, 0];
  group.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) group.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  parent.add(group);
  return group;
}

export function addShojiWindow(THREE, parent, opts = {}) {
  const group = new THREE.Group();
  const w = opts.width ?? 1.2;
  const h = opts.height ?? 1.35;
  const d = opts.depth ?? 0.10;
  const cols = opts.cols ?? 3;
  const rows = opts.rows ?? 3;
  const frameMat = opts.frameMaterial || createCraftMaterial(THREE, {
    color: opts.frameColor ?? 0x332218,
    roughness: 0.68,
    metalness: 0.06,
  });
  const glowColor = opts.glowColor ?? 0xffbe6b;
  const paneMat = createCraftMaterial(THREE, {
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: opts.emissiveIntensity ?? 1.25,
    roughness: 0.42,
    metalness: 0.0,
  });

  addBox(THREE, group, w, h, d * 0.45, paneMat, [0, 0, 0], { castShadow: false });
  const barT = opts.barThickness ?? 0.042;
  addBox(THREE, group, w + barT, barT * 1.4, d, frameMat, [0, h * 0.5, 0], { castShadow: false });
  addBox(THREE, group, w + barT * 2.2, barT * 1.6, d * 1.45, frameMat, [0, -h * 0.5, d * 0.15], { castShadow: false });
  addBox(THREE, group, barT * 1.4, h, d, frameMat, [-w * 0.5, 0, 0], { castShadow: false });
  addBox(THREE, group, barT * 1.4, h, d, frameMat, [w * 0.5, 0, 0], { castShadow: false });

  for (let c = 1; c < cols; c++) {
    const x = -w * 0.5 + (c / cols) * w;
    addBox(THREE, group, barT * 0.72, h, d * 0.85, frameMat, [x, 0, d * 0.08], { castShadow: false });
  }
  for (let r = 1; r < rows; r++) {
    const y = -h * 0.5 + (r / rows) * h;
    addBox(THREE, group, w, barT * 0.72, d * 0.85, frameMat, [0, y, d * 0.08], { castShadow: false });
  }

  const pos = opts.pos || [0, 0, 0];
  group.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) group.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  group.userData.paneMaterial = paneMat;
  parent.add(group);
  return group;
}

export function addPaperLantern(THREE, parent, opts = {}) {
  const group = new THREE.Group();
  const r = opts.radius ?? 0.22;
  const h = opts.height ?? 0.52;
  const color = opts.color ?? 0xff5e36;
  const glowMat = createCraftMaterial(THREE, {
    color,
    emissive: opts.emissive ?? color,
    emissiveIntensity: opts.emissiveIntensity ?? 1.45,
    roughness: 0.48,
    metalness: 0.02,
  });
  const capMat = createCraftMaterial(THREE, { color: 0x1a1c24, roughness: 0.4, metalness: 0.65 });
  const goldMat = createCraftMaterial(THREE, { color: 0xd9a84e, roughness: 0.28, metalness: 0.85 });

  const profile = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const rad = r * (0.48 + 0.56 * Math.sin(t * Math.PI));
    profile.push([rad, -h * 0.5 + t * h]);
  }
  addLatheArtifact(THREE, group, profile, 16, glowMat, [0, 0, 0], { castShadow: false });
  addCylinder(THREE, group, r * 0.54, r * 0.56, 0.055, 14, capMat, [0, h * 0.5 + 0.02, 0], { castShadow: false });
  addCylinder(THREE, group, r * 0.52, r * 0.46, 0.055, 14, capMat, [0, -h * 0.5 - 0.02, 0], { castShadow: false });
  addCylinder(THREE, group, 0.025, 0.015, 0.16, 8, goldMat, [0, -h * 0.5 - 0.12, 0], { castShadow: false });

  if (opts.halo !== false) {
    const halo = createLightGlowSprite(THREE, opts.haloHex || '#ff8c42', r * 6.5, opts.haloOpacity ?? 0.42);
    group.add(halo);
    group.userData.halo = halo;
  }
  group.userData.glowMat = glowMat;
  const pos = opts.pos || [0, 0, 0];
  group.position.set(pos[0], pos[1], pos[2]);
  parent.add(group);
  return group;
}

export function addInstancedMasonryPath(THREE, parent, pathPoints, opts = {}) {
  const pts = pathPoints.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(pts);
  const count = opts.count ?? 68;
  const pathWidth = opts.width ?? 1.25;
  const stoneMat = opts.material || createCraftMaterial(THREE, {
    color: opts.color ?? 0x626b7a,
    roughness: 0.58,
    metalness: 0.08,
  });

  const geo = new THREE.CylinderGeometry(0.24, 0.27, 0.09, 7);
  const inst = new THREE.InstancedMesh(geo, stoneMat, count);
  inst.receiveShadow = true;
  inst.castShadow = true;
  const dummy = new THREE.Object3D();
  const cA = new THREE.Color(opts.colorA || opts.color || 0x5d6676);
  const cB = new THREE.Color(opts.colorB || 0x7a8394);
  const tmpC = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const lane = (i % 3) - 1;
    const jitterT = Math.max(0.005, Math.min(0.995, t + (noise2D(i * 1.7, 3.1) - 0.5) * (0.65 / count)));
    const pt = curve.getPoint(jitterT);
    const tan = curve.getTangent(jitterT);
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    const lat = (lane * 0.34 + (noise2D(i * 3.3, 9.7) - 0.5) * 0.26) * pathWidth;

    dummy.position.set(pt.x + right.x * lat, pt.y + (noise2D(i * 5.1, 1.9) - 0.5) * 0.018, pt.z + right.z * lat);
    dummy.rotation.set(
      (noise2D(i * 2.1, 4.4) - 0.5) * 0.07,
      noise2D(i * 7.3, 2.2) * Math.PI * 2,
      (noise2D(i * 4.9, 8.1) - 0.5) * 0.07
    );
    const sx = 0.72 + noise2D(i * 1.9, 6.3) * 0.65;
    const sz = 0.68 + noise2D(i * 6.7, 5.1) * 0.62;
    dummy.scale.set(sx, 1.0, sz);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    tmpC.copy(cA).lerp(cB, noise2D(i * 4.3, 7.7));
    inst.setColorAt(i, tmpC);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  parent.add(inst);
  return inst;
}

export function addFoliageTree(THREE, parent, opts = {}) {
  const group = new THREE.Group();
  const kind = opts.kind || 'maple';
  const scale = opts.scale ?? 1.0;
  const trunkMat = opts.trunkMaterial || createCraftMaterial(THREE, {
    color: opts.trunkColor ?? 0x3f2d22,
    roughness: 0.88,
    metalness: 0.02,
  });
  const leafMat = opts.leafMaterial || createCraftMaterial(THREE, {
    color: opts.leafColor ?? opts.foliageColor ?? (kind === 'pine' ? 0x244c3c : 0xc94a38),
    roughness: 0.74,
    metalness: 0.04,
    flatShading: true,
  });

  if (kind === 'pine') {
    addCylinder(THREE, group, 0.11, 0.18, 1.35, 8, trunkMat, [0, 0.67, 0]);
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const rad = 1.05 * (1 - t * 0.56);
      const h = 0.92 * (1 - t * 0.25);
      addCylinder(THREE, group, 0.04, rad, h, 9, leafMat, [0, 1.15 + i * 0.56, 0], {
        rot: [0, i * 0.4, 0],
        edges: true,
        edgeOpacity: 0.14,
      });
    }
  } else {
    const lean = opts.lean ?? 0.35;
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(lean * 0.4, 0.78, lean * 0.15),
      new THREE.Vector3(lean * 0.85, 1.55, -lean * 0.1),
      new THREE.Vector3(lean * 0.65, 2.25, 0.12),
    ]);
    const trunkMesh = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.13, 7, false), trunkMat);
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    group.add(trunkMesh);

    const puffs = [
      [lean * 0.65, 2.38, 0.10, 0.76],
      [lean * 1.12, 2.02, -0.28, 0.58],
      [lean * 0.18, 2.08, 0.45, 0.62],
      [lean * 0.88, 2.58, 0.32, 0.52],
      [lean * 0.28, 1.82, -0.36, 0.50],
    ];
    const puffGeo = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      const m = new THREE.Mesh(puffGeo, leafMat);
      m.position.set(p[0], p[1], p[2]);
      m.scale.set(p[3] * 1.15, p[3] * 0.82, p[3] * 1.08);
      m.rotation.set(i * 0.5, i * 1.1, 0);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
  }

  const pos = opts.pos || [0, 0, 0];
  group.position.set(pos[0], pos[1], pos[2]);
  if (opts.rotY) group.rotation.y = opts.rotY;
  group.scale.setScalar(scale);
  parent.add(group);
  return group;
}

export function createAnimatedWaterRibbon(THREE, parent, controlPoints, opts = {}) {
  const curve = new THREE.CatmullRomCurve3(controlPoints.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const segLen = opts.segments ?? 72;
  const segWid = opts.widthSegments ?? 8;
  const halfW = (opts.width ?? 1.5) * 0.5;
  const thickness = opts.thickness ?? 0.16;

  const cols = segWid + 1;
  const rows = segLen + 1;
  const vertCount = rows * cols * 2;
  const positions = new Float32Array(vertCount * 3);
  const basePositions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  for (let r = 0; r < rows; r++) {
    const t = r / segLen;
    const pt = curve.getPoint(t);
    const tan = curve.getTangent(t);
    let side = new THREE.Vector3(-tan.z, 0, tan.x);
    if (side.lengthSq() < 0.0001) side.set(1, 0, 0);
    side.normalize();
    const widthScale = opts.widthFn ? opts.widthFn(t) : 1.0;

    for (let c = 0; c < cols; c++) {
      const u = (c / segWid) * 2 - 1;
      const topIdx = r * cols + c;
      const botIdx = rows * cols + topIdx;
      const wx = pt.x + side.x * u * halfW * widthScale;
      const wy = pt.y;
      const wz = pt.z + side.z * u * halfW * widthScale;

      positions[topIdx * 3] = basePositions[topIdx * 3] = wx;
      positions[topIdx * 3 + 1] = basePositions[topIdx * 3 + 1] = wy;
      positions[topIdx * 3 + 2] = basePositions[topIdx * 3 + 2] = wz;
      uvs[topIdx * 2] = (u + 1) * 0.5;
      uvs[topIdx * 2 + 1] = t;

      positions[botIdx * 3] = basePositions[botIdx * 3] = wx;
      positions[botIdx * 3 + 1] = basePositions[botIdx * 3 + 1] = wy - thickness;
      positions[botIdx * 3 + 2] = basePositions[botIdx * 3 + 2] = wz;
      uvs[botIdx * 2] = (u + 1) * 0.5;
      uvs[botIdx * 2 + 1] = t;
    }
  }

  const off = rows * cols;
  for (let r = 0; r < segLen; r++) {
    for (let c = 0; c < segWid; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
      indices.push(off + a, off + b, off + d, off + b, off + e, off + d);
    }
    const lTop0 = r * cols;
    const lTop1 = (r + 1) * cols;
    const lBot0 = off + lTop0;
    const lBot1 = off + lTop1;
    indices.push(lTop0, lBot0, lTop1, lTop1, lBot0, lBot1);

    const rTop0 = r * cols + segWid;
    const rTop1 = (r + 1) * cols + segWid;
    const rBot0 = off + rTop0;
    const rBot1 = off + rTop1;
    indices.push(rTop0, rTop1, rBot0, rTop1, rBot1, rBot0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = opts.material || createCraftMaterial(THREE, {
    color: opts.color ?? 0x3b8ed0,
    emissive: opts.emissive ?? 0x103354,
    emissiveIntensity: opts.emissiveIntensity ?? 0.35,
    roughness: 0.14,
    metalness: 0.22,
    transparent: true,
    opacity: opts.opacity ?? 0.86,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  parent.add(mesh);

  return {
    mesh,
    material: mat,
    update(time, waveAmp = 0.028, speed = 3.2) {
      const posAttr = geo.attributes.position;
      const normAttr = geo.attributes.normal;
      const arr = posAttr.array;
      const narr = normAttr.array;
      for (let r = 0; r < rows; r++) {
        const t = r / segLen;
        const ph1 = t * 22.0 - time * speed;
        const ph2 = t * 35.0 - time * speed * 1.35;
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const p1 = ph1 + c * 0.8;
          const p2 = ph2 - c * 0.6;
          const wave = Math.sin(p1) * waveAmp + Math.cos(p2) * waveAmp * 0.45;
          arr[idx * 3 + 1] = basePositions[idx * 3 + 1] + wave;
          const slopeT = Math.cos(p1) * 0.32 - Math.sin(p2) * 0.22;
          const slopeC = Math.cos(p1) * 0.14 + Math.sin(p2) * 0.08;
          const invL = 1 / Math.hypot(slopeC, 1, slopeT);
          narr[idx * 3] = -slopeC * invL;
          narr[idx * 3 + 1] = invL;
          narr[idx * 3 + 2] = -slopeT * invL;
        }
      }
      posAttr.needsUpdate = true;
      normAttr.needsUpdate = true;
    },
  };
}

export function createAtmosphericParticles(THREE, parent, opts = {}) {
  const mode = opts.mode || 'fireflies';
  const count = opts.count ?? 90;
  const bnd = Array.isArray(opts.bounds) ? opts.bounds : null;
  const spanX = opts.spanX ?? (bnd ? bnd[0] : 12);
  const spanY = opts.spanY ?? (bnd ? bnd[1] : 7);
  const spanZ = opts.spanZ ?? (bnd ? bnd[2] : 11);
  const minY = opts.minY ?? 0.35;
  const color = opts.color ?? (mode === 'petals' ? 0xffb7c5 : 0xffe08a);

  const geo = mode === 'petals'
    ? new THREE.PlaneGeometry(0.11, 0.075)
    : new THREE.SphereGeometry(opts.size ?? 0.042, 8, 8);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: opts.opacity ?? (mode === 'dust' ? 0.42 : 0.78),
    blending: mode === 'fireflies' ? THREE.AdditiveBlending : THREE.NormalBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const seeds = [];
  for (let i = 0; i < count; i++) {
    seeds.push({
      x: (noise2D(i * 1.3, 2.7) - 0.5) * spanX,
      y: minY + noise2D(i * 3.7, 5.1) * spanY,
      z: (noise2D(i * 7.1, 1.9) - 0.5) * spanZ,
      sp: 0.45 + noise2D(i * 2.9, 8.3) * 0.75,
      ph: noise2D(i * 5.3, 4.1) * Math.PI * 2,
    });
  }
  parent.add(inst);

  return {
    mesh: inst,
    material: mat,
    update(time, intensity = 1.0) {
      inst.visible = intensity > 0.04;
      if (!inst.visible) return;
      const effCount = Math.max(1, Math.min(count, Math.round(count * Math.min(1.0, intensity))));
      inst.count = effCount;
      for (let i = 0; i < effCount; i++) {
        const s = seeds[i];
        if (mode === 'petals' || mode === 'snow') {
          const fall = ((s.y - time * s.sp * (mode === 'snow' ? 0.85 : 1.15)) % spanY + spanY) % spanY + minY;
          const swayX = Math.sin(time * 1.3 + s.ph) * 0.55;
          const swayZ = Math.cos(time * 1.05 + s.ph * 1.3) * 0.45;
          dummy.position.set(s.x + swayX, fall, s.z + swayZ);
          dummy.rotation.set(time * 1.8 + s.ph, time * 1.4 + s.ph, time * 0.9);
          dummy.scale.setScalar(mode === 'snow' ? 0.65 : 1.0);
        } else {
          const pulse = 0.45 + 0.55 * Math.max(0, Math.sin(time * (1.6 + s.sp) + s.ph));
          dummy.position.set(
            s.x + Math.sin(time * 0.7 * s.sp + s.ph) * 0.45,
            s.y + Math.sin(time * 0.9 * s.sp + s.ph * 1.7) * 0.35,
            s.z + Math.cos(time * 0.65 * s.sp + s.ph) * 0.45
          );
          dummy.rotation.set(0, time + s.ph, 0);
          dummy.scale.setScalar(pulse);
        }
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    },
  };
}

export function createRippleOverlaySystem(THREE, spots, yLevel = 0.015) {
  const group = new THREE.Group();
  const ringGeo = new THREE.RingGeometry(0.14, 0.162, 28);
  ringGeo.rotateX(-Math.PI / 2);
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const rings = spots.map((pt, i) => {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xdbe9fa,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const m = new THREE.Mesh(ringGeo, mat);
    m.position.set(pt[0], yLevel, pt[1]);
    m.visible = false;
    group.add(m);
    return {
      mesh: m,
      mat,
      baseX: pt[0],
      baseZ: pt[1],
      phase: (i * 0.37) % 1,
      activeFrac: 0.48 + (i % 3) * 0.06,
      speed: 0.38 + (i % 4) * 0.07,
    };
  });

  return {
    group,
    update(dt, intensity = 1.0) {
      group.visible = intensity > 0.05;
      if (!group.visible) return;
      for (const r of rings) {
        const prev = r.phase;
        r.phase = (r.phase + dt * r.speed * Math.max(0.35, intensity)) % 1;
        if (r.phase < prev) {
          r.mesh.position.x = r.baseX + (nextRand() - 0.5) * 0.85;
          r.mesh.position.z = r.baseZ + (nextRand() - 0.5) * 0.65;
        }
        if (r.phase < r.activeFrac) {
          const t = r.phase / r.activeFrac;
          const ease = 1 - Math.pow(1 - t, 2.2);
          const s = 0.12 + ease * 1.15;
          r.mesh.visible = true;
          r.mesh.scale.set(s, 1, s);
          r.mat.opacity = Math.sin(t * Math.PI) * Math.pow(1 - t, 1.35) * 0.24 * Math.min(1.15, intensity);
        } else {
          r.mesh.visible = false;
          r.mat.opacity = 0;
        }
      }
    },
  };
}

export function createFullscreenRainSystem(THREE, count = 750, span = 24, topY = 15) {
  const positions = new Float32Array(count * 6);
  const speeds = new Float32Array(count);
  const lens = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const x = (noise2D(i * 1.9, 3.3) - 0.5) * span;
    const y = noise2D(i * 4.7, 7.1) * topY;
    const z = (noise2D(i * 8.3, 2.1) - 0.5) * span;
    const len = 0.34 + noise2D(i * 5.9, 6.4) * 0.32;
    speeds[i] = 11.5 + noise2D(i * 3.1, 9.2) * 5.5;
    lens[i] = len;
    const o = i * 6;
    positions[o] = x;
    positions[o + 1] = y;
    positions[o + 2] = z;
    positions[o + 3] = x - 0.06;
    positions[o + 4] = y - len;
    positions[o + 5] = z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0xbdd6f7,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(geo, mat);
  return {
    lines,
    update(dt, intensity = 1.0) {
      lines.visible = intensity > 0.05;
      if (!lines.visible) return;
      mat.opacity = 0.24 * Math.min(1.2, intensity);
      const arr = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const o = i * 6;
        let y = arr[o + 1] - speeds[i] * dt * (0.7 + intensity * 0.45);
        let x = arr[o] - 0.8 * dt;
        if (y < -0.5) {
          y += topY;
          x = (noise2D(i * 2.3 + y, 4.1) - 0.5) * span;
        }
        arr[o] = x;
        arr[o + 1] = y;
        arr[o + 3] = x - 0.06;
        arr[o + 4] = y - lens[i];
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

export function createEaveDripSystem(THREE, emitPoints, opts = {}) {
  const count = emitPoints.length;
  const geo = new THREE.SphereGeometry(opts.radius ?? 0.032, 6, 6);
  const mat = new THREE.MeshBasicMaterial({
    color: opts.color ?? 0xd8ecff,
    transparent: true,
    opacity: 0.72,
  });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const phases = emitPoints.map((_, i) => (i * 0.29) % 1);
  const groundY = opts.groundY ?? 0.02;

  return {
    mesh: inst,
    update(dt, intensity = 1.0) {
      inst.visible = intensity > 0.08;
      if (!inst.visible) return;
      for (let i = 0; i < count; i++) {
        phases[i] = (phases[i] + dt * (0.55 + (i % 3) * 0.14) * Math.max(0.4, intensity)) % 1;
        const p = emitPoints[i];
        const t = phases[i];
        const fallFrac = Math.max(0, (t - 0.28) / 0.72);
        const y = p[1] - fallFrac * fallFrac * (p[1] - groundY);
        dummy.position.set(p[0], y, p[2]);
        const stretch = t < 0.28 ? (0.4 + t * 2.2) : (1.1 + fallFrac * 0.8);
        dummy.scale.set(0.85, stretch, 0.85);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    },
  };
}

export function createPlanarReflector(THREE, parent, opts = {}) {
  const width = opts.width ?? 12.0;
  const depth = opts.depth ?? 10.0;
  const res = Math.min(1024, Math.max(256, opts.resolution ?? 512));
  const yLevel = opts.y ?? 0.015;
  const rt = new THREE.WebGLRenderTarget(res, res, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
  });

  const geo = opts.cornerRadius
    ? (() => {
        const hw = width * 0.5;
        const hd = depth * 0.5;
        const r = Math.min(opts.cornerRadius, Math.min(hw, hd) * 0.45);
        const s = new THREE.Shape();
        s.moveTo(-hw + r, -hd);
        s.lineTo(hw - r, -hd);
        s.quadraticCurveTo(hw, -hd, hw, -hd + r);
        s.lineTo(hw, hd - r);
        s.quadraticCurveTo(hw, hd, hw - r, hd);
        s.lineTo(-hw + r, hd);
        s.quadraticCurveTo(-hw, hd, -hw, hd - r);
        s.lineTo(-hw, -hd + r);
        s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
        const g = new THREE.ShapeGeometry(s, 12);
        g.rotateX(-Math.PI / 2);
        const posAttr = g.attributes.position;
        const uvs = new Float32Array(posAttr.count * 2);
        for (let i = 0; i < posAttr.count; i++) {
          uvs[i * 2] = (posAttr.getX(i) + hw) / width;
          uvs[i * 2 + 1] = 1.0 - (posAttr.getZ(i) + hd) / depth;
        }
        g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        return g;
      })()
    : (() => {
        const g = new THREE.PlaneGeometry(width, depth, 1, 1);
        g.rotateX(-Math.PI / 2);
        return g;
      })();

  const reflectMatrix = new THREE.Matrix4();
  const biasMatrix = new THREE.Matrix4().set(
    0.5, 0.0, 0.0, 0.5,
    0.0, 0.5, 0.0, 0.5,
    0.0, 0.0, 0.5, 0.5,
    0.0, 0.0, 0.0, 1.0
  );

  const uniforms = {
    uReflectMap: { value: rt.texture },
    uBaseMap: { value: opts.baseMap || null },
    uHasBaseMap: { value: opts.baseMap ? 1.0 : 0.0 },
    uBaseColor: { value: new THREE.Color(opts.color ?? 0x161c26) },
    uTint: { value: new THREE.Color(opts.tint ?? 0xe8f2ff) },
    uReflectMatrix: { value: reflectMatrix },
    uReflectivity: { value: opts.reflectivity ?? 0.78 },
    uPuddleContrast: { value: opts.puddleContrast ?? 0.62 },
    uRippleAmp: { value: opts.rippleAmp ?? 0.0055 },
    uOpacity: { value: opts.opacity ?? 1.0 },
    uTime: { value: 0.0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: (opts.opacity ?? 1.0) < 0.999,
    depthWrite: true,
    vertexShader: [
      'uniform mat4 uReflectMatrix;',
      'varying vec2 vUv;',
      'varying vec3 vWorldPos;',
      'varying vec4 vReflectCoord;',
      'void main() {',
      '  vUv = uv;',
      '  vec4 worldPos = modelMatrix * vec4(position, 1.0);',
      '  vWorldPos = worldPos.xyz;',
      '  vReflectCoord = uReflectMatrix * worldPos;',
      '  gl_Position = projectionMatrix * viewMatrix * worldPos;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform sampler2D uReflectMap;',
      'uniform sampler2D uBaseMap;',
      'uniform float uHasBaseMap;',
      'uniform vec3 uBaseColor;',
      'uniform vec3 uTint;',
      'uniform float uReflectivity;',
      'uniform float uPuddleContrast;',
      'uniform float uRippleAmp;',
      'uniform float uOpacity;',
      'uniform float uTime;',
      'varying vec2 vUv;',
      'varying vec3 vWorldPos;',
      'varying vec4 vReflectCoord;',
      'float hash21(vec2 p) {',
      '  p = fract(p * vec2(127.1, 311.7));',
      '  p += dot(p, p + 34.23);',
      '  return fract(p.x * p.y);',
      '}',
      'float vnoise(vec2 p) {',
      '  vec2 i = floor(p);',
      '  vec2 f = fract(p);',
      '  f = f * f * (3.0 - 2.0 * f);',
      '  float a = hash21(i);',
      '  float b = hash21(i + vec2(1.0, 0.0));',
      '  float c = hash21(i + vec2(0.0, 1.0));',
      '  float d = hash21(i + vec2(1.0, 1.0));',
      '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
      '}',
      'float puddleFbm(vec2 p) {',
      '  float v = 0.0;',
      '  v += 0.50 * vnoise(p);',
      '  v += 0.28 * vnoise(p * 2.13 + vec2(3.7, -1.9));',
      '  v += 0.14 * vnoise(p * 4.37 - vec2(2.3, 4.1));',
      '  v += 0.08 * vnoise(p * 8.61 + vec2(1.1, 2.9));',
      '  return v;',
      '}',
      'void main() {',
      '  vec3 baseCol = uBaseColor;',
      '  if (uHasBaseMap > 0.5) {',
      '    baseCol = texture2D(uBaseMap, vUv).rgb;',
      '  }',
      '  float isMirror = 1.0;',
      '  float puddleMask = 1.0;',
      '  float dampFilm = 0.0;',
      '  float grain = (vnoise(vWorldPos.xz * 26.0) - 0.5) * 0.055;',
      '  if (uPuddleContrast > 0.01) {',
      '    isMirror = 0.0;',
      '    vec2 warp = vec2(vnoise(vWorldPos.xz * 0.85), vnoise(vWorldPos.xz * 0.85 + 9.2)) * 0.45;',
      '    float n = puddleFbm(vWorldPos.xz * 0.78 + warp + vec2(1.4, -0.7));',
      '    float nFine = vnoise(vWorldPos.xz * 2.35 - warp * 1.4);',
      '    float field = n * 0.82 + nFine * 0.18;',
      '    float thresh = mix(0.32, 0.50, clamp(uPuddleContrast, 0.0, 1.0));',
      '    puddleMask = smoothstep(thresh, thresh + 0.075, field);',
      '    dampFilm = smoothstep(thresh - 0.13, thresh + 0.02, field) * (1.0 - puddleMask);',
      '  }',
      '  vec2 projUv = vReflectCoord.xy / max(0.0001, vReflectCoord.w);',
      '  float w1 = sin(vWorldPos.x * 13.5 + uTime * 3.4) * cos(vWorldPos.z * 11.8 - uTime * 3.0);',
      '  float w2 = sin((vWorldPos.x * 0.8 - vWorldPos.z * 1.1) * 19.0 + uTime * 4.8);',
      '  vec2 ripple = vec2(w1 + w2 * 0.45, w2 - w1 * 0.45) * uRippleAmp * mix(0.35, 1.0, puddleMask);',
      '  float blurStep = mix(0.014, 0.0014, puddleMask);',
      '  vec2 uvC = clamp(projUv + ripple, vec2(0.004), vec2(0.996));',
      '  vec3 r0 = texture2D(uReflectMap, uvC).rgb;',
      '  vec3 r1 = texture2D(uReflectMap, clamp(uvC + vec2(blurStep, 0.0), vec2(0.004), vec2(0.996))).rgb;',
      '  vec3 r2 = texture2D(uReflectMap, clamp(uvC - vec2(blurStep, 0.0), vec2(0.004), vec2(0.996))).rgb;',
      '  vec3 r3 = texture2D(uReflectMap, clamp(uvC + vec2(0.0, blurStep * 1.35), vec2(0.004), vec2(0.996))).rgb;',
      '  vec3 r4 = texture2D(uReflectMap, clamp(uvC - vec2(0.0, blurStep * 1.35), vec2(0.004), vec2(0.996))).rgb;',
      '  vec3 reflCol = (r0 * 2.2 + r1 + r2 + r3 + r4) / 6.2;',
      '  vec3 viewDir = normalize(cameraPosition - vWorldPos);',
      '  float fresnel = mix(0.56, 1.0, pow(1.0 - clamp(viewDir.y, 0.0, 1.0), 1.75));',
      '  float paintLuma = dot(baseCol, vec3(0.3, 0.59, 0.11));',
      '  float stripeMask = smoothstep(0.45, 0.72, paintLuma) * (1.0 - isMirror);',
      '  vec3 dryRoad = baseCol + vec3(grain * 0.85, grain * 0.92, grain * 1.08);',
      '  vec3 dampRoad = dryRoad * mix(1.0, 0.74, dampFilm * 0.72 + puddleMask * 0.30);',
      '  float dampSheen = (0.18 + dampFilm * 0.24) * uReflectivity * (1.0 - stripeMask * 0.45);',
      '  float puddleWeight = clamp(uReflectivity * fresnel * (1.0 - stripeMask * 0.36), 0.0, 0.95);',
      '  vec3 nonPuddleCol = dampRoad + reflCol * uTint * dampSheen;',
      '  vec3 puddleCol = mix(dampRoad * 0.46, dampRoad * 0.82, stripeMask) + reflCol * uTint * (puddleWeight * 1.36) + vec3(0.035, 0.055, 0.09) * dampFilm;',
      '  vec3 outCol = mix(nonPuddleCol, puddleCol, puddleMask);',
      '  gl_FragColor = vec4(outCol, uOpacity);',
      '}',
    ].join('\n'),
  });

  const mesh = new THREE.Mesh(geo, material);
  const pos = opts.pos || [0, yLevel, 0];
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.receiveShadow = true;

  const virtualCam = new THREE.PerspectiveCamera(30, 1, 0.1, 180);
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -pos[1] + 0.03);
  const worldPosVec = new THREE.Vector3();
  const camDir = new THREE.Vector3();
  const lookPt = new THREE.Vector3();

  const ctrl = {
    mesh,
    material,
    rt,
    setReflectivity(v) { uniforms.uReflectivity.value = v; },
    setRippleAmp(v) { uniforms.uRippleAmp.value = v; },
    setBaseMap(tex) {
      uniforms.uBaseMap.value = tex;
      uniforms.uHasBaseMap.value = tex ? 1.0 : 0.0;
    },
    renderPass(renderer, scene, mainCam, time) {
      if (!mesh.visible) return;
      uniforms.uTime.value = time;
      mesh.getWorldPosition(worldPosVec);
      const py = worldPosVec.y;

      virtualCam.fov = mainCam.fov;
      virtualCam.aspect = mainCam.aspect;
      virtualCam.near = mainCam.near;
      virtualCam.far = mainCam.far;
      virtualCam.updateProjectionMatrix();

      virtualCam.position.set(mainCam.position.x, 2 * py - mainCam.position.y, mainCam.position.z);
      mainCam.getWorldDirection(camDir);
      lookPt.copy(mainCam.position).addScaledVector(camDir, 12.0);
      virtualCam.up.set(0, 1, 0);
      virtualCam.lookAt(lookPt.x, 2 * py - lookPt.y, lookPt.z);
      virtualCam.updateMatrixWorld(true);
      virtualCam.matrixWorldInverse.copy(virtualCam.matrixWorld).invert();

      reflectMatrix.copy(biasMatrix).multiply(virtualCam.projectionMatrix).multiply(virtualCam.matrixWorldInverse);

      clipPlane.setComponents(0, 1, 0, -(py - 0.03));
      const prevTarget = renderer.getRenderTarget();
      const prevClipEnabled = renderer.localClippingEnabled;
      const prevPlanes = renderer.clippingPlanes;
      const prevShadowAuto = renderer.shadowMap.autoUpdate;

      mesh.visible = false;
      renderer.localClippingEnabled = true;
      renderer.clippingPlanes = [clipPlane];
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rt);
      renderer.clear(true, true, false);
      renderer.render(scene, virtualCam);

      renderer.setRenderTarget(prevTarget);
      renderer.clippingPlanes = prevPlanes;
      renderer.localClippingEnabled = prevClipEnabled;
      renderer.shadowMap.autoUpdate = prevShadowAuto;
      mesh.visible = true;
    },
    dispose() {
      rt.dispose();
    },
  };

  mesh.userData.isPlanarReflector = true;
  mesh.userData._reflectorCtrl = ctrl;
  parent.add(mesh);
  return ctrl;
}

export function createCutawayRoomShell(THREE, parent, opts = {}) {
  const group = new THREE.Group();
  const width = opts.width ?? 8.8;
  const depth = opts.depth ?? 7.8;
  const wallH = opts.wallHeight ?? 4.2;
  const wallT = opts.wallThickness ?? 0.28;
  const yFloor = opts.yFloor ?? 0.06;

  createDioramaPlinth(THREE, group, {
    shape: 'rounded-rect',
    width: width + wallT * 2 + 0.45,
    depth: depth + wallT * 2 + 0.45,
    height: opts.plinthHeight ?? 0.62,
    cornerRadius: 0.36,
    yTop: 0,
    baseColor: opts.plinthColor ?? 0x191614,
    trimColor: opts.plinthTrimColor ?? 0xc89a54,
  });

  const floorTex = opts.floorTexture || makeCanvasTexture(THREE, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = opts.floorBaseHex || '#5a3b26';
    ctx.fillRect(0, 0, w, h);
    const plankH = 32;
    const plankW = 128;
    for (let row = 0; row < h / plankH; row++) {
      const y = row * plankH;
      const shift = (row % 2) * 64;
      for (let col = -1; col <= w / plankW; col++) {
        const x = col * plankW + shift;
        const v = ((row * 17 + col * 31) & 15) - 7;
        ctx.fillStyle = `rgb(${92 + v * 2}, ${60 + v}, ${38 + v})`;
        ctx.fillRect(x + 1, y + 1, plankW - 2, plankH - 2);
        ctx.fillStyle = 'rgba(255,220,180,0.05)';
        ctx.fillRect(x + 2, y + 2, plankW - 4, 4);
      }
    }
  });
  const floorMat = createCraftMaterial(THREE, {
    map: floorTex,
    roughness: opts.floorRoughness ?? 0.46,
    metalness: 0.06,
  });
  addBox(THREE, group, width + wallT, yFloor, depth + wallT, floorMat, [-wallT * 0.5, yFloor * 0.5, -wallT * 0.5], { edges: true });

  const wallMat = opts.wallMaterial || createCraftMaterial(THREE, {
    color: opts.wallColor ?? 0xe8dfd1,
    roughness: 0.82,
    metalness: 0.02,
  });
  const extWallMat = createCraftMaterial(THREE, {
    color: opts.exteriorColor ?? 0x2c2826,
    roughness: 0.78,
    metalness: 0.05,
  });
  const trimMat = opts.trimMaterial || createCraftMaterial(THREE, {
    color: opts.trimColor ?? 0x3b2618,
    roughness: 0.52,
    metalness: 0.08,
  });
  const wainscotMat = createCraftMaterial(THREE, {
    color: opts.wainscotColor ?? 0x4a3121,
    roughness: 0.58,
    metalness: 0.06,
  });

  const windows = Array.isArray(opts.windows) ? opts.windows : [];
  const backWins = windows.filter((w) => (w.wall || 'back') === 'back');
  const leftWins = windows.filter((w) => w.wall === 'left');
  const windowPanes = [];

  const buildWallWithOpenings = (spanLen, wins, isLeft) => {
    const shape = new THREE.Shape();
    const hw = spanLen * 0.5;
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, wallH);
    shape.lineTo(-hw, wallH);
    shape.closePath();

    for (const win of wins) {
      const ox = win.offset ?? 0;
      const wy = win.y ?? 2.1;
      const ww = win.width ?? 2.0;
      const wh = win.height ?? 1.65;
      const hole = new THREE.Path();
      hole.moveTo(ox - ww * 0.5, wy - wh * 0.5);
      hole.lineTo(ox + ww * 0.5, wy - wh * 0.5);
      hole.lineTo(ox + ww * 0.5, wy + wh * 0.5);
      hole.lineTo(ox - ww * 0.5, wy + wh * 0.5);
      hole.closePath();
      shape.holes.push(hole);
    }

    const geo = new THREE.ExtrudeGeometry(shape, { depth: wallT, bevelEnabled: false });
    geo.translate(0, 0, -wallT * 0.5);
    const mesh = new THREE.Mesh(geo, [wallMat, extWallMat]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    addSubtleEdges(THREE, mesh, 0x16110e, 0.22, 26);

    const holder = new THREE.Group();
    holder.add(mesh);

    for (const win of wins) {
      const ox = win.offset ?? 0;
      const wy = win.y ?? 2.1;
      const ww = win.width ?? 2.0;
      const wh = win.height ?? 1.65;
      addBox(THREE, holder, ww + 0.16, 0.09, wallT + 0.10, trimMat, [ox, wy + wh * 0.5 + 0.04, 0.02]);
      addBox(THREE, holder, ww + 0.22, 0.09, wallT + 0.16, trimMat, [ox, wy - wh * 0.5 - 0.04, 0.05]);
      addBox(THREE, holder, 0.08, wh, wallT + 0.08, trimMat, [ox - ww * 0.5 - 0.04, wy, 0.01]);
      addBox(THREE, holder, 0.08, wh, wallT + 0.08, trimMat, [ox + ww * 0.5 + 0.04, wy, 0.01]);
      addBox(THREE, holder, 0.045, wh, 0.06, trimMat, [ox, wy, 0.02], { castShadow: false });
      addBox(THREE, holder, ww, 0.045, 0.06, trimMat, [ox, wy + 0.12, 0.02], { castShadow: false });

      const vistaMat = createCraftMaterial(THREE, {
        color: win.glowColor ?? 0x294b7a,
        emissive: win.glowColor ?? 0x294b7a,
        emissiveIntensity: win.glowIntensity ?? 1.15,
        roughness: 0.3,
      });
      const vista = addBox(THREE, holder, ww - 0.04, wh - 0.04, 0.03, vistaMat, [ox, wy, -wallT * 0.38], { castShadow: false });
      windowPanes.push(vistaMat);

      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xdff0ff,
        roughness: 0.08,
        metalness: 0.15,
        transparent: true,
        opacity: 0.24,
      });
      addBox(THREE, holder, ww - 0.04, wh - 0.04, 0.02, glassMat, [ox, wy, 0.01], { castShadow: false });

      if (win.blinds !== false) {
        const slats = Math.max(4, Math.floor((wh * 0.58) / 0.085));
        const blindMat = createCraftMaterial(THREE, { color: 0xc9a679, roughness: 0.55 });
        for (let s = 0; s < slats; s++) {
          const sy = wy + wh * 0.46 - s * 0.085;
          addBox(THREE, holder, ww - 0.12, 0.018, 0.055, blindMat, [ox, sy, 0.07], {
            rot: [0.38, 0, 0],
            castShadow: true,
          });
        }
      }
      vista.userData.isVista = true;
    }

    if (isLeft) {
      holder.rotation.y = Math.PI * 0.5;
      holder.position.set(-width * 0.5 - wallT * 0.5, yFloor, 0);
    } else {
      holder.position.set(-wallT * 0.5, yFloor, -depth * 0.5 - wallT * 0.5);
    }
    group.add(holder);
  };

  buildWallWithOpenings(width + wallT, backWins, false);
  buildWallWithOpenings(depth, leftWins, true);

  addBox(THREE, group, width + wallT * 1.1, 0.10, wallT + 0.08, trimMat, [-wallT * 0.5, yFloor + wallH + 0.05, -depth * 0.5 - wallT * 0.5]);
  addBox(THREE, group, wallT + 0.08, 0.10, depth + 0.05, trimMat, [-width * 0.5 - wallT * 0.5, yFloor + wallH + 0.05, 0]);

  if (opts.wainscot !== false) {
    const wh = opts.wainscotHeight ?? 1.05;
    addBox(THREE, group, width - 0.02, wh, 0.04, wainscotMat, [0, yFloor + wh * 0.5, -depth * 0.5 + 0.02], { castShadow: false });
    addBox(THREE, group, 0.04, wh, depth - 0.02, wainscotMat, [-width * 0.5 + 0.02, yFloor + wh * 0.5, 0], { castShadow: false });
    addBox(THREE, group, width, 0.07, 0.065, trimMat, [0, yFloor + wh + 0.02, -depth * 0.5 + 0.03], { castShadow: false });
    addBox(THREE, group, 0.065, 0.07, depth, trimMat, [-width * 0.5 + 0.03, yFloor + wh + 0.02, 0], { castShadow: false });
  }
  addBox(THREE, group, width, 0.11, 0.055, trimMat, [0, yFloor + 0.055, -depth * 0.5 + 0.028], { castShadow: false });
  addBox(THREE, group, 0.055, 0.11, depth, trimMat, [-width * 0.5 + 0.028, yFloor + 0.055, 0], { castShadow: false });

  group.userData.windowPanes = windowPanes;
  parent.add(group);
  return group;
}

export function addDisplayRack(THREE, parent, opts = {}) {
  const group = new THREE.Group();
  const variant = opts.variant || 'store-gondola';
  const width = opts.width ?? 2.2;
  const height = opts.height ?? 1.85;
  const depth = opts.depth ?? 0.52;
  const tiers = Math.max(2, opts.tiers ?? 4);
  const seed = opts.seed ?? 19.7;

  const frameMat = opts.frameMaterial || createCraftMaterial(THREE, {
    color: opts.frameColor ?? (variant === 'bookshelf' ? 0x3f291b : 0xdde3ec),
    roughness: variant === 'bookshelf' ? 0.58 : 0.38,
    metalness: variant === 'bookshelf' ? 0.06 : 0.25,
  });
  const backMat = createCraftMaterial(THREE, {
    color: opts.backColor ?? (variant === 'bookshelf' ? 0x2b1b11 : 0xf4f6fa),
    roughness: 0.65,
  });

  addBox(THREE, group, 0.06, height, depth, frameMat, [-width * 0.5 + 0.03, height * 0.5, 0], { edges: true });
  addBox(THREE, group, 0.06, height, depth, frameMat, [width * 0.5 - 0.03, height * 0.5, 0], { edges: true });
  if (opts.openBack !== true) {
    addBox(THREE, group, width - 0.04, height - 0.04, 0.045, backMat, [0, height * 0.5, -depth * 0.5 + 0.025]);
  }
  addBox(THREE, group, width + 0.04, 0.08, depth + 0.04, frameMat, [0, height - 0.04, 0], { edges: true });
  addBox(THREE, group, width, 0.10, depth, frameMat, [0, 0.05, 0]);

  const stripMat = opts.lit !== false ? createCraftMaterial(THREE, {
    color: 0xfff3d1,
    emissive: opts.lightColor ?? 0xffd996,
    emissiveIntensity: opts.lightIntensity ?? 1.25,
    roughness: 0.3,
  }) : null;

  const usableH = height - 0.24;
  const tierYList = [];
  for (let t = 0; t < tiers; t++) {
    const sy = 0.12 + (t / tiers) * usableH;
    tierYList.push(sy);
    addBox(THREE, group, width - 0.08, 0.045, depth - 0.04, frameMat, [0, sy, 0.01]);
    if (stripMat) {
      addBox(THREE, group, width - 0.14, 0.02, 0.03, stripMat, [0, sy + (usableH / tiers) - 0.04, depth * 0.36], { castShadow: false });
    }
  }

  const palette = opts.palette || (variant === 'bookshelf'
    ? [0x8c2f27, 0x284b63, 0x3d5a45, 0xc28d38, 0x5e3c58, 0xd8c7a8, 0x22303f, 0xa84a32]
    : [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0xff924c, 0xf7f9fc, 0x52b788, 0x6a4c93]);

  const itemsPerTier = Math.max(5, Math.floor((width - 0.2) / (variant === 'bookshelf' ? 0.085 : 0.135)));
  const totalMax = tiers * itemsPerTier;
  const unitGeo = variant === 'bar-back'
    ? new THREE.CylinderGeometry(0.042, 0.046, 1, 10)
    : new THREE.BoxGeometry(1, 1, 1);
  const itemMat = createCraftMaterial(THREE, {
    color: 0xffffff,
    roughness: variant === 'bookshelf' ? 0.62 : 0.28,
    metalness: variant === 'bar-back' ? 0.25 : 0.08,
    emissive: variant === 'store-gondola' ? 0x2a2218 : 0x000000,
    emissiveIntensity: variant === 'store-gondola' ? 0.32 : 0.0,
  });

  const inst = new THREE.InstancedMesh(unitGeo, itemMat, totalMax);
  inst.castShadow = false;
  inst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let count = 0;
  const slotStep = (width - 0.20) / itemsPerTier;
  const tierClearH = (usableH / tiers) - 0.08;

  for (let t = 0; t < tiers; t++) {
    const baseY = tierYList[t] + 0.025;
    for (let i = 0; i < itemsPerTier; i++) {
      const r1 = noise2D(i * 1.7 + seed, t * 2.3 + seed);
      const r2 = noise2D(i * 3.1 - seed, t * 1.9 + 5.1);
      if (r1 < 0.09) continue;
      const x = -width * 0.5 + 0.12 + (i + 0.5) * slotStep;
      const ih = tierClearH * (variant === 'bookshelf' ? (0.62 + r2 * 0.32) : (0.48 + r2 * 0.36));
      const iw = variant === 'bookshelf' ? slotStep * (0.76 + r1 * 0.22) : (variant === 'bar-back' ? 1.0 : slotStep * 0.80);
      const idp = variant === 'bookshelf' ? depth * (0.62 + r1 * 0.16) : (variant === 'bar-back' ? 1.0 : depth * 0.56);
      dummy.position.set(x, baseY + ih * 0.5, (r1 - 0.5) * 0.04 + 0.03);
      const tilt = (variant === 'bookshelf' && r1 > 0.86) ? (r2 - 0.5) * 0.22 : 0;
      dummy.rotation.set(0, (r2 - 0.5) * 0.08, tilt);
      dummy.scale.set(iw, ih, idp);
      dummy.updateMatrix();
      inst.setMatrixAt(count, dummy.matrix);
      col.setHex(palette[(i * 3 + t * 5 + Math.floor(r2 * 8)) % palette.length]);
      inst.setColorAt(count, col);
      count++;
    }
  }
  inst.count = count;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  group.add(inst);

  group.userData.stripMat = stripMat;
  const pos = opts.pos || [0, 0, 0];
  group.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) group.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  parent.add(group);
  return group;
}

export class ToonOrbitController {
  constructor(THREE, camera, domElement, opts = {}) {
    this.THREE = THREE;
    this.camera = camera;
    this.domElement = domElement;
    this.target = new THREE.Vector3(...(opts.target || [0, 1.4, 0]));
    this.targetGoal = this.target.clone();
    this.theta = opts.theta ?? 0.62;
    this.thetaGoal = this.theta;
    this.phi = opts.phi ?? 1.02;
    this.phiGoal = this.phi;
    this.radius = opts.radius ?? 21.0;
    this.radiusGoal = this.radius;
    this.minRadius = opts.minRadius ?? 6.0;
    this.maxRadius = opts.maxRadius ?? 42.0;
    this.minPhi = opts.minPhi ?? 0.32;
    this.maxPhi = opts.maxPhi ?? 1.46;
    this.damping = opts.damping ?? 0.14;
    this.rotateSpeed = opts.rotateSpeed ?? 0.0056;
    this.panSpeed = opts.panSpeed ?? 0.0014;
    this.zoomFactor = opts.zoomFactor ?? 0.0014;
    this.autoRotate = Boolean(opts.autoRotate);
    this.autoRotateSpeed = opts.autoRotateSpeed ?? 0.28;

    this._dragging = false;
    this._mode = 'orbit';
    this._lastX = 0;
    this._lastY = 0;

    this._onPointerDown = (e) => {
      if (e.button === 2 || e.shiftKey) this._mode = 'pan';
      else if (e.button === 0) this._mode = 'orbit';
      else return;
      this._dragging = true;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
      domElement.setPointerCapture?.(e.pointerId);
      domElement.style.cursor = 'grabbing';
    };

    this._onPointerMove = (e) => {
      if (!this._dragging) return;
      const dx = e.clientX - this._lastX;
      const dy = e.clientY - this._lastY;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
      if (this._mode === 'orbit') {
        this.thetaGoal -= dx * this.rotateSpeed;
        this.phiGoal = Math.max(this.minPhi, Math.min(this.maxPhi, this.phiGoal - dy * this.rotateSpeed));
      } else {
        const panScale = this.radius * this.panSpeed;
        const right = new THREE.Vector3(Math.cos(this.theta), 0, -Math.sin(this.theta));
        const forward = new THREE.Vector3(-Math.sin(this.theta), 0, -Math.cos(this.theta));
        this.targetGoal.addScaledVector(right, -dx * panScale);
        this.targetGoal.addScaledVector(forward, dy * panScale);
        this.targetGoal.x = Math.max(-7, Math.min(7, this.targetGoal.x));
        this.targetGoal.z = Math.max(-7, Math.min(7, this.targetGoal.z));
      }
    };

    this._onPointerUp = () => {
      this._dragging = false;
      domElement.style.cursor = 'grab';
    };

    this._onWheel = (e) => {
      e.preventDefault();
      const delta = Math.max(-180, Math.min(180, e.deltaY));
      const scale = Math.exp(delta * this.zoomFactor);
      this.radiusGoal = Math.max(this.minRadius, Math.min(this.maxRadius, this.radiusGoal * scale));
    };

    this._onContext = (e) => e.preventDefault();

    domElement.style.cursor = 'grab';
    domElement.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    domElement.addEventListener('wheel', this._onWheel, { passive: false });
    domElement.addEventListener('contextmenu', this._onContext);
    this.syncImmediate();
  }

  setImmediate(theta, phi, radius, targetArr) {
    this.theta = this.thetaGoal = theta;
    this.phi = this.phiGoal = Math.max(this.minPhi, Math.min(this.maxPhi, phi));
    this.radius = this.radiusGoal = Math.max(this.minRadius, Math.min(this.maxRadius, radius));
    if (targetArr) {
      this.target.set(targetArr[0], targetArr[1], targetArr[2]);
      this.targetGoal.copy(this.target);
    }
    this.syncImmediate();
  }

  fitToViewport(aspect, fovDeg, baseRadius) {
    const fovRad = (fovDeg * Math.PI) / 180;
    const minAspect = Math.min(aspect, 1.15);
    const scale = Math.max(1.0, (1.15 / Math.max(0.65, minAspect)) * (Math.tan((30 * Math.PI) / 360) / Math.tan(fovRad * 0.5)));
    this.radiusGoal = Math.max(this.minRadius, Math.min(this.maxRadius, baseRadius * scale));
    this.radius = this.radiusGoal;
    this.syncImmediate();
  }

  applyScrollProgress(progress, opts = {}) {
    const p = Math.max(0, Math.min(1, progress));
    const startTheta = opts.startTheta ?? 0.62;
    const endTheta = opts.endTheta ?? (startTheta + Math.PI * 1.15);
    const startPhi = opts.startPhi ?? 1.02;
    const endPhi = opts.endPhi ?? 0.88;
    const startRadius = opts.startRadius ?? 21.0;
    const endRadius = opts.endRadius ?? 16.5;
    this.thetaGoal = startTheta + (endTheta - startTheta) * p;
    this.phiGoal = startPhi + (endPhi - startPhi) * p;
    this.radiusGoal = startRadius + (endRadius - startRadius) * p;
  }

  syncImmediate() {
    const sinPhi = Math.sin(this.phi);
    this.camera.position.set(
      this.target.x + this.radius * sinPhi * Math.sin(this.theta),
      this.target.y + this.radius * Math.cos(this.phi),
      this.target.z + this.radius * sinPhi * Math.cos(this.theta)
    );
    this.camera.lookAt(this.target);
  }

  update(dt = 0.016) {
    if (this.autoRotate && !this._dragging) {
      this.thetaGoal += dt * this.autoRotateSpeed;
    }
    const k = 1 - Math.pow(1 - this.damping, Math.max(0.5, dt * 60));
    this.theta += (this.thetaGoal - this.theta) * k;
    this.phi += (this.phiGoal - this.phi) * k;
    this.radius += (this.radiusGoal - this.radius) * k;
    this.target.lerp(this.targetGoal, k);
    this.syncImmediate();
  }

  dispose() {
    this.domElement.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.domElement.removeEventListener('wheel', this._onWheel);
    this.domElement.removeEventListener('contextmenu', this._onContext);
  }
}

export class Diorama3DHost {
  constructor(THREE, container, rawDef) {
    const cam = (rawDef && rawDef.camera) || {};
    const initParams = { ...(rawDef.defaultDna || {}) };
    if (rawDef && rawDef.params) {
      for (const [k, spec] of Object.entries(rawDef.params)) {
        if (spec && typeof spec === 'object' && 'default' in spec) initParams[k] = spec.default;
      }
    }
    const def = {
      ...rawDef,
      bgHex: cam.background || rawDef.bgHex || '#0b1324',
      fov: cam.fov ?? rawDef.fov ?? 30,
      exposure: cam.exposure ?? rawDef.exposure ?? 1.22,
      fogDensity: cam.fog ?? rawDef.fogDensity ?? 0.0082,
      cameraTarget: cam.target || rawDef.cameraTarget || [0, 1.4, 0],
      defaultTheta: cam.yaw ?? rawDef.defaultTheta ?? 0.62,
      defaultPhi: cam.pitch ?? rawDef.defaultPhi ?? 1.02,
      defaultRadius: cam.distance ?? rawDef.defaultRadius ?? 21.5,
      minRadius: cam.minDistance ?? rawDef.minRadius ?? 6.2,
      maxRadius: cam.maxDistance ?? rawDef.maxRadius ?? 40.0,
    };
    this.THREE = THREE;
    this.container = container;
    this.def = def;
    this.state = def.defaultState || Object.keys(def.states || {})[0] || 'default';
    this.dna = initParams;
    this._skyCache = new Map();
    this.renderMode = 'craft-pbr';
    this.lensId = 'diorama-30';
    this.showEdges = true;
    this.reducedMotion = false;
    this.time = 0;
    this.paused = false;
    this._disposed = false;

    this.scene = new THREE.Scene();
    this.scene.background = createSkyBackdropTexture(THREE, '#0d1629', '#1c3154', '#080d18');
    this.scene.fog = new THREE.FogExp2(def.skyColor || 0x101a2e, def.fogDensity ?? 0.0085);

    const w = Math.max(320, container.clientWidth || 960);
    const h = Math.max(240, container.clientHeight || 640);
    this.camera = new THREE.PerspectiveCamera(def.fov || 30, w / h, 0.1, 180);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'default',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(w, h);
    if (THREE.SRGBColorSpace) this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = def.exposure || 1.22;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this._envRT = createBoxEnvironmentMap(THREE, this.renderer);
    if (this._envRT) {
      this.scene.environment = this._envRT.texture;
    }
    this._clayMaterial = new THREE.MeshStandardMaterial({
      color: 0xd8dee9,
      roughness: 0.66,
      metalness: 0.05,
    });

    container.innerHTML = '';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.gridHelper = new THREE.GridHelper(18, 18, 0x6ea8fe, 0x26354f);
    this.gridHelper.position.y = def.gridY ?? -0.68;
    this.gridHelper.visible = false;
    this.scene.add(this.gridHelper);

    this.orbit = new ToonOrbitController(THREE, this.camera, this.renderer.domElement, {
      target: def.cameraTarget || [0, 1.4, 0],
      theta: def.defaultTheta ?? 0.62,
      phi: def.defaultPhi ?? 1.02,
      radius: def.defaultRadius ?? 21.5,
      minRadius: def.minRadius ?? 6.2,
      maxRadius: def.maxRadius ?? 40.0,
    });
    this.orbit.fitToViewport(w / h, this.camera.fov, def.defaultRadius ?? 21.5);

    this.api = {
      noise2D,
      fbm2D,
      makeCanvasTexture,
      createSkyBackdropTexture,
      createCraftMaterial,
      addSubtleEdges,
      addBox,
      addCylinder,
      addLatheArtifact,
      addHangingWire,
      createLightGlowSprite,
      createStageLightingRig,
      createDioramaPlinth,
      sculptTerrainBlock,
      addSweptRoof,
      addArchPortal,
      addShojiWindow,
      addPaperLantern,
      addInstancedMasonryPath,
      addFoliageTree,
      createAnimatedWaterRibbon,
      createAtmosphericParticles,
      createRippleOverlaySystem,
      createFullscreenRainSystem,
      createEaveDripSystem,
      createPlanarReflector,
      createCutawayRoomShell,
      addDisplayRack,
    };

    const getSky = (topHex, midHex, botHex) => {
      const key = `${topHex}|${midHex}|${botHex}`;
      let tex = this._skyCache.get(key);
      if (!tex) {
        tex = createSkyBackdropTexture(THREE, topHex, midHex, botHex);
        this._skyCache.set(key, tex);
      }
      return tex;
    };
    this._getCachedSky = getSky;
    this.rig = def.setup
      ? def.setup({ THREE, scene: this.scene, api: this.api, params: this.dna, setSky: (a, b, c) => { this.scene.background = getSky(a, b, c); } })
      : def.buildScene(THREE, this.scene, this.api, this.dna);

    this._ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => this.resize()) : null;
    if (this._ro) this._ro.observe(container);
    this._scrollUnbind = null;
  }

  get canvas() {
    return this.renderer.domElement;
  }

  setState(next) {
    if (this.def.states && this.def.states[next]) this.state = next;
  }

  setDna(patch) {
    Object.assign(this.dna, patch);
  }

  setRenderMode(modeId) {
    this.renderMode = modeId;
    this.scene.overrideMaterial = null;
    if (modeId === 'noir-rain') {
      this.scene.environment = null;
      this.renderer.toneMappingExposure = 0.92;
    } else if (modeId === 'anime-cel') {
      this.scene.environment = this._envRT ? this._envRT.texture : null;
      this.renderer.toneMappingExposure = 1.36;
    } else {
      this.scene.environment = this._envRT ? this._envRT.texture : null;
      this.renderer.toneMappingExposure = this.def.exposure || 1.22;
    }
    this.scene.traverse((obj) => {
      if (obj.userData && obj.userData.isEdgeLine && obj.material) {
        obj.visible = this.showEdges;
        obj.material.opacity = modeId === 'anime-cel' ? 0.52 : (modeId === 'noir-rain' ? 0.42 : 0.20);
      }
    });
  }

  setLensPreset(lensId) {
    const preset = LENS_3D_PRESETS.find((p) => p.id === lensId) || LENS_3D_PRESETS[0];
    this.lensId = preset.id;
    this.camera.fov = preset.fov;
    this.camera.updateProjectionMatrix();
    const w = Math.max(320, this.container.clientWidth || 960);
    const h = Math.max(240, this.container.clientHeight || 640);
    this.orbit.fitToViewport(w / h, preset.fov, (this.def.defaultRadius ?? 21.5) * preset.radiusMul);
  }

  setGridVisible(v) {
    this.gridHelper.visible = Boolean(v);
  }

  setEdgesVisible(v) {
    this.showEdges = Boolean(v);
    this.scene.traverse((obj) => {
      if (obj.userData && obj.userData.isEdgeLine) obj.visible = this.showEdges;
    });
  }

  setReducedMotion(v) {
    this.reducedMotion = Boolean(v);
  }

  bindScrollProgress(scrollEl, opts = {}) {
    if (this._scrollUnbind) this._scrollUnbind();
    const el = scrollEl || window;
    const onScroll = () => {
      const maxScroll = el === window
        ? Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
        : Math.max(1, el.scrollHeight - el.clientHeight);
      const cur = el === window ? window.scrollY : el.scrollTop;
      this.orbit.applyScrollProgress(cur / maxScroll, opts);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    this._scrollUnbind = () => el.removeEventListener('scroll', onScroll);
    return this._scrollUnbind;
  }

  resetCamera() {
    const preset = LENS_3D_PRESETS.find((p) => p.id === this.lensId) || LENS_3D_PRESETS[0];
    const w = Math.max(320, this.container.clientWidth || 960);
    const h = Math.max(240, this.container.clientHeight || 640);
    this.orbit.setImmediate(
      this.def.defaultTheta ?? 0.62,
      this.def.defaultPhi ?? 1.02,
      (this.def.defaultRadius ?? 21.5) * preset.radiusMul,
      this.def.cameraTarget || [0, 1.4, 0]
    );
    this.orbit.fitToViewport(w / h, preset.fov, (this.def.defaultRadius ?? 21.5) * preset.radiusMul);
  }

  resize() {
    if (!this.renderer || !this.container) return;
    const w = Math.max(240, this.container.clientWidth || 640);
    const h = Math.max(240, this.container.clientHeight || 480);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    if (this.scene && this.camera) {
      if (this.rig) {
        const refls = this.rig.reflectors || (this.rig.roadReflector ? [this.rig.roadReflector] : (this.rig.waterReflector ? [this.rig.waterReflector] : []));
        for (let i = 0; i < refls.length; i++) {
          if (refls[i] && typeof refls[i].renderPass === 'function') {
            refls[i].renderPass(this.renderer, this.scene, this.camera, this.time);
          }
        }
      }
      this.renderer.render(this.scene, this.camera);
    }
  }

  step(dt) {
    if (this._disposed) return;
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const effDt = this.paused ? 0 : (this.reducedMotion ? safeDt * 0.25 : safeDt);
    this.time += effDt;
    const skyFn = (_, a, b, c) => this._getCachedSky(a, b, c);
    if (this.def.update) {
      this.def.update({
        rig: this.rig,
        dt: effDt,
        time: this.time,
        state: this.state,
        params: this.dna,
        scene: this.scene,
        THREE: this.THREE,
        setSky: (a, b, c) => { this.scene.background = this._getCachedSky(a, b, c); },
      });
    } else if (this.def.updateScene) {
      this.def.updateScene(this.rig, effDt, this.time, this.state, this.dna, this.scene, skyFn, this.THREE);
    }
    this.orbit.update(safeDt);
    if (!this.scene.overrideMaterial) {
      this.scene.traverse((obj) => {
        if (obj.userData && obj.userData.isPlanarReflector && obj.userData._reflectorCtrl) {
          obj.userData._reflectorCtrl.renderPass(this.renderer, this.scene, this.camera, this.time);
        }
      });
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this.orbit.dispose();
    if (this._ro) this._ro.disconnect();
    if (this._scrollUnbind) this._scrollUnbind();
    this.scene.overrideMaterial = null;
    this.scene.environment = null;
    if (this._clayMaterial) this._clayMaterial.dispose();
    if (this._envRT) this._envRT.dispose();
    this.scene.traverse((obj) => {
      if (obj.userData && obj.userData.isPlanarReflector && obj.userData._reflectorCtrl) {
        obj.userData._reflectorCtrl.dispose();
      }
      if (obj.geometry && obj.geometry.dispose) obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
      for (const m of mats) {
        if (!m) continue;
        for (const k of ['map', 'emissiveMap', 'roughnessMap', 'bumpMap', 'normalMap', 'alphaMap']) {
          if (m[k] && m[k].dispose) m[k].dispose();
        }
        if (m.dispose) m.dispose();
      }
    });
    if (this._skyCache) {
      for (const tex of this._skyCache.values()) {
        if (tex && tex.dispose) tex.dispose();
      }
      this._skyCache.clear();
    }
    if (this.scene.background && this.scene.background.dispose) this.scene.background.dispose();
    try {
      const gl = this.renderer.getContext();
      this.renderer.dispose();
      if (gl) {
        const ext = gl.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
      }
    } catch (_) {}
    if (this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
