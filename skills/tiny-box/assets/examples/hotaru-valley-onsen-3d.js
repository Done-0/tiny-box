export function createHotaruValleyOnsen3DDefinition() {
  return {
    id: 'hotaru-valley-onsen-3d',
    title: 'HOTARU VALLEY ONSEN 3D',
    dimension: '3d',
    archetype: 'world',
    camera: {
      fov: 28,
      target: [-0.1, 1.65, 0.1],
      yaw: 0.64,
      pitch: 1.05,
      distance: 21.2,
      minDistance: 7.2,
      maxDistance: 36.0,
      exposure: 1.24,
      fog: 0.0082,
      background: '#0b1524',
    },
    states: {
      firefly_night: { label: 'Firefly Autumn Night', note: 'Mirror hot spring, glowing shoji & drifting fireflies' },
      misty_dawn: { label: 'Cedar Dawn Mist', note: 'Soft mountain morning light with rising mineral steam' },
      snow_onsen: { label: 'Winter Yukimi Bath', note: 'Crisp blue snowlight contrasting warm timber lanterns' },
    },
    params: {
      lanternGlow: { label: 'Shoji & Lantern Warmth', type: 'range', default: 1.1, min: 0.3, max: 1.8, step: 0.05 },
      waterMirror: { label: 'Spring Mirror & Steam', type: 'range', default: 0.82, min: 0.15, max: 1.0, step: 0.05 },
      fireflyDensity: { label: 'Fireflies & Breeze', type: 'range', default: 1.0, min: 0.0, max: 1.6, step: 0.05 },
      foliageTint: { label: 'Maple Canopy Hue', type: 'color', default: '#d94e34' },
    },

    setup({ THREE, scene, api, params }) {
      const root = new THREE.Group();
      scene.add(root);

      const lights = api.createStageLightingRig(THREE, scene, {
        skyColor: 0x7aa4e6,
        groundColor: 0x151e29,
        hemiIntensity: 0.84,
        keyColor: 0xd0e2ff,
        keyIntensity: 1.22,
        keyPos: [9.5, 14.5, 9.0],
        rimColor: 0x6798e0,
        rimIntensity: 0.65,
        rimPos: [-10.0, 9.5, -9.5],
        spots: [
          { color: 0xffa952, intensity: 9.2, distance: 12.5, angle: Math.PI * 0.42, penumbra: 0.72, pos: [-0.8, 3.4, 0.8], target: [0.4, 0.2, 1.8], castShadow: true },
          { color: 0xffbe6b, intensity: 6.4, distance: 9.5, angle: Math.PI * 0.38, penumbra: 0.75, pos: [2.5, 2.2, 2.1], target: [1.4, 0.2, 1.8] },
        ],
      });

      api.createDioramaPlinth(THREE, root, {
        shape: 'rounded-rect',
        width: 13.4,
        depth: 11.4,
        height: 0.68,
        cornerRadius: 0.75,
        yTop: 0,
        baseColor: 0x191615,
        trimColor: 0xc59853,
      });

      const poolCenter = [1.35, 1.72];
      const heightFn = (x, z) => {
        const dx = (x - poolCenter[0]) / 3.25;
        const dz = (z - poolCenter[1]) / 2.35;
        const poolDist = Math.sqrt(dx * dx + dz * dz);
        const basin = poolDist < 1.15 ? -0.42 * Math.cos(Math.min(1, poolDist / 1.15) * Math.PI * 0.5) : 0;
        const ridge = (z < -1.2 ? Math.min(0.85, (-1.2 - z) * 0.24) : 0) + (x < -2.6 ? Math.min(0.65, (-2.6 - x) * 0.22) : 0);
        const n = (api.fbm2D(x * 0.34, z * 0.34, 3) - 0.45) * 0.32;
        return Math.max(-0.26, 0.24 + basin + ridge + n);
      };

      const terrain = api.sculptTerrainBlock(THREE, root, {
        width: 12.3,
        depth: 10.3,
        segX: 64,
        segZ: 54,
        pinEdges: true,
        edgePinY: 0.055,
        edgeBlend: 0.85,
        closedSkirt: true,
        skirtY: -0.08,
        skirtColor: 0x2d3832,
        heightFn,
        colorFn: (x, y, z) => {
          if (y < 0.16) return '#1f3b3d';
          if (y < 0.32) return '#3b4a3e';
          if (y > 0.78) return '#4b5548';
          const m = api.noise2D(x * 0.7, z * 0.7);
          return m > 0.52 ? '#344e36' : '#3d463f';
        },
        roughness: 0.88,
      });

      const waterTex = api.makeCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
        const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 16, w * 0.5, h * 0.5, 130);
        g.addColorStop(0, '#2c7a74');
        g.addColorStop(0.7, '#1d5659');
        g.addColorStop(1, '#102a33');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      });
      const springMirror = api.createPlanarReflector(THREE, root, {
        width: 6.4,
        depth: 4.7,
        cornerRadius: 1.75,
        pos: [poolCenter[0], 0.22, poolCenter[1]],
        baseMap: waterTex,
        reflectivity: params.waterMirror ?? 0.82,
        puddleContrast: 0.0,
        rippleAmp: 0.0036,
        tint: 0xd8f5f0,
      });

      const rockMat = api.createCraftMaterial(THREE, { color: 0x565d63, roughness: 0.82, flatShading: true });
      const mossRockMat = api.createCraftMaterial(THREE, { color: 0x455945, roughness: 0.86, flatShading: true });
      const rockCount = 26;
      for (let i = 0; i < rockCount; i++) {
        const ang = (i / rockCount) * Math.PI * 2;
        const radX = 2.85 + (i % 3) * 0.18;
        const radZ = 2.02 + ((i + 1) % 3) * 0.15;
        const rx = poolCenter[0] + Math.cos(ang) * radX;
        const rz = poolCenter[1] + Math.sin(ang) * radZ;
        if (rx > 4.9 || rz > 4.8) continue;
        const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + (i % 4) * 0.08, 0), i % 3 === 0 ? mossRockMat : rockMat);
        boulder.position.set(rx, 0.25 + (i % 2) * 0.05, rz);
        boulder.scale.set(1.25, 0.68, 1.05);
        boulder.rotation.set(i * 0.4, i * 1.1, 0);
        boulder.castShadow = true;
        boulder.receiveShadow = true;
        root.add(boulder);
      }

      const timberMat = api.createCraftMaterial(THREE, { color: 0x3f291c, roughness: 0.58 });
      const cedarMat = api.createCraftMaterial(THREE, { color: 0x70482e, roughness: 0.54 });
      const plasterMat = api.createCraftMaterial(THREE, { color: 0xeae0cf, roughness: 0.78 });
      const stoneBaseMat = api.createCraftMaterial(THREE, { color: 0x626870, roughness: 0.82 });
      const tileMat = api.createCraftMaterial(THREE, { color: 0x252f3d, roughness: 0.42, metalness: 0.18 });
      const vermilionMat = api.createCraftMaterial(THREE, { color: 0xc83e2b, roughness: 0.44 });
      const brassMat = api.createCraftMaterial(THREE, { color: 0xd9a84e, roughness: 0.28, metalness: 0.84 });

      const inn = new THREE.Group();
      inn.position.set(-1.75, 0.48, -1.55);
      root.add(inn);

      api.addBox(THREE, inn, 4.45, 0.68, 3.65, stoneBaseMat, [0, -0.28, 0], { edges: true });

      api.addBox(THREE, inn, 5.15, 0.12, 4.55, cedarMat, [0.12, 0.06, 0.28], { edges: true });
      for (const px of [-2.25, -0.75, 0.75, 2.35]) {
        api.addCylinder(THREE, inn, 0.08, 0.09, 0.68, 8, timberMat, [px, -0.28, 2.38]);
      }
      for (const pz of [-1.65, 0.0, 1.65]) {
        api.addCylinder(THREE, inn, 0.08, 0.09, 0.68, 8, timberMat, [2.52, -0.28, pz + 0.28]);
      }

      api.addBox(THREE, inn, 4.95, 0.06, 0.06, cedarMat, [0.12, 0.56, 2.48]);
      api.addBox(THREE, inn, 0.06, 0.06, 4.35, cedarMat, [2.58, 0.56, 0.28]);
      for (let rx = -2.25; rx <= 2.45; rx += 0.58) {
        if (rx > -0.65 && rx < 0.65) continue;
        api.addBox(THREE, inn, 0.05, 0.48, 0.05, cedarMat, [rx, 0.34, 2.48]);
      }
      for (let rz = -1.75; rz <= 2.25; rz += 0.58) {
        api.addBox(THREE, inn, 0.05, 0.48, 0.05, cedarMat, [2.58, 0.34, rz]);
      }

      const f1W = 3.95;
      const f1H = 2.22;
      const f1D = 3.25;
      api.addBox(THREE, inn, f1W, f1H, 0.18, plasterMat, [0, 0.12 + f1H * 0.5, -f1D * 0.5 + 0.09], { edges: true });
      api.addBox(THREE, inn, 0.18, f1H, f1D, plasterMat, [-f1W * 0.5 + 0.09, 0.12 + f1H * 0.5, 0], { edges: true });
      api.addBox(THREE, inn, 0.18, f1H, f1D, plasterMat, [f1W * 0.5 - 0.09, 0.12 + f1H * 0.5, 0], { edges: true });
      api.addBox(THREE, inn, 1.25, f1H, 0.18, plasterMat, [-1.35, 0.12 + f1H * 0.5, f1D * 0.5 - 0.09], { edges: true });
      api.addBox(THREE, inn, 1.25, f1H, 0.18, plasterMat, [1.35, 0.12 + f1H * 0.5, f1D * 0.5 - 0.09], { edges: true });
      api.addBox(THREE, inn, 1.55, 0.46, 0.18, plasterMat, [0, 0.12 + f1H - 0.23, f1D * 0.5 - 0.09], { edges: true });

      const tatamiMat = api.createCraftMaterial(THREE, { color: 0xc5b37a, roughness: 0.72 });
      const warmScreenMat = api.createCraftMaterial(THREE, {
        color: 0xffdf9e,
        emissive: 0xffa847,
        emissiveIntensity: 1.35,
        roughness: 0.4,
      });
      api.addBox(THREE, inn, f1W - 0.4, 0.05, f1D - 0.4, tatamiMat, [0, 0.15, 0]);
      api.addBox(THREE, inn, 1.85, 1.55, 0.06, warmScreenMat, [0, 0.95, -0.55], { castShadow: false });
      api.addBox(THREE, inn, 0.78, 0.26, 0.52, timberMat, [0, 0.28, 0.25], { edges: true });
      api.addLatheArtifact(THREE, inn, [[0, 0.41], [0.07, 0.41], [0.09, 0.51], [0.04, 0.58], [0.05, 0.61]], 12, tileMat, [0.08, 0, 0.25]);

      for (const cx of [-f1W * 0.5 + 0.08, f1W * 0.5 - 0.08]) {
        for (const cz of [-f1D * 0.5 + 0.08, f1D * 0.5 - 0.08]) {
          api.addBox(THREE, inn, 0.20, f1H + 0.06, 0.20, timberMat, [cx, 0.12 + f1H * 0.5, cz]);
        }
      }
      api.addCylinder(THREE, inn, 0.08, 0.085, f1H, 10, timberMat, [-2.18, 0.12 + f1H * 0.5, 2.38]);
      api.addCylinder(THREE, inn, 0.08, 0.085, f1H, 10, timberMat, [2.48, 0.12 + f1H * 0.5, 2.38]);
      api.addCylinder(THREE, inn, 0.08, 0.085, f1H, 10, timberMat, [2.48, 0.12 + f1H * 0.5, -1.45]);

      const shoji1 = api.addShojiWindow(THREE, inn, { width: 0.88, height: 1.32, pos: [-1.35, 1.18, f1D * 0.5 + 0.01] });
      const shoji2 = api.addShojiWindow(THREE, inn, { width: 0.88, height: 1.32, pos: [1.35, 1.18, f1D * 0.5 + 0.01] });
      const shojiSide = api.addShojiWindow(THREE, inn, { width: 1.48, height: 1.28, pos: [f1W * 0.5 + 0.01, 1.18, 0.15], rot: [0, Math.PI * 0.5, 0] });

      const norenTex = api.makeCanvasTexture(THREE, 256, 128, (ctx, w, h) => {
        ctx.fillStyle = '#1e3a5f';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#102038';
        ctx.lineWidth = 4;
        for (const sx of [85, 170]) {
          ctx.beginPath(); ctx.moveTo(sx, 14); ctx.lineTo(sx, h); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(245, 240, 230, 0.88)';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(128, 66, 36, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#f8f4ea';
        ctx.font = 'bold 44px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('ゆ', 128, 68);
      });
      const noren = api.addBox(THREE, inn, 1.36, 0.58, 0.03, api.createCraftMaterial(THREE, { map: norenTex, roughness: 0.78 }), [0, 1.62, f1D * 0.5 + 0.08]);

      api.addSweptRoof(THREE, inn, {
        width: 5.15,
        depth: 4.55,
        wallWidth: f1W,
        wallDepth: f1D,
        height: 0.92,
        sag: 0.18,
        flare: 0.34,
        material: tileMat,
        trimMaterial: timberMat,
        accentMaterial: brassMat,
        gableMaterial: plasterMat,
        pos: [0.18, 2.34, 0.32],
      });

      const f2W = 3.05;
      const f2H = 1.68;
      const f2D = 2.48;
      const f2Y = 2.75;
      api.addBox(THREE, inn, f2W, f2H, f2D, plasterMat, [0, f2Y + f2H * 0.5, -0.05], { edges: true });
      for (const cx of [-f2W * 0.5 + 0.07, f2W * 0.5 - 0.07]) {
        for (const cz of [-f2D * 0.5 - 0.05 + 0.07, f2D * 0.5 - 0.05 - 0.07]) {
          api.addBox(THREE, inn, 0.16, f2H + 0.04, 0.16, timberMat, [cx, f2Y + f2H * 0.5, cz]);
        }
      }
      const shojiTopFront = api.addShojiWindow(THREE, inn, { width: 1.55, height: 1.04, pos: [0, f2Y + 0.86, f2D * 0.5 - 0.04] });
      const shojiTopSide = api.addShojiWindow(THREE, inn, { width: 1.25, height: 0.98, pos: [f2W * 0.5 + 0.01, f2Y + 0.86, -0.05], rot: [0, Math.PI * 0.5, 0] });

      api.addSweptRoof(THREE, inn, {
        width: 3.65,
        depth: 3.05,
        wallWidth: f2W,
        wallDepth: f2D,
        height: 1.18,
        sag: 0.24,
        flare: 0.38,
        material: tileMat,
        trimMaterial: timberMat,
        accentMaterial: brassMat,
        gableMaterial: plasterMat,
        pos: [0, f2Y + f2H, -0.05],
      });

      const lanternL = api.addPaperLantern(THREE, inn, { pos: [-0.88, 1.72, 2.28], radius: 0.20, height: 0.48, color: 0xff5a33 });
      const lanternR = api.addPaperLantern(THREE, inn, { pos: [0.88, 1.72, 2.28], radius: 0.20, height: 0.48, color: 0xff5a33 });
      const lanternSide = api.addPaperLantern(THREE, inn, { pos: [2.42, 1.72, 0.85], radius: 0.19, height: 0.46, color: 0xff6b3d });

      const bridge = new THREE.Group();
      bridge.position.set(-1.35, 0.36, 2.85);
      bridge.rotation.y = 0.48;
      root.add(bridge);
      const planks = 11;
      for (let p = 0; p < planks; p++) {
        const u = (p / (planks - 1)) * 2 - 1;
        const archY = Math.cos(u * Math.PI * 0.5) * 0.34;
        api.addBox(THREE, bridge, 0.22, 0.06, 1.25, cedarMat, [u * 1.25, archY, 0], { rot: [0, 0, -Math.sin(u * Math.PI * 0.5) * 0.24], edges: true });
      }
      for (const bz of [-0.58, 0.58]) {
        for (const px of [-1.22, 0, 1.22]) {
          const py = px === 0 ? 0.34 : 0.02;
          api.addBox(THREE, bridge, 0.09, 0.52, 0.09, vermilionMat, [px, py + 0.26, bz]);
          api.addCylinder(THREE, bridge, 0.03, 0.055, 0.09, 8, brassMat, [px, py + 0.55, bz]);
        }
        api.addHangingWire(THREE, bridge, [-1.22, 0.48, bz], [0, 0.80, bz], -0.05, vermilionMat, 0.032);
        api.addHangingWire(THREE, bridge, [0, 0.80, bz], [1.22, 0.48, bz], -0.05, vermilionMat, 0.032);
      }

      api.addInstancedMasonryPath(THREE, root, [
        [-2.4, 0.36, 3.85],
        [-3.1, 0.38, 2.45],
        [-2.3, 0.46, 1.25],
      ], { count: 16, width: 0.85, color: 0x707780 });

      const tray = new THREE.Group();
      tray.position.set(1.55, 0.23, 1.65);
      root.add(tray);
      api.addCylinder(THREE, tray, 0.28, 0.26, 0.05, 16, cedarMat, [0, 0.025, 0], { edges: true });
      const porcelainMat = api.createCraftMaterial(THREE, { color: 0xf4f1ea, roughness: 0.22 });
      api.addLatheArtifact(THREE, tray, [[0, 0.05], [0.07, 0.05], [0.085, 0.16], [0.032, 0.24], [0.048, 0.28]], 14, porcelainMat, [-0.05, 0, 0]);
      api.addCylinder(THREE, tray, 0.038, 0.028, 0.05, 10, porcelainMat, [0.09, 0.075, 0.05]);
      api.addCylinder(THREE, tray, 0.038, 0.028, 0.05, 10, porcelainMat, [0.08, 0.075, -0.07]);

      const bambooMat = api.createCraftMaterial(THREE, { color: 0x5c8a47, roughness: 0.46 });
      const shishi = new THREE.Group();
      shishi.position.set(3.45, 0.36, -0.15);
      shishi.rotation.y = -0.65;
      root.add(shishi);
      api.addCylinder(THREE, shishi, 0.045, 0.05, 0.95, 10, bambooMat, [-0.32, 0.48, 0]);
      api.addCylinder(THREE, shishi, 0.035, 0.035, 0.56, 10, bambooMat, [-0.12, 0.88, 0], { rot: [0, 0, -1.18] });
      api.addCylinder(THREE, shishi, 0.03, 0.035, 0.48, 8, bambooMat, [0.15, 0.24, -0.14]);
      api.addCylinder(THREE, shishi, 0.03, 0.035, 0.48, 8, bambooMat, [0.15, 0.24, 0.14]);
      const rockerArm = new THREE.Group();
      rockerArm.position.set(0.15, 0.44, 0);
      shishi.add(rockerArm);
      api.addCylinder(THREE, rockerArm, 0.042, 0.045, 0.72, 10, bambooMat, [0, 0, 0], { rot: [0, 0, Math.PI * 0.5] });

      const stoneLantern = new THREE.Group();
      stoneLantern.position.set(3.85, 0.32, 2.35);
      root.add(stoneLantern);
      api.addCylinder(THREE, stoneLantern, 0.16, 0.22, 0.52, 8, stoneBaseMat, [0, 0.26, 0]);
      api.addBox(THREE, stoneLantern, 0.46, 0.08, 0.46, stoneBaseMat, [0, 0.56, 0]);
      const stoneFlameMat = api.createCraftMaterial(THREE, { color: 0xffd280, emissive: 0xff9d3b, emissiveIntensity: 1.65, roughness: 0.2 });
      api.addBox(THREE, stoneLantern, 0.26, 0.28, 0.26, stoneFlameMat, [0, 0.74, 0], { castShadow: false });
      api.addLatheArtifact(THREE, stoneLantern, [[0.02, 1.18], [0.46, 0.92], [0.48, 0.88], [0, 0.88]], 8, stoneBaseMat, [0, 0, 0]);

      const maple1 = api.addFoliageTree(THREE, root, { kind: 'maple', pos: [3.65, 0.32, -2.35], scale: 1.22, foliageColor: params.foliageTint || '#d94e34' });
      const maple2 = api.addFoliageTree(THREE, root, { kind: 'maple', pos: [-4.45, 0.48, 1.65], scale: 1.05, foliageColor: params.foliageTint || '#d94e34' });
      api.addFoliageTree(THREE, root, { kind: 'pine', pos: [-4.35, 0.65, -3.55], scale: 1.18, foliageColor: 0x264d3b });
      api.addFoliageTree(THREE, root, { kind: 'pine', pos: [1.45, 0.58, -3.85], scale: 1.08, foliageColor: 0x2b5440 });

      for (let b = 0; b < 7; b++) {
        const bx = 4.25 + (b % 3) * 0.28;
        const bz = -1.15 + Math.floor(b / 3) * 0.32;
        const bh = 2.4 + (b % 3) * 0.55;
        api.addCylinder(THREE, root, 0.038, 0.046, bh, 8, bambooMat, [bx, 0.3 + bh * 0.5, bz], { rot: [0.03 * (b % 2), 0, -0.04] });
      }

      const fireflies = api.createAtmosphericParticles(THREE, root, {
        mode: 'fireflies',
        count: 88,
        bounds: [11.5, 5.2, 9.5],
        color: 0xd9ff70,
        size: 0.048,
      });

      const steamGeo = new THREE.SphereGeometry(0.16, 10, 8);
      const steamPuffs = [];
      for (let s = 0; s < 12; s++) {
        const sm = new THREE.MeshBasicMaterial({ color: 0xebf6fa, transparent: true, opacity: 0.22, depthWrite: false });
        const mesh = new THREE.Mesh(steamGeo, sm);
        root.add(mesh);
        const ang = (s / 12) * Math.PI * 2;
        const rad = 0.55 + (s % 3) * 0.55;
        steamPuffs.push({
          mesh,
          phase: s / 12,
          ox: poolCenter[0] + Math.cos(ang) * rad,
          oz: poolCenter[1] + Math.sin(ang) * (rad * 0.72),
        });
      }

      return {
        lights,
        terrain,
        springMirror,
        warmScreenMat,
        stoneFlameMat,
        shojis: [shoji1, shoji2, shojiSide, shojiTopFront, shojiTopSide],
        lanterns: [lanternL, lanternR, lanternSide],
        noren,
        tray,
        rockerArm,
        maples: [maple1, maple2],
        fireflies,
        steamPuffs,
        skyState: '',
      };
    },

    update({ rig, time, state, params, setSky }) {
      if (rig.skyState !== state) {
        rig.skyState = state;
        if (state === 'misty_dawn') {
          setSky('#283c52', '#5b7c96', '#1a2938');
          rig.lights.key.color.setHex(0xffe6c7);
          rig.lights.key.intensity = 1.95;
          rig.lights.hemi.intensity = 1.12;
        } else if (state === 'snow_onsen') {
          setSky('#16263d', '#2f4d73', '#0e1829');
          rig.lights.key.color.setHex(0xd8ecff);
          rig.lights.key.intensity = 1.55;
          rig.lights.hemi.intensity = 1.02;
        } else {
          setSky('#091322', '#172c4a', '#060c16');
          rig.lights.key.color.setHex(0xc2daff);
          rig.lights.key.intensity = 1.15;
          rig.lights.hemi.intensity = 0.82;
        }
      }

      const warmth = params.lanternGlow ?? 1.1;
      const mirrorAmt = params.waterMirror ?? 0.82;
      const breeze = params.fireflyDensity ?? 1.0;

      rig.springMirror.setReflectivity(mirrorAmt);
      rig.springMirror.setRippleAmp(0.0022 + breeze * 0.002);

      rig.warmScreenMat.emissiveIntensity = 1.3 * warmth;
      rig.stoneFlameMat.emissiveIntensity = (1.55 + Math.sin(time * 7.2) * 0.14) * warmth;
      if (rig.lights.spots[0]) rig.lights.spots[0].intensity = 9.0 * warmth;
      if (rig.lights.spots[1]) rig.lights.spots[1].intensity = 6.2 * warmth;

      for (const sh of rig.shojis) {
        if (sh.userData && sh.userData.paneMaterial) {
          sh.userData.paneMaterial.emissiveIntensity = 1.25 * warmth;
        }
      }

      for (let i = 0; i < rig.lanterns.length; i++) {
        const ln = rig.lanterns[i];
        ln.rotation.z = Math.sin(time * 1.6 + i * 1.1) * 0.055 * Math.max(0.3, breeze);
        if (ln.userData && ln.userData.glowMat) {
          ln.userData.glowMat.emissiveIntensity = 1.45 * warmth;
        }
      }

      rig.noren.rotation.x = Math.sin(time * 1.9) * 0.06 * Math.max(0.25, breeze);

      rig.tray.position.y = 0.23 + Math.sin(time * 1.7) * 0.012;
      rig.tray.rotation.z = Math.sin(time * 1.3) * 0.03;
      rig.tray.rotation.y = time * 0.12;

      const sc = (time * 0.28) % 1.0;
      let tilt = 0.22;
      if (sc < 0.72) {
        tilt = 0.22 - (sc / 0.72) * 0.62;
      } else if (sc < 0.82) {
        const k = (sc - 0.72) / 0.10;
        tilt = -0.40 + k * 0.68;
      } else {
        const k = (sc - 0.82) / 0.18;
        tilt = 0.22 + Math.sin(k * Math.PI * 2) * 0.06 * (1 - k);
      }
      rig.rockerArm.rotation.z = tilt;

      for (const puff of rig.steamPuffs) {
        const p = (time * 0.24 + puff.phase) % 1.0;
        puff.mesh.position.set(
          puff.ox + Math.sin(p * 4.5 + puff.phase * 6) * 0.18,
          0.26 + p * 1.25,
          puff.oz + Math.cos(p * 4.1) * 0.14
        );
        const scVal = (0.65 + p * 1.65) * mirrorAmt;
        puff.mesh.scale.set(scVal, scVal * 0.75, scVal);
        puff.mesh.material.opacity = Math.sin(p * Math.PI) * 0.22 * mirrorAmt;
      }

      if (params.foliageTint) {
        for (const mp of rig.maples) {
          if (mp.userData && mp.userData.leafMaterial) {
            mp.userData.leafMaterial.color.set(params.foliageTint);
          }
        }
      }

      rig.fireflies.mesh.visible = breeze > 0.05;
      if (breeze > 0.05) rig.fireflies.update(time, breeze);
    },
  };
}
