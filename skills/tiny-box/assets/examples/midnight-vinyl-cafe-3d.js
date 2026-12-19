export function createMidnightVinylCafe3DDefinition() {
  return {
    id: 'midnight-vinyl-cafe-3d',
    title: 'MIDNIGHT VINYL CAFE & LOFT 3D',
    dimension: '3d',
    archetype: 'architecture',
    camera: {
      fov: 26,
      target: [0.15, 1.55, 0.15],
      yaw: 0.76,
      pitch: 1.06,
      distance: 18.6,
      minDistance: 6.8,
      maxDistance: 32.0,
      exposure: 1.24,
      fog: 0.0045,
      background: '#12131c',
    },
    states: {
      late_jazz: { label: 'Late Night Jazz', note: 'Warm tungsten pendants, spinning LP & rain outside the blinds' },
      golden_afternoon: { label: 'Amber Sunbeam', note: 'Late afternoon sun streaming through slatted wood blinds' },
      lofi_rain: { label: 'Lo-Fi Blue Hour', note: 'Cool indigo twilight against glowing vacuum tubes & neon sign' },
    },
    params: {
      lampWarmth: { label: 'Pendant & Tube Glow', type: 'range', default: 1.1, min: 0.3, max: 1.8, step: 0.05 },
      turntableRpm: { label: 'Vinyl Spin & Steam', type: 'range', default: 1.0, min: 0.0, max: 2.0, step: 0.05 },
      sofaVelvet: { label: 'Sofa Upholstery Hue', type: 'color', default: '#265c4b' },
    },

    setup({ THREE, scene, api, params }) {
      const root = new THREE.Group();
      scene.add(root);

      const lights = api.createStageLightingRig(THREE, scene, {
        skyColor: 0x8aa4d6,
        groundColor: 0x1c1512,
        hemiIntensity: 0.78,
        keyColor: 0xffdfb8,
        keyIntensity: 1.15,
        keyPos: [8.5, 12.5, 9.5],
        rimColor: 0x6b8fd4,
        rimIntensity: 0.55,
        rimPos: [-9.0, 7.5, -8.0],
        spots: [
          { color: 0xffb35c, intensity: 8.8, distance: 10.5, angle: Math.PI * 0.42, penumbra: 0.72, pos: [-1.75, 3.35, -0.85], target: [-1.75, 0.4, -0.85], castShadow: true },
          { color: 0xffc67a, intensity: 8.2, distance: 10.0, angle: Math.PI * 0.44, penumbra: 0.75, pos: [1.55, 2.75, 1.35], target: [0.85, 0.2, 1.25], castShadow: true },
          { color: 0x6fa8ff, intensity: 4.5, distance: 9.0, angle: Math.PI * 0.36, penumbra: 0.70, pos: [-4.8, 2.8, 0.9], target: [0.2, 0.4, 0.9] },
        ],
      });

      const roomW = 8.6;
      const roomD = 7.6;
      const roomH = 4.25;
      const yF = 0.08;

      const shell = api.createCutawayRoomShell(THREE, root, {
        width: roomW,
        depth: roomD,
        wallHeight: roomH,
        wallThickness: 0.28,
        yFloor: yF,
        wallColor: 0xebe1d1,
        wainscotColor: 0x472e1f,
        trimColor: 0x332015,
        plinthColor: 0x161418,
        plinthTrimColor: 0xc59751,
        windows: [
          { wall: 'left', offset: 0.85, y: 2.25, width: 2.35, height: 1.85, blinds: true, glowColor: 0x24426e, glowIntensity: 1.25 },
          { wall: 'back', offset: 0.45, y: 2.35, width: 1.85, height: 1.65, blinds: true, glowColor: 0x24426e, glowIntensity: 1.15 },
        ],
      });

      const walnutMat = api.createCraftMaterial(THREE, { color: 0x4e3220, roughness: 0.46, metalness: 0.06 });
      const darkWoodMat = api.createCraftMaterial(THREE, { color: 0x2e1c12, roughness: 0.50, metalness: 0.06 });
      const brassMat = api.createCraftMaterial(THREE, { color: 0xd9a84e, roughness: 0.24, metalness: 0.86 });
      const chromeMat = api.createCraftMaterial(THREE, { color: 0xdde4ed, roughness: 0.16, metalness: 0.90 });
      const marbleMat = api.createCraftMaterial(THREE, { color: 0xf3eee6, roughness: 0.26, metalness: 0.05 });
      const ironMat = api.createCraftMaterial(THREE, { color: 0x232730, roughness: 0.42, metalness: 0.62 });

      const backBarRack = api.addDisplayRack(THREE, root, {
        variant: 'bar-back',
        width: 2.95,
        height: 2.15,
        depth: 0.42,
        tiers: 4,
        pos: [-2.15, yF + 0.95, -roomD * 0.5 + 0.25],
        frameColor: 0x382316,
        backColor: 0x24160d,
        lightIntensity: 1.45,
        seed: 14.2,
      });
      api.addBox(THREE, root, 3.05, 0.95, 0.54, darkWoodMat, [-2.15, yF + 0.475, -roomD * 0.5 + 0.30], { edges: true });

      const barGroup = new THREE.Group();
      barGroup.position.set(-1.95, yF, -1.15);
      root.add(barGroup);

      const slatTex = api.makeCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#4a2e1d';
        ctx.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 16) {
          ctx.fillStyle = x % 32 === 0 ? '#5c3a24' : '#3d2517';
          ctx.fillRect(x + 2, 0, 11, h);
        }
      });
      const slatMat = api.createCraftMaterial(THREE, { map: slatTex, roughness: 0.5 });
      api.addBox(THREE, barGroup, 3.25, 1.04, 0.78, slatMat, [0, 0.52, 0], { edges: true });
      api.addBox(THREE, barGroup, 3.42, 0.08, 0.94, marbleMat, [0, 1.08, 0.02], { edges: true });
      api.addCylinder(THREE, barGroup, 0.022, 0.022, 3.15, 10, brassMat, [0, 0.20, 0.48], { rot: [0, 0, Math.PI * 0.5] });

      const espresso = new THREE.Group();
      espresso.position.set(-0.78, 1.12, -0.04);
      barGroup.add(espresso);
      api.addBox(THREE, espresso, 0.76, 0.48, 0.48, chromeMat, [0, 0.24, 0], { edges: true });
      const redSideMat = api.createCraftMaterial(THREE, { color: 0x9e2a2b, roughness: 0.3, metalness: 0.35 });
      api.addBox(THREE, espresso, 0.80, 0.42, 0.42, redSideMat, [0, 0.24, -0.02]);
      api.addCylinder(THREE, espresso, 0.055, 0.055, 0.03, 14, brassMat, [0, 0.34, 0.25], { rot: [Math.PI * 0.5, 0, 0] });
      for (const gx of [-0.18, 0.18]) {
        api.addCylinder(THREE, espresso, 0.055, 0.048, 0.10, 12, chromeMat, [gx, 0.20, 0.24]);
        api.addCylinder(THREE, espresso, 0.016, 0.016, 0.18, 8, darkWoodMat, [gx, 0.18, 0.34], { rot: [Math.PI * 0.5, 0, 0.18] });
        api.addCylinder(THREE, espresso, 0.042, 0.032, 0.08, 12, marbleMat, [gx, 0.05, 0.24]);
      }
      api.addCylinder(THREE, espresso, 0.11, 0.13, 0.54, 14, ironMat, [-0.62, 0.27, 0.02]);
      api.addCylinder(THREE, espresso, 0.12, 0.08, 0.22, 14, new THREE.MeshStandardMaterial({ color: 0xd9ecff, transparent: true, opacity: 0.42, roughness: 0.1 }), [-0.62, 0.62, 0.02]);

      const pastryGlass = new THREE.MeshStandardMaterial({ color: 0xebf6ff, transparent: true, opacity: 0.30, roughness: 0.08 });
      api.addBox(THREE, barGroup, 0.72, 0.42, 0.46, pastryGlass, [0.78, 1.33, 0.04], { edges: true, castShadow: false });
      api.addBox(THREE, barGroup, 0.74, 0.04, 0.48, walnutMat, [0.78, 1.14, 0.04]);
      const cakeMat = api.createCraftMaterial(THREE, { color: 0xf4a261, roughness: 0.6 });
      const berryMat = api.createCraftMaterial(THREE, { color: 0xd62828, roughness: 0.4 });
      for (let c = 0; c < 3; c++) {
        api.addCylinder(THREE, barGroup, 0.08, 0.08, 0.09, 10, cakeMat, [0.58 + c * 0.20, 1.21, 0.04]);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), berryMat);
        b.position.set(0.58 + c * 0.20, 1.27, 0.04);
        barGroup.add(b);
      }

      const leatherStoolMat = api.createCraftMaterial(THREE, { color: 0x9c4a27, roughness: 0.48 });
      for (let s = 0; s < 3; s++) {
        const sg = new THREE.Group();
        sg.position.set(-1.0 + s * 1.0, 0, 0.88);
        barGroup.add(sg);
        api.addLatheArtifact(THREE, sg, [[0, 0.76], [0.21, 0.76], [0.23, 0.71], [0.19, 0.66], [0, 0.66]], 18, leatherStoolMat, [0, 0, 0]);
        for (let leg = 0; leg < 4; leg++) {
          const ang = (leg / 4) * Math.PI * 2 + 0.4;
          api.addCylinder(THREE, sg, 0.022, 0.016, 0.68, 8, darkWoodMat, [Math.cos(ang) * 0.12, 0.34, Math.sin(ang) * 0.12], {
            rot: [Math.sin(ang) * 0.11, 0, -Math.cos(ang) * 0.11],
          });
        }
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.014, 8, 20), brassMat);
        ring.rotation.x = Math.PI * 0.5;
        ring.position.y = 0.26;
        sg.add(ring);
      }

      const shadeGreenMat = api.createCraftMaterial(THREE, {
        color: 0x1e5c45,
        emissive: 0x246b4f,
        emissiveIntensity: 0.45,
        roughness: 0.25,
      });
      const bulbMat = api.createCraftMaterial(THREE, {
        color: 0xfff6dc,
        emissive: 0xffc978,
        emissiveIntensity: 2.1,
        roughness: 0.15,
      });
      const pendants = [];
      for (const px of [-2.65, -1.25]) {
        const pg = new THREE.Group();
        pg.position.set(px, yF + roomH, -1.12);
        root.add(pg);
        api.addCylinder(THREE, pg, 0.01, 0.01, 1.35, 6, ironMat, [0, -0.675, 0], { castShadow: false });
        api.addLatheArtifact(THREE, pg, [[0.03, -1.26], [0.24, -1.42], [0.28, -1.50], [0.02, -1.48]], 18, shadeGreenMat, [0, 0, 0], { castShadow: false });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), bulbMat);
        bulb.position.set(0, -1.48, 0);
        pg.add(bulb);
        const halo = api.createLightGlowSprite(THREE, '#ffbe6b', 1.75, 0.44);
        halo.position.set(0, -1.52, 0);
        pg.add(halo);
        pendants.push({ group: pg, halo });
      }

      const neonTex = api.makeCanvasTexture(THREE, 512, 128, (ctx, w, h) => {
        ctx.fillStyle = '#241712';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#ff9e44';
        ctx.lineWidth = 6;
        ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.shadowColor = '#ff7b29';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#ffd28a';
        ctx.font = 'bold 46px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('JAZZ & ESPRESSO', w * 0.5, h * 0.52);
      });
      const neonMat = api.createCraftMaterial(THREE, {
        map: neonTex,
        emissiveMap: neonTex,
        emissive: 0xffffff,
        emissiveIntensity: 1.35,
        roughness: 0.3,
      });
      api.addBox(THREE, root, 2.05, 0.52, 0.06, neonMat, [-2.15, yF + 3.48, -roomD * 0.5 + 0.07], { castShadow: false });

      const bookshelf = api.addDisplayRack(THREE, root, {
        variant: 'bookshelf',
        width: 2.08,
        height: 3.15,
        depth: 0.52,
        tiers: 5,
        pos: [3.02, yF, -roomD * 0.5 + 0.30],
        lightIntensity: 1.15,
        seed: 33.8,
      });

      const consoleGroup = new THREE.Group();
      consoleGroup.position.set(0.32, yF, -roomD * 0.5 + 0.46);
      root.add(consoleGroup);
      api.addBox(THREE, consoleGroup, 2.05, 0.64, 0.58, walnutMat, [0, 0.46, 0], { edges: true });
      for (const lx of [-0.88, 0.88]) {
        for (const lz of [-0.20, 0.20]) {
          api.addCylinder(THREE, consoleGroup, 0.025, 0.016, 0.16, 8, brassMat, [lx, 0.08, lz]);
        }
      }

      api.addBox(THREE, consoleGroup, 0.64, 0.07, 0.46, darkWoodMat, [-0.32, 0.815, 0], { edges: true });
      const vinylGroup = new THREE.Group();
      vinylGroup.position.set(-0.36, 0.86, 0);
      consoleGroup.add(vinylGroup);
      const vinylTex = api.makeCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#111318';
        ctx.beginPath(); ctx.arc(128, 128, 124, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.09)';
        ctx.lineWidth = 1.5;
        for (let r = 46; r < 120; r += 6) {
          ctx.beginPath(); ctx.arc(128, 128, r, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = '#e0533c';
        ctx.beginPath(); ctx.arc(128, 128, 40, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f6e7cb';
        ctx.fillRect(102, 118, 52, 10);
        ctx.fillStyle = '#111318';
        ctx.beginPath(); ctx.arc(128, 128, 6, 0, Math.PI * 2); ctx.fill();
      });
      api.addCylinder(THREE, vinylGroup, 0.19, 0.19, 0.015, 24, api.createCraftMaterial(THREE, { map: vinylTex, roughness: 0.24 }), [0, 0, 0]);
      const toneArm = new THREE.Group();
      toneArm.position.set(-0.14, 0.87, -0.14);
      consoleGroup.add(toneArm);
      api.addCylinder(THREE, toneArm, 0.008, 0.008, 0.24, 6, chromeMat, [-0.07, 0.01, 0.10], { rot: [Math.PI * 0.5, 0, 0.52] });

      api.addBox(THREE, consoleGroup, 0.52, 0.14, 0.36, ironMat, [0.46, 0.85, 0], { edges: true });
      const tubeMat = api.createCraftMaterial(THREE, { color: 0xffb347, emissive: 0xff7b1c, emissiveIntensity: 1.95, roughness: 0.15 });
      for (let t = 0; t < 4; t++) {
        api.addCylinder(THREE, consoleGroup, 0.024, 0.024, 0.11, 10, tubeMat, [0.31 + t * 0.10, 0.96, -0.04], { castShadow: false });
      }

      const speakerCones = [];
      for (const sx of [-1.36, 1.36]) {
        const spk = new THREE.Group();
        spk.position.set(sx, 0, 0);
        consoleGroup.add(spk);
        api.addBox(THREE, spk, 0.48, 1.12, 0.46, walnutMat, [0, 0.56, 0], { edges: true });
        api.addBox(THREE, spk, 0.42, 1.04, 0.03, ironMat, [0, 0.56, 0.23]);
        const woofer = api.addCylinder(THREE, spk, 0.14, 0.10, 0.04, 18, brassMat, [0, 0.42, 0.245], { rot: [Math.PI * 0.5, 0, 0] });
        api.addCylinder(THREE, spk, 0.075, 0.04, 0.05, 16, brassMat, [0, 0.82, 0.245], { rot: [Math.PI * 0.5, 0, 0] });
        speakerCones.push(woofer);
      }

      const albumColors = [
        ['#1b3b6f', '#f4a261', 'BLUE'],
        ['#9b2226', '#e9d8a6', 'TRIO'],
        ['#264653', '#2a9d8f', 'NOIR'],
      ];
      for (let a = 0; a < 3; a++) {
        const [bg, fg, word] = albumColors[a];
        const artTex = api.makeCanvasTexture(THREE, 128, 128, (ctx, w, h) => {
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.arc(72, 68, 36, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(18, 18, 44, 8);
          ctx.font = 'bold 20px sans-serif';
          ctx.fillText(word, 18, 112);
        });
        api.addBox(THREE, root, 0.04, 0.56, 0.56, darkWoodMat, [-roomW * 0.5 + 0.03, yF + 2.28, 1.02 + a * 0.76], { edges: true });
        api.addBox(THREE, root, 0.02, 0.48, 0.48, api.createCraftMaterial(THREE, { map: artTex, roughness: 0.45 }), [-roomW * 0.5 + 0.055, yF + 2.28, 1.02 + a * 0.76]);
      }

      const rugTex = api.makeCanvasTexture(THREE, 512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#7f2d26';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#d9b26f';
        ctx.lineWidth = 18;
        ctx.strokeRect(26, 26, w - 52, h - 52);
        ctx.strokeStyle = '#1f3a4d';
        ctx.lineWidth = 10;
        ctx.strokeRect(54, 54, w - 108, h - 108);
        ctx.fillStyle = '#1f3a4d';
        ctx.beginPath();
        ctx.moveTo(w * 0.5, 96);
        ctx.lineTo(w - 96, h * 0.5);
        ctx.lineTo(w * 0.5, h - 96);
        ctx.lineTo(96, h * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#d9b26f';
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, 58, 0, Math.PI * 2);
        ctx.fill();
      });
      api.addBox(THREE, root, 3.85, 0.025, 2.95, api.createCraftMaterial(THREE, { map: rugTex, roughness: 0.92 }), [1.15, yF + 0.013, 1.35]);

      const sofaMat = api.createCraftMaterial(THREE, { color: params.sofaVelvet || '#265c4b', roughness: 0.72 });
      const sofaGroup = new THREE.Group();
      sofaGroup.position.set(1.25, yF, 2.25);
      sofaGroup.rotation.y = Math.PI;
      root.add(sofaGroup);
      api.addBox(THREE, sofaGroup, 2.25, 0.32, 0.92, sofaMat, [0, 0.28, 0], { edges: true });
      api.addBox(THREE, sofaGroup, 2.25, 0.56, 0.24, sofaMat, [0, 0.68, -0.34], { edges: true });
      api.addBox(THREE, sofaGroup, 0.24, 0.46, 0.92, sofaMat, [-1.02, 0.52, 0], { edges: true });
      api.addBox(THREE, sofaGroup, 0.24, 0.46, 0.92, sofaMat, [1.02, 0.52, 0], { edges: true });
      const pillowMat = api.createCraftMaterial(THREE, { color: 0xd99b43, roughness: 0.68 });
      api.addBox(THREE, sofaGroup, 0.36, 0.34, 0.14, pillowMat, [-0.68, 0.58, -0.16], { rot: [0.15, 0.2, 0.12] });
      api.addBox(THREE, sofaGroup, 0.36, 0.34, 0.14, pillowMat, [0.68, 0.58, -0.16], { rot: [0.15, -0.2, -0.12] });
      for (const lx of [-0.95, 0.95]) {
        for (const lz of [-0.34, 0.34]) {
          api.addCylinder(THREE, sofaGroup, 0.03, 0.018, 0.14, 8, walnutMat, [lx, 0.07, lz]);
        }
      }

      const chairGroup = new THREE.Group();
      chairGroup.position.set(-0.42, yF, 1.35);
      chairGroup.rotation.y = Math.PI * 0.42;
      root.add(chairGroup);
      api.addBox(THREE, chairGroup, 0.92, 0.30, 0.86, leatherStoolMat, [0, 0.28, 0], { edges: true });
      api.addBox(THREE, chairGroup, 0.92, 0.54, 0.22, leatherStoolMat, [0, 0.66, -0.32], { edges: true });
      api.addBox(THREE, chairGroup, 0.16, 0.42, 0.86, walnutMat, [-0.44, 0.48, 0], { edges: true });
      api.addBox(THREE, chairGroup, 0.16, 0.42, 0.86, walnutMat, [0.44, 0.48, 0], { edges: true });

      const tableGroup = new THREE.Group();
      tableGroup.position.set(1.18, yF, 1.05);
      root.add(tableGroup);
      api.addCylinder(THREE, tableGroup, 0.68, 0.68, 0.06, 24, walnutMat, [0, 0.44, 0], { scale: [1.28, 1, 0.78], edges: true });
      for (const [lx, lz] of [[-0.55, -0.28], [0.55, -0.28], [-0.55, 0.28], [0.55, 0.28]]) {
        api.addCylinder(THREE, tableGroup, 0.028, 0.018, 0.42, 8, darkWoodMat, [lx, 0.21, lz]);
      }
      api.addBox(THREE, tableGroup, 0.42, 0.05, 0.30, api.createCraftMaterial(THREE, { color: 0x2b4c7e, roughness: 0.55 }), [-0.24, 0.495, 0.04], { rot: [0, 0.24, 0] });
      api.addCylinder(THREE, tableGroup, 0.065, 0.052, 0.11, 14, marbleMat, [0.28, 0.525, -0.05]);
      api.addCylinder(THREE, tableGroup, 0.095, 0.095, 0.018, 14, marbleMat, [0.28, 0.48, -0.05]);

      const floorLamp = new THREE.Group();
      floorLamp.position.set(2.82, yF, 2.35);
      root.add(floorLamp);
      api.addCylinder(THREE, floorLamp, 0.24, 0.26, 0.04, 18, brassMat, [0, 0.02, 0]);
      api.addCylinder(THREE, floorLamp, 0.024, 0.028, 2.15, 10, brassMat, [0, 1.08, 0]);
      const pleatedMat = api.createCraftMaterial(THREE, {
        color: 0xffe6bd,
        emissive: 0xffb85c,
        emissiveIntensity: 1.35,
        roughness: 0.45,
      });
      api.addLatheArtifact(THREE, floorLamp, [[0.14, 2.32], [0.34, 1.92], [0.35, 1.88], [0.12, 2.28]], 18, pleatedMat, [0, 0, 0], { castShadow: false });
      const lampGlow = api.createLightGlowSprite(THREE, '#ffbe6b', 2.1, 0.42);
      lampGlow.position.set(0, 2.02, 0);
      floorLamp.add(lampGlow);

      const plantGroup = new THREE.Group();
      plantGroup.position.set(-3.55, yF, 2.55);
      root.add(plantGroup);
      const potMat = api.createCraftMaterial(THREE, { color: 0xc86d44, roughness: 0.62 });
      api.addLatheArtifact(THREE, plantGroup, [[0, 0.0], [0.22, 0.0], [0.28, 0.48], [0.24, 0.48], [0.20, 0.05]], 16, potMat, [0, 0, 0]);
      const plantLeafMat = api.createCraftMaterial(THREE, { color: 0x2b6e44, roughness: 0.48 });
      for (let l = 0; l < 7; l++) {
        const ang = (l / 7) * Math.PI * 2;
        const h = 0.62 + (l % 3) * 0.22;
        api.addCylinder(THREE, plantGroup, 0.014, 0.02, h, 6, darkWoodMat, [Math.cos(ang) * 0.06, 0.35 + h * 0.4, Math.sin(ang) * 0.06], {
          rot: [Math.sin(ang) * 0.25, 0, -Math.cos(ang) * 0.25],
        });
        api.addCylinder(THREE, plantGroup, 0.20, 0.20, 0.02, 12, plantLeafMat, [Math.cos(ang) * 0.22, 0.42 + h * 0.72, Math.sin(ang) * 0.22], {
          scale: [1.25, 1, 0.78],
          rot: [Math.sin(ang) * 0.38, ang, -Math.cos(ang) * 0.38],
        });
      }

      const clockGroup = new THREE.Group();
      clockGroup.position.set(-roomW * 0.5 + 0.04, yF + 2.32, 3.24);
      clockGroup.rotation.y = Math.PI * 0.5;
      root.add(clockGroup);
      api.addBox(THREE, clockGroup, 0.44, 0.68, 0.12, walnutMat, [0, 0, 0], { edges: true });
      api.addCylinder(THREE, clockGroup, 0.15, 0.15, 0.03, 18, marbleMat, [0, 0.12, 0.06], { rot: [Math.PI * 0.5, 0, 0] });
      const pendulum = new THREE.Group();
      pendulum.position.set(0, -0.02, 0.05);
      clockGroup.add(pendulum);
      api.addCylinder(THREE, pendulum, 0.008, 0.008, 0.22, 6, brassMat, [0, -0.11, 0]);
      api.addCylinder(THREE, pendulum, 0.045, 0.045, 0.02, 14, brassMat, [0, -0.22, 0], { rot: [Math.PI * 0.5, 0, 0] });

      const dustMotes = api.createAtmosphericParticles(THREE, root, {
        mode: 'dust',
        count: 42,
        bounds: [6.8, 2.8, 5.8],
        minY: 0.55,
        color: 0xffe4b5,
        size: 0.024,
        opacity: 0.36,
      });

      const steamGeo = new THREE.SphereGeometry(0.035, 8, 8);
      const steamMat = new THREE.MeshBasicMaterial({ color: 0xfff5e8, transparent: true, opacity: 0.35 });
      const steamPuffs = [];
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(steamGeo, steamMat);
        root.add(m);
        steamPuffs.push({ mesh: m, phase: i / 6, origin: i < 3 ? [1.46, yF + 0.62, 1.0] : [-2.73, yF + 1.38, -0.95] });
      }

      return {
        lights,
        shell,
        sofaMat,
        neonMat,
        bulbMat,
        pleatedMat,
        tubeMat,
        pendants,
        lampGlow,
        vinylGroup,
        speakerCones,
        pendulum,
        dustMotes,
        steamPuffs,
        racks: [backBarRack, bookshelf],
        skyState: '',
      };
    },

    update({ rig, dt, time, state, params, setSky }) {
      if (rig.skyState !== state) {
        rig.skyState = state;
        const panes = rig.shell.userData.windowPanes || [];
        if (state === 'golden_afternoon') {
          setSky('#38231c', '#7a4930', '#1f1410');
          rig.lights.key.color.setHex(0xffc278);
          rig.lights.key.intensity = 2.15;
          if (rig.lights.spots[2]) {
            rig.lights.spots[2].color.setHex(0xffb463);
            rig.lights.spots[2].intensity = 8.5;
          }
          for (const pm of panes) {
            pm.color.setHex(0xffbe73);
            pm.emissive.setHex(0xffa94d);
            pm.emissiveIntensity = 1.65;
          }
        } else if (state === 'lofi_rain') {
          setSky('#0d1326', '#1d2d52', '#080b16');
          rig.lights.key.color.setHex(0x9ec5ff);
          rig.lights.key.intensity = 0.88;
          if (rig.lights.spots[2]) {
            rig.lights.spots[2].color.setHex(0x528bff);
            rig.lights.spots[2].intensity = 5.8;
          }
          for (const pm of panes) {
            pm.color.setHex(0x234780);
            pm.emissive.setHex(0x234780);
            pm.emissiveIntensity = 1.35;
          }
        } else {
          setSky('#11121c', '#232438', '#0a0b12');
          rig.lights.key.color.setHex(0xffdfb8);
          rig.lights.key.intensity = 1.15;
          if (rig.lights.spots[2]) {
            rig.lights.spots[2].color.setHex(0x6fa8ff);
            rig.lights.spots[2].intensity = 4.4;
          }
          for (const pm of panes) {
            pm.color.setHex(0x263f6b);
            pm.emissive.setHex(0x263f6b);
            pm.emissiveIntensity = 1.15;
          }
        }
      }

      if (params.sofaVelvet) {
        rig.sofaMat.color.set(params.sofaVelvet);
      }

      const warmth = params.lampWarmth ?? 1.1;
      const rpm = params.turntableRpm ?? 1.0;

      rig.neonMat.emissiveIntensity = 1.3 * warmth;
      rig.bulbMat.emissiveIntensity = 2.0 * warmth;
      rig.pleatedMat.emissiveIntensity = 1.3 * warmth;
      rig.tubeMat.emissiveIntensity = (1.8 + Math.sin(time * 6.0) * 0.15) * warmth;
      rig.lampGlow.material.opacity = Math.min(0.85, 0.40 * warmth);

      if (rig.lights.spots[0]) rig.lights.spots[0].intensity = 8.6 * warmth;
      if (rig.lights.spots[1]) rig.lights.spots[1].intensity = 8.0 * warmth;

      for (let i = 0; i < rig.pendants.length; i++) {
        rig.pendants[i].group.rotation.z = Math.sin(time * 1.1 + i * 1.4) * 0.015;
        rig.pendants[i].halo.material.opacity = Math.min(0.85, 0.42 * warmth);
      }

      rig.vinylGroup.rotation.y -= dt * 3.4 * rpm;
      const beat = 1.0 + Math.max(0, Math.sin(time * 7.5)) * 0.06 * rpm;
      for (const cone of rig.speakerCones) {
        cone.scale.set(beat, 1, beat);
      }
      rig.pendulum.rotation.z = Math.sin(time * Math.PI) * 0.24;

      for (const puff of rig.steamPuffs) {
        const p = (time * 0.42 * Math.max(0.25, rpm) + puff.phase) % 1.0;
        puff.mesh.position.set(
          puff.origin[0] + Math.sin(p * 6.2 + puff.phase * 5) * 0.04,
          puff.origin[1] + p * 0.46,
          puff.origin[2] + Math.cos(p * 5.4) * 0.03
        );
        const sc = 0.6 + p * 1.35;
        puff.mesh.scale.set(sc, sc, sc);
        puff.mesh.material.opacity = Math.sin(p * Math.PI) * 0.34;
      }

      rig.dustMotes.update(time, 0.85);
    },
  };
}
