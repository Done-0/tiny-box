export function createTsukimiRainyKonbini3DDefinition() {
  return {
    id: 'tsukimi-rainy-konbini-3d',
    title: 'TSUKIMI RAINY KONBINI 3D',
    dimension: '3d',
    archetype: 'architecture',
    camera: {
      fov: 26,
      target: [-0.15, 1.38, 0.18],
      yaw: 0.64,
      pitch: 1.06,
      distance: 22.4,
      minDistance: 8.0,
      maxDistance: 38.0,
      exposure: 1.26,
      fog: 0.0075,
      background: '#101c35',
    },
    states: {
      midnight_rain: { label: 'Midnight Rain', note: 'Organic wet-asphalt neon puddles, warm golden shelves & sheltering mikan-box kitten' },
      golden_dusk: { label: 'After-Rain Dusk', note: 'Amber-violet twilight reflections across damp corner crosswalks' },
      sakura_drizzle: { label: 'Sakura Night', note: 'Late-spring petals drifting past glowing fascia & corner traffic signal' },
      dawn_mist: { label: 'Blue Hour Dawn', note: 'Crisp cobalt morning air as the 24h corner store glows softly' },
    },
    params: {
      storeWarmth: { label: 'Interior & Fascia Glow', type: 'range', default: 1.12, min: 0.35, max: 1.8, step: 0.05 },
      wetReflection: { label: 'Asphalt Puddle Sheen', type: 'range', default: 0.88, min: 0.15, max: 1.0, step: 0.05 },
      rainAmount: { label: 'Rainfall & Ripples', type: 'range', default: 0.95, min: 0.0, max: 1.6, step: 0.05 },
      fasciaAccent: { label: 'Brand Stripe Hue', type: 'color', default: '#ff662e' },
    },

    setup({ THREE, scene, api, params }) {
      const root = new THREE.Group();
      scene.add(root);

      const lights = api.createStageLightingRig(THREE, scene, {
        skyColor: 0x7aa4e8,
        groundColor: 0x151d30,
        hemiIntensity: 0.94,
        keyColor: 0xc9deff,
        keyIntensity: 1.22,
        keyPos: [-10.0, 15.0, 11.0],
        rimColor: 0x6a9cf0,
        rimIntensity: 0.76,
        rimPos: [11.0, 9.5, -10.5],
        spots: [
          { color: 0xffb85c, intensity: 14.5, distance: 15.0, angle: Math.PI * 0.48, penumbra: 0.78, pos: [-0.35, 2.85, 0.45], target: [-0.15, 0.0, 2.05], castShadow: true },
          { color: 0xffcb78, intensity: 12.0, distance: 12.5, angle: Math.PI * 0.48, penumbra: 0.80, pos: [2.15, 2.85, -0.45], target: [3.65, 0.0, -0.25] },
          { color: 0xffe39e, intensity: 9.8, distance: 13.0, angle: Math.PI * 0.40, penumbra: 0.72, pos: [4.55, 4.85, 1.65], target: [3.45, 0.0, 1.95] },
          { color: 0xff594a, intensity: 6.2, distance: 9.0, angle: Math.PI * 0.40, penumbra: 0.76, pos: [-3.85, 2.25, 1.75], target: [-3.85, 0.0, 2.95] },
        ],
      });

      api.createDioramaPlinth(THREE, root, {
        shape: 'rounded-rect',
        width: 14.8,
        depth: 12.8,
        height: 0.62,
        cornerRadius: 0.36,
        yTop: 0,
        baseColor: 0x161d2e,
        trimColor: 0x45587a,
      });

      const roadTex = api.makeCanvasTexture(THREE, 1024, 1024, (ctx, w, h) => {
        ctx.fillStyle = '#2b3850';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 8500; i++) {
          const rx = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1);
          const rz = Math.abs((Math.sin(i * 78.233) * 29432.1731) % 1);
          const shade = 38 + (i % 30);
          ctx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 20})`;
          ctx.fillRect(rx * w, rz * h, 2, 2);
        }

        ctx.strokeStyle = 'rgba(198, 212, 235, 0.25)';
        ctx.lineWidth = 3;
        ctx.strokeRect(14, 14, w - 28, h - 28);

        ctx.fillStyle = 'rgba(236, 241, 250, 0.86)';
        ctx.fillRect(36, 686, 684, 13);
        ctx.fillRect(758, 64, 13, 610);
        ctx.fillRect(326, 700, 12, 290);
        ctx.fillRect(772, 378, 218, 12);

        ctx.fillStyle = 'rgba(238, 182, 72, 0.76)';
        for (let d = 0; d < 4; d++) {
          ctx.fillRect(58 + d * 68, 836, 40, 10);
        }

        ctx.fillStyle = 'rgba(240, 244, 252, 0.88)';
        for (let s = 0; s < 5; s++) {
          ctx.fillRect(366, 726 + s * 52, 224, 28);
        }
        for (let s = 0; s < 4; s++) {
          ctx.fillRect(796 + s * 50, 412, 26, 188);
        }

        ctx.save();
        ctx.translate(894, 658);
        ctx.rotate(-Math.PI * 0.5);
        ctx.fillStyle = 'rgba(238, 243, 252, 0.84)';
        ctx.font = 'bold 52px sans-serif';
        ctx.fillText('止まれ', 0, 0);
        ctx.restore();

        ctx.save();
        ctx.translate(904, 278);
        ctx.fillStyle = 'rgba(238, 243, 252, 0.80)';
        ctx.fillRect(-7, -44, 14, 58);
        ctx.beginPath();
        ctx.moveTo(-24, 10);
        ctx.lineTo(24, 10);
        ctx.lineTo(0, 46);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        const drawManhole = (cx, cy) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.fillStyle = '#182030';
          ctx.beginPath();
          ctx.arc(0, 0, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#4c5c78';
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.strokeStyle = '#36445c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 21, 0, Math.PI * 2);
          ctx.stroke();
          for (let a = 0; a < 6; a++) {
            const ang = (a / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(Math.cos(ang) * 11, Math.sin(ang) * 11, 4, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        };
        drawManhole(238, 756);
        drawManhole(694, 922);
      });

      const roadReflector = api.createPlanarReflector(THREE, root, {
        width: 14.36,
        depth: 12.36,
        cornerRadius: 0.26,
        y: 0.065,
        resolution: 512,
        baseMap: roadTex,
        reflectivity: params.wetReflection ?? 0.88,
        puddleContrast: 0.52,
        rippleAmp: 0.0022,
        tint: 0xfff5e8,
      });

      const sidewalkTex = api.makeCanvasTexture(THREE, 512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#7e899b';
        ctx.fillRect(0, 0, w, h);
        const step = 32;
        for (let gx = 0; gx < w; gx += step) {
          for (let gz = 0; gz < h; gz += step) {
            const warm = ((gx * 7 + gz * 13) % 5) === 0;
            const damp = ((gx * 3 + gz * 11) % 7) < 2;
            ctx.fillStyle = warm
              ? (damp ? '#7d6e67' : '#968479')
              : (damp ? '#687487' : '#8591a4');
            ctx.fillRect(gx + 1, gz + 1, step - 2, step - 2);
          }
        }
        ctx.strokeStyle = 'rgba(38, 46, 62, 0.52)';
        ctx.lineWidth = 2;
        for (let i = 0; i <= w; i += step) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(244, 247, 252, 0.85)';
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText('P', 102, 392);
      });
      const sidewalkMat = api.createCraftMaterial(THREE, { map: sidewalkTex, roughness: 0.42, metalness: 0.08 });
      const curbMat = api.createCraftMaterial(THREE, { color: 0x627086, roughness: 0.55 });
      api.addBox(THREE, root, 10.65, 0.14, 8.55, sidewalkMat, [-1.52, 0.10, -1.52], { edges: true });
      api.addBox(THREE, root, 10.74, 0.15, 0.18, curbMat, [-1.52, 0.10, 2.74], { edges: true });
      api.addBox(THREE, root, 0.18, 0.15, 8.64, curbMat, [3.80, 0.10, -1.52], { edges: true });

      const tactileTex = api.makeCanvasTexture(THREE, 128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#e0b12c';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#b58918';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, w - 4, h - 4);
        ctx.fillStyle = '#f7cf52';
        for (let x = 16; x < w; x += 24) {
          for (let y = 16; y < h; y += 24) {
            ctx.beginPath();
            ctx.arc(x, y, 5.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }, { repeat: [14, 1] });
      const tactileMat = api.createCraftMaterial(THREE, { map: tactileTex, roughness: 0.48 });
      api.addBox(THREE, root, 8.15, 0.022, 0.30, tactileMat, [-0.55, 0.181, 2.28]);
      api.addBox(THREE, root, 0.30, 0.022, 6.25, tactileMat, [3.36, 0.181, -0.82]);

      const storeGroup = new THREE.Group();
      storeGroup.position.set(-0.55, 0.17, -1.42);
      root.add(storeGroup);

      const storeW = 6.95;
      const storeD = 5.15;
      const wallH = 3.12;

      const creamWallMat = api.createCraftMaterial(THREE, { color: 0xe6dfd3, roughness: 0.62 });
      const darkMullionMat = api.createCraftMaterial(THREE, { color: 0x263042, roughness: 0.38, metalness: 0.35 });
      const warmWoodKickMat = api.createCraftMaterial(THREE, { color: 0xc99663, roughness: 0.62 });
      const roofMembraneTex = api.makeCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#38465e';
        ctx.fillRect(0, 0, w, h);
        for (let gx = 0; gx < w; gx += 32) {
          for (let gz = 0; gz < h; gz += 32) {
            ctx.fillStyle = ((gx + gz) % 64 === 0) ? '#344157' : '#3d4c66';
            ctx.fillRect(gx + 1, gz + 1, 30, 30);
          }
        }
        ctx.strokeStyle = 'rgba(22, 28, 40, 0.55)';
        ctx.lineWidth = 2;
        for (let i = 0; i <= w; i += 32) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
        }
      });
      const roofSlabMat = api.createCraftMaterial(THREE, { map: roofMembraneTex, roughness: 0.62 });
      const parapetCapMat = api.createCraftMaterial(THREE, { color: 0xd0d8e4, roughness: 0.44, metalness: 0.22 });

      const intFloorTex = api.makeCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#ffe9bd';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#e6c892';
        ctx.lineWidth = 2;
        for (let i = 0; i <= w; i += 32) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
        }
      });
      const intFloorMat = api.createCraftMaterial(THREE, {
        map: intFloorTex,
        emissive: 0xffbe66,
        emissiveIntensity: 0.42,
        roughness: 0.45,
      });
      const intWallMat = api.createCraftMaterial(THREE, {
        color: 0xffe4b5,
        emissive: 0xffb352,
        emissiveIntensity: 0.76,
        roughness: 0.62,
      });
      const ceilingGlowMat = api.createCraftMaterial(THREE, {
        color: 0xfff8e6,
        emissive: 0xffcf7d,
        emissiveIntensity: 2.45,
        roughness: 0.18,
      });

      api.addBox(THREE, storeGroup, storeW - 0.16, 0.06, storeD - 0.16, intFloorMat, [0, 0.03, 0]);
      api.addBox(THREE, storeGroup, storeW, wallH, 0.20, creamWallMat, [0, wallH * 0.5, -storeD * 0.5 + 0.10], { edges: true });
      api.addBox(THREE, storeGroup, storeW - 0.36, wallH - 0.35, 0.04, intWallMat, [0, wallH * 0.46, -storeD * 0.5 + 0.22], { castShadow: false });
      api.addBox(THREE, storeGroup, 0.20, wallH, storeD, creamWallMat, [-storeW * 0.5 + 0.10, wallH * 0.5, 0], { edges: true });
      api.addBox(THREE, storeGroup, 0.04, wallH - 0.35, storeD - 0.36, intWallMat, [-storeW * 0.5 + 0.22, wallH * 0.46, 0], { castShadow: false });

      for (let row = 0; row < 3; row++) {
        api.addBox(THREE, storeGroup, storeW - 0.9, 0.04, 0.22, ceilingGlowMat, [0.15, 2.52, -1.55 + row * 1.45], { castShadow: false });
      }

      api.addBox(THREE, storeGroup, 0.30, wallH, 0.30, creamWallMat, [storeW * 0.5 - 0.15, wallH * 0.5, storeD * 0.5 - 0.15], { edges: true });
      api.addBox(THREE, storeGroup, 0.30, wallH, 0.30, creamWallMat, [-storeW * 0.5 + 0.15, wallH * 0.5, storeD * 0.5 - 0.15], { edges: true });
      api.addBox(THREE, storeGroup, 0.30, wallH, 0.30, creamWallMat, [storeW * 0.5 - 0.15, wallH * 0.5, -storeD * 0.5 + 0.15], { edges: true });

      api.addBox(THREE, storeGroup, 2.35, 0.42, 0.16, warmWoodKickMat, [-2.05, 0.21, storeD * 0.5 - 0.10], { edges: true });
      api.addBox(THREE, storeGroup, 2.15, 0.42, 0.16, warmWoodKickMat, [2.15, 0.21, storeD * 0.5 - 0.10], { edges: true });
      api.addBox(THREE, storeGroup, 0.16, 0.42, storeD - 0.56, warmWoodKickMat, [storeW * 0.5 - 0.10, 0.21, 0], { edges: true });

      const glassMat = api.createCraftMaterial(THREE, {
        color: 0xfff0cc,
        emissive: 0xffbe63,
        emissiveIntensity: 0.22,
        roughness: 0.08,
        metalness: 0.12,
        transparent: true,
        opacity: 0.24,
      });
      api.addBox(THREE, storeGroup, 2.30, 2.12, 0.03, glassMat, [-2.05, 1.48, storeD * 0.5 - 0.09], { castShadow: false });
      api.addBox(THREE, storeGroup, 2.10, 2.12, 0.03, glassMat, [2.15, 1.48, storeD * 0.5 - 0.09], { castShadow: false });
      api.addBox(THREE, storeGroup, 1.76, 2.48, 0.03, glassMat, [0.02, 1.30, storeD * 0.5 - 0.09], { castShadow: false });
      api.addBox(THREE, storeGroup, 0.03, 2.12, storeD - 0.60, glassMat, [storeW * 0.5 - 0.09, 1.48, 0], { castShadow: false });

      for (const mx of [-2.05, -0.88, 0.02, 0.92, 2.15]) {
        const isDoor = Math.abs(mx - 0.02) < 0.95;
        api.addBox(THREE, storeGroup, 0.065, isDoor ? 2.54 : 2.16, 0.08, darkMullionMat, [mx, isDoor ? 1.29 : 1.48, storeD * 0.5 - 0.08]);
      }
      api.addBox(THREE, storeGroup, 1.80, 0.055, 0.07, ceilingGlowMat, [0.02, 1.25, storeD * 0.5 - 0.07], { castShadow: false });
      for (const mz of [-1.25, 0.0, 1.25]) {
        api.addBox(THREE, storeGroup, 0.08, 2.16, 0.065, darkMullionMat, [storeW * 0.5 - 0.08, 1.48, mz]);
      }

      const coolerRack = api.addDisplayRack(THREE, storeGroup, {
        variant: 'store-gondola',
        width: 4.35,
        height: 2.15,
        depth: 0.48,
        tiers: 5,
        frameColor: 0xe6edf5,
        lightColor: 0xffe49e,
        lightIntensity: 1.75,
        palette: [0x38bdf8, 0x4ade80, 0xfacc15, 0xf87171, 0xfb923c, 0xffffff, 0x60a5fa, 0xa78bfa],
        pos: [1.02, 0.06, -storeD * 0.5 + 0.48],
      });
      const gondolaFront = api.addDisplayRack(THREE, storeGroup, {
        variant: 'store-gondola',
        width: 2.15,
        height: 1.46,
        depth: 0.46,
        tiers: 4,
        frameColor: 0xf5ebd6,
        lightColor: 0xffd27d,
        lightIntensity: 1.65,
        pos: [1.95, 0.06, 1.15],
      });
      const gondolaMid = api.addDisplayRack(THREE, storeGroup, {
        variant: 'store-gondola',
        width: 2.25,
        height: 1.56,
        depth: 0.52,
        tiers: 4,
        frameColor: 0xf5ebd6,
        lightColor: 0xffd27d,
        lightIntensity: 1.55,
        pos: [1.65, 0.06, -0.25],
      });
      const sideMagRack = api.addDisplayRack(THREE, storeGroup, {
        variant: 'store-gondola',
        width: 2.10,
        height: 1.42,
        depth: 0.42,
        tiers: 4,
        frameColor: 0xf5ebd6,
        lightColor: 0xffd27d,
        lightIntensity: 1.60,
        pos: [storeW * 0.5 - 0.42, 0.06, 0.25],
        rotY: -Math.PI * 0.5,
      });

      const counterWood = api.createCraftMaterial(THREE, { color: 0xd9a46c, roughness: 0.55 });
      const counterTop = api.createCraftMaterial(THREE, { color: 0xf6efe2, roughness: 0.35 });
      api.addBox(THREE, storeGroup, 1.95, 0.96, 0.68, counterWood, [-2.05, 0.54, -0.45], { edges: true });
      api.addBox(THREE, storeGroup, 2.02, 0.06, 0.74, counterTop, [-2.05, 1.05, -0.45], { edges: true });
      const posScreenMat = api.createCraftMaterial(THREE, { color: 0x93e5ff, emissive: 0x38bdf8, emissiveIntensity: 1.35, roughness: 0.2 });
      api.addBox(THREE, storeGroup, 0.34, 0.28, 0.16, darkMullionMat, [-1.55, 1.22, -0.38], { edges: true });
      api.addBox(THREE, storeGroup, 0.28, 0.20, 0.03, posScreenMat, [-1.55, 1.24, -0.29], { castShadow: false });
      const hotCaseMat = api.createCraftMaterial(THREE, { color: 0xffcf70, emissive: 0xff9f2e, emissiveIntensity: 1.45, roughness: 0.25 });
      api.addBox(THREE, storeGroup, 0.46, 0.34, 0.36, hotCaseMat, [-2.35, 1.25, -0.38], { edges: true });
      const cigBackRack = api.addDisplayRack(THREE, storeGroup, {
        variant: 'store-gondola',
        width: 1.85,
        height: 1.95,
        depth: 0.34,
        tiers: 5,
        frameColor: 0x3a2e28,
        lightColor: 0xffcf7d,
        lightIntensity: 1.45,
        pos: [-2.10, 0.06, -storeD * 0.5 + 0.42],
      });

      const makePosterMat = (bgHex, accentHex, topTxt, mainTxt, priceTxt) => {
        const tex = api.makeCanvasTexture(THREE, 160, 224, (ctx, w, h) => {
          ctx.fillStyle = '#fff9ee';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = bgHex;
          ctx.fillRect(10, 10, w - 20, h - 20);
          ctx.fillStyle = accentHex;
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.44, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 20px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(topTxt, w * 0.5, 42);
          ctx.fillStyle = '#1d2433';
          ctx.font = 'bold 22px sans-serif';
          ctx.fillText(mainTxt, w * 0.5, h * 0.74);
          ctx.fillStyle = '#d9381e';
          ctx.font = 'bold 24px sans-serif';
          ctx.fillText(priceTxt, w * 0.5, h * 0.90);
        });
        return api.createCraftMaterial(THREE, { map: tex, emissiveMap: tex, emissive: 0xfff0d4, emissiveIntensity: 0.88, roughness: 0.3 });
      };

      api.addBox(THREE, storeGroup, 0.46, 0.64, 0.02, makePosterMat('#2b3c54', '#eab308', '夜の珈琲', 'HOT CAFE', '100円'), [-2.68, 1.72, storeD * 0.5 - 0.05], { castShadow: false });
      api.addBox(THREE, storeGroup, 0.46, 0.64, 0.02, makePosterMat('#f59e0b', '#1e293b', 'おにぎり', 'ONIGIRI', '¥120'), [-1.36, 1.66, storeD * 0.5 - 0.05], { castShadow: false });
      api.addBox(THREE, storeGroup, 0.48, 0.68, 0.02, makePosterMat('#38bdf8', '#fde047', '夏ソーダ', 'NEW SODA', '新発売'), [2.82, 1.56, storeD * 0.5 - 0.05], { castShadow: false });
      api.addBox(THREE, storeGroup, 0.02, 0.64, 0.46, makePosterMat('#fb7185', '#fef08a', '限定スイーツ', 'PUDDING', '¥180'), [storeW * 0.5 - 0.05, 1.66, 0.68], { castShadow: false });

      const buildFasciaTexture = (isFront, accentHex) => api.makeCanvasTexture(THREE, 1024, 220, (ctx, w, h) => {
        ctx.fillStyle = '#fff9ed';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = accentHex || '#ff662e';
        ctx.fillRect(0, 0, w, 34);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(0, 34, w, 16);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(0, h - 34, w, 34);

        const drawLogo = (cx, cy, r) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(-r * 0.12, 0, r * 0.72, 0.35, Math.PI * 1.75);
          ctx.arc(r * 0.18, -r * 0.08, r * 0.55, Math.PI * 1.68, 0.42, true);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(r * 0.14, r * 0.16, r * 0.30, r * 0.34, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(r * 0.04, -r * 0.28, r * 0.09, r * 0.24, -0.15, 0, Math.PI * 2);
          ctx.ellipse(r * 0.24, -r * 0.28, r * 0.09, r * 0.24, 0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        };

        if (isFront) {
          ctx.fillStyle = accentHex || '#ff662e';
          ctx.fillRect(0, 56, 175, 118);
          ctx.fillRect(w - 190, 56, 190, 118);
          ctx.fillStyle = '#10b981';
          ctx.fillRect(0, 134, 175, 40);
          ctx.fillRect(w - 190, 134, 190, 40);
          drawLogo(242, h * 0.5, 48);
          ctx.fillStyle = '#1e293b';
          ctx.font = 'bold 62px sans-serif';
          ctx.textBaseline = 'middle';
          ctx.fillText('つきみマート', 306, h * 0.52);

          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.ellipse(764, h * 0.52, 44, 36, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 32px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('24', 764, h * 0.46);
          ctx.font = 'bold 15px sans-serif';
          ctx.fillText('OPEN', 764, h * 0.67);
        } else {
          drawLogo(180, h * 0.5, 50);
          ctx.fillStyle = '#1e293b';
          ctx.font = 'bold 70px sans-serif';
          ctx.textBaseline = 'middle';
          ctx.fillText('TSUKIMI', 258, h * 0.52);
          ctx.fillStyle = accentHex || '#ff662e';
          ctx.fillText('MART', 575, h * 0.52);
        }
      });

      const frontFasciaTex = buildFasciaTexture(true, params.fasciaAccent);
      const sideFasciaTex = buildFasciaTexture(false, params.fasciaAccent);
      const frontFasciaMat = api.createCraftMaterial(THREE, {
        map: frontFasciaTex,
        emissiveMap: frontFasciaTex,
        emissive: 0xfff5e4,
        emissiveIntensity: 1.18,
        roughness: 0.24,
      });
      const sideFasciaMat = api.createCraftMaterial(THREE, {
        map: sideFasciaTex,
        emissiveMap: sideFasciaTex,
        emissive: 0xfff5e4,
        emissiveIntensity: 1.14,
        roughness: 0.24,
      });

      const canopyBoxMat = api.createCraftMaterial(THREE, { color: 0xe8ecf2, roughness: 0.45 });
      api.addBox(THREE, storeGroup, storeW + 0.34, 0.86, storeD + 0.34, canopyBoxMat, [0, 3.02, 0], { edges: true });
      api.addBox(THREE, storeGroup, storeW + 0.38, 0.82, 0.05, frontFasciaMat, [0, 3.02, storeD * 0.5 + 0.17], { castShadow: false });
      api.addBox(THREE, storeGroup, 0.05, 0.82, storeD + 0.38, sideFasciaMat, [storeW * 0.5 + 0.17, 3.02, 0], { castShadow: false });
      api.addBox(THREE, storeGroup, 0.05, 0.82, 0.95, frontFasciaMat, [-storeW * 0.5 - 0.17, 3.02, storeD * 0.5 - 0.30], { castShadow: false });

      const soffitBulbMat = api.createCraftMaterial(THREE, { color: 0xfff7dc, emissive: 0xffc86b, emissiveIntensity: 2.2, roughness: 0.15 });
      for (let bx = -2.8; bx <= 2.8; bx += 0.92) {
        api.addCylinder(THREE, storeGroup, 0.07, 0.07, 0.03, 12, soffitBulbMat, [bx, 2.58, storeD * 0.5 + 0.05], { castShadow: false });
      }
      for (let bz = -1.8; bz <= 1.8; bz += 0.92) {
        api.addCylinder(THREE, storeGroup, 0.07, 0.07, 0.03, 12, soffitBulbMat, [storeW * 0.5 + 0.05, 2.58, bz], { castShadow: false });
      }

      api.addBox(THREE, storeGroup, storeW - 0.16, 0.14, storeD - 0.16, roofSlabMat, [0, 3.44, 0]);
      const pThick = 0.20;
      const pH = 0.30;
      api.addBox(THREE, storeGroup, storeW + 0.38, pH, pThick, parapetCapMat, [0, 3.58, storeD * 0.5 + 0.09], { edges: true });
      api.addBox(THREE, storeGroup, storeW + 0.38, pH, pThick, parapetCapMat, [0, 3.58, -storeD * 0.5 - 0.09], { edges: true });
      api.addBox(THREE, storeGroup, pThick, pH, storeD + 0.18, parapetCapMat, [-storeW * 0.5 - 0.09, 3.58, 0], { edges: true });
      api.addBox(THREE, storeGroup, pThick, pH, storeD + 0.18, parapetCapMat, [storeW * 0.5 + 0.09, 3.58, 0], { edges: true });

      const railMetalMat = api.createCraftMaterial(THREE, { color: 0x9aa8be, roughness: 0.42, metalness: 0.48 });
      for (let rx = -3.1; rx <= 3.1; rx += 0.78) {
        api.addCylinder(THREE, storeGroup, 0.02, 0.02, 0.42, 8, railMetalMat, [rx, 3.92, -storeD * 0.5 - 0.08]);
      }
      api.addBox(THREE, storeGroup, 6.3, 0.035, 0.035, railMetalMat, [0, 4.12, -storeD * 0.5 - 0.08]);
      api.addBox(THREE, storeGroup, 6.3, 0.025, 0.025, railMetalMat, [0, 3.94, -storeD * 0.5 - 0.08]);

      const hvacBodyMat = api.createCraftMaterial(THREE, { color: 0xdbe2ec, roughness: 0.48 });
      const hvacGrilleMat = api.createCraftMaterial(THREE, { color: 0x1e2636, roughness: 0.5 });
      const hvacFans = [];
      for (let u = 0; u < 2; u++) {
        const hx = -1.15 + u * 1.18;
        const hz = -1.45;
        api.addBox(THREE, storeGroup, 0.96, 0.10, 0.46, darkMullionMat, [hx, 3.55, hz]);
        api.addBox(THREE, storeGroup, 0.92, 0.72, 0.42, hvacBodyMat, [hx, 3.95, hz], { edges: true });
        api.addCylinder(THREE, storeGroup, 0.25, 0.25, 0.04, 18, hvacGrilleMat, [hx - 0.12, 3.95, hz + 0.20], { rot: [Math.PI * 0.5, 0, 0] });
        const fan = new THREE.Group();
        fan.position.set(hx - 0.12, 3.95, hz + 0.225);
        storeGroup.add(fan);
        for (let b = 0; b < 4; b++) {
          api.addBox(THREE, fan, 0.40, 0.065, 0.015, railMetalMat, [0, 0, 0], { rot: [0, 0, (b * Math.PI) / 4], castShadow: false });
        }
        hvacFans.push(fan);
      }
      api.addBox(THREE, storeGroup, 1.35, 0.22, 1.15, parapetCapMat, [1.85, 3.60, -0.75], { edges: true });
      api.addBox(THREE, storeGroup, 0.86, 0.06, 0.86, darkMullionMat, [0.42, 3.53, -0.45], { edges: true });
      api.addCylinder(THREE, storeGroup, 0.15, 0.12, 0.26, 12, parapetCapMat, [-2.45, 3.62, -0.55]);
      api.addCylinder(THREE, storeGroup, 0.15, 0.12, 0.26, 12, parapetCapMat, [1.55, 3.62, 1.05]);

      const vendGroup = new THREE.Group();
      vendGroup.position.set(-4.35, 0.17, 0.18);
      root.add(vendGroup);
      const vendRedMat = api.createCraftMaterial(THREE, { color: 0xe03e36, roughness: 0.36 });
      api.addBox(THREE, vendGroup, 1.18, 2.08, 0.78, vendRedMat, [0, 1.04, 0], { edges: true });
      const vendTex = api.makeCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#fff9eb';
        ctx.fillRect(0, 0, w, h);
        const cols = ['#ef4444', '#38bdf8', '#22c55e', '#f59e0b', '#a855f7', '#fb7185'];
        for (let r = 0; r < 3; r++) {
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(10, 68 + r * 68, w - 20, 8);
          for (let c = 0; c < 7; c++) {
            ctx.fillStyle = cols[(r * 3 + c) % cols.length];
            ctx.fillRect(18 + c * 32, 22 + r * 68, 22, 44);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(20 + c * 32, 32 + r * 68, 18, 12);
          }
        }
      });
      const vendDisplayMat = api.createCraftMaterial(THREE, {
        map: vendTex,
        emissiveMap: vendTex,
        emissive: 0xfff3d6,
        emissiveIntensity: 1.35,
        roughness: 0.2,
      });
      api.addBox(THREE, vendGroup, 0.96, 1.12, 0.04, vendDisplayMat, [-0.04, 1.36, 0.39], { castShadow: false });
      api.addBox(THREE, vendGroup, 0.76, 0.24, 0.06, darkMullionMat, [-0.08, 0.38, 0.38]);

      const bikeGroup = new THREE.Group();
      bikeGroup.position.set(-2.95, 0.17, 1.52);
      bikeGroup.rotation.y = 0.16;
      root.add(bikeGroup);
      const bikeTealMat = api.createCraftMaterial(THREE, { color: 0x2fa8b8, roughness: 0.32, metalness: 0.38 });
      const tireMat = api.createCraftMaterial(THREE, { color: 0x1a202c, roughness: 0.78 });
      const chromeMat = api.createCraftMaterial(THREE, { color: 0xdbe4f0, roughness: 0.24, metalness: 0.75 });
      const leatherMat = api.createCraftMaterial(THREE, { color: 0x7c4728, roughness: 0.6 });

      for (const wx of [-0.46, 0.46]) {
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.036, 10, 24), tireMat);
        wheel.position.set(wx, 0.33, 0);
        wheel.castShadow = true;
        bikeGroup.add(wheel);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.015, 8, 24), chromeMat);
        rim.position.set(wx, 0.33, 0);
        bikeGroup.add(rim);
        for (let sp = 0; sp < 8; sp++) {
          api.addCylinder(THREE, bikeGroup, 0.006, 0.006, 0.52, 6, chromeMat, [wx, 0.33, 0], { rot: [0, 0, (sp * Math.PI) / 8], castShadow: false });
        }
      }
      api.addCylinder(THREE, bikeGroup, 0.022, 0.022, 0.62, 8, bikeTealMat, [-0.14, 0.56, 0], { rot: [0, 0, 0.22] });
      api.addCylinder(THREE, bikeGroup, 0.022, 0.022, 0.66, 8, bikeTealMat, [0.34, 0.62, 0], { rot: [0, 0, 0.24] });
      api.addCylinder(THREE, bikeGroup, 0.020, 0.020, 0.58, 8, bikeTealMat, [0.08, 0.52, 0], { rot: [0, 0, -0.92] });
      api.addCylinder(THREE, bikeGroup, 0.018, 0.018, 0.42, 8, bikeTealMat, [-0.28, 0.44, 0], { rot: [0, 0, 1.25] });
      api.addBox(THREE, bikeGroup, 0.22, 0.07, 0.14, leatherMat, [-0.18, 0.88, 0], { edges: true });
      api.addCylinder(THREE, bikeGroup, 0.016, 0.016, 0.40, 8, chromeMat, [0.27, 0.96, 0], { rot: [Math.PI * 0.5, 0, 0] });
      api.addBox(THREE, bikeGroup, 0.24, 0.20, 0.28, darkMullionMat, [0.43, 0.80, 0], { edges: true });

      const matTex = api.makeCanvasTexture(THREE, 256, 128, (ctx, w, h) => {
        ctx.fillStyle = '#1f523b';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 6;
        ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(54, h * 0.5, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef9c3';
        ctx.font = 'bold 26px sans-serif';
        ctx.fillText('TSUKIMI', 94, 58);
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText('M A R T', 102, 92);
      });
      api.addBox(THREE, root, 1.48, 0.025, 0.82, api.createCraftMaterial(THREE, { map: matTex, roughness: 0.85 }), [-0.52, 0.182, 1.62]);

      const umbStand = new THREE.Group();
      umbStand.position.set(0.55, 0.17, 1.32);
      root.add(umbStand);
      api.addBox(THREE, umbStand, 0.44, 0.52, 0.32, railMetalMat, [0, 0.26, 0], { edges: true });
      const umbColors = [0xfacc15, 0x38bdf8, 0xf97316, 0xf43f5e];
      for (let u = 0; u < 4; u++) {
        const umbMat = api.createCraftMaterial(THREE, { color: umbColors[u], roughness: 0.42 });
        const ux = -0.12 + u * 0.08;
        api.addCylinder(THREE, umbStand, 0.035, 0.015, 0.76, 8, umbMat, [ux, 0.54, (u % 2) * 0.06 - 0.03], { rot: [0.08 * (u - 1.5), 0, -0.09 * (u - 1.5)] });
      }

      const catBoxGroup = new THREE.Group();
      catBoxGroup.position.set(1.92, 0.17, 1.42);
      catBoxGroup.rotation.y = -0.18;
      root.add(catBoxGroup);
      const cardboardMat = api.createCraftMaterial(THREE, { color: 0xc98c50, roughness: 0.76 });
      const cardboardDarkMat = api.createCraftMaterial(THREE, { color: 0x8a5b30, roughness: 0.85 });
      const mikanTex = api.makeCanvasTexture(THREE, 192, 96, (ctx, w, h) => {
        ctx.fillStyle = '#c98c50';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#fff9ed';
        ctx.fillRect(14, 14, w - 28, h - 28);
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 4;
        ctx.strokeRect(18, 18, w - 36, h - 36);
        ctx.fillStyle = '#d9481e';
        ctx.font = 'bold 34px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('みかん', w * 0.5, h * 0.52);
      });
      const bw = 0.72, bh = 0.36, bd = 0.56, bt = 0.034;
      api.addBox(THREE, catBoxGroup, bw, 0.035, bd, cardboardDarkMat, [0, 0.018, 0]);
      api.addBox(THREE, catBoxGroup, bw, bh, bt, cardboardMat, [0, bh * 0.5, bd * 0.5 - bt * 0.5], { edges: true });
      api.addBox(THREE, catBoxGroup, bw, bh, bt, cardboardMat, [0, bh * 0.5, -bd * 0.5 + bt * 0.5], { edges: true });
      api.addBox(THREE, catBoxGroup, bt, bh, bd - bt * 2, cardboardMat, [-bw * 0.5 + bt * 0.5, bh * 0.5, 0], { edges: true });
      api.addBox(THREE, catBoxGroup, bt, bh, bd - bt * 2, cardboardMat, [bw * 0.5 - bt * 0.5, bh * 0.5, 0], { edges: true });
      api.addBox(THREE, catBoxGroup, 0.50, 0.23, 0.015, api.createCraftMaterial(THREE, { map: mikanTex, roughness: 0.65 }), [0, bh * 0.48, bd * 0.5 + 0.009]);
      api.addBox(THREE, catBoxGroup, 0.16, 0.025, bd - 0.04, cardboardMat, [-bw * 0.5 - 0.06, bh + 0.01, 0], { rot: [0, 0, 0.52] });
      api.addBox(THREE, catBoxGroup, 0.16, 0.025, bd - 0.04, cardboardMat, [bw * 0.5 + 0.06, bh + 0.01, 0], { rot: [0, 0, -0.52] });
      api.addBox(THREE, catBoxGroup, bw - 0.09, 0.07, bd - 0.09, api.createCraftMaterial(THREE, { color: 0xf1e4cc, roughness: 0.88 }), [0, 0.06, 0]);

      const gingerMat = api.createCraftMaterial(THREE, { color: 0xf59238, roughness: 0.54 });
      const creamCatMat = api.createCraftMaterial(THREE, { color: 0xfff8ec, roughness: 0.62 });
      const pinkMat = api.createCraftMaterial(THREE, { color: 0xf497a9, roughness: 0.48 });
      const eyeDarkMat = api.createCraftMaterial(THREE, { color: 0x141822, roughness: 0.12 });
      const eyeGlintMat = api.createCraftMaterial(THREE, { color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.95, roughness: 0.1 });

      const catBody = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), gingerMat);
      catBody.scale.set(1.04, 0.88, 0.95);
      catBody.position.set(0, 0.24, -0.02);
      catBoxGroup.add(catBody);
      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), creamCatMat);
      chest.position.set(0, 0.25, 0.09);
      catBoxGroup.add(chest);
      for (const px of [-0.11, 0.11]) {
        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), creamCatMat);
        paw.scale.set(1.0, 0.68, 1.35);
        paw.position.set(px, bh + 0.016, bd * 0.5 + 0.015);
        catBoxGroup.add(paw);
      }
      const catHead = new THREE.Group();
      catHead.position.set(0, bh + 0.145, 0.08);
      catBoxGroup.add(catHead);
      const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.175, 18, 14), gingerMat);
      headSphere.scale.set(1.12, 0.95, 1.0);
      catHead.add(headSphere);
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), creamCatMat);
      muzzle.scale.set(1.22, 0.78, 0.85);
      muzzle.position.set(0, -0.045, 0.135);
      catHead.add(muzzle);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), pinkMat);
      nose.position.set(0, -0.02, 0.195);
      catHead.add(nose);
      for (const ex of [-1, 1]) {
        api.addCylinder(THREE, catHead, 0.008, 0.072, 0.145, 4, gingerMat, [ex * 0.115, 0.155, 0.01], { rot: [0.10, ex * 0.35, ex * -0.32] });
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), eyeDarkMat);
        eye.position.set(ex * 0.072, 0.018, 0.156);
        catHead.add(eye);
        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.010, 6, 6), eyeGlintMat);
        glint.position.set(ex * 0.072 - 0.008, 0.028, 0.180);
        catHead.add(glint);
      }
      const catTail = new THREE.Group();
      catTail.position.set(0.20, bh - 0.02, -0.04);
      catBoxGroup.add(catTail);
      api.addCylinder(THREE, catTail, 0.032, 0.036, 0.24, 10, gingerMat, [0.08, 0.09, 0.0], { rot: [0, 0, -0.58] });

      const recycleMat = api.createCraftMaterial(THREE, { color: 0xd9e2f2, roughness: 0.42 });
      const recycleTopMat = api.createCraftMaterial(THREE, { color: 0x3b82f6, roughness: 0.38 });
      api.addBox(THREE, root, 0.46, 0.78, 0.56, recycleMat, [3.16, 0.56, 0.72], { edges: true });
      api.addBox(THREE, root, 0.48, 0.14, 0.58, recycleTopMat, [3.16, 0.98, 0.72], { edges: true });

      const planterBoxMat = api.createCraftMaterial(THREE, { color: 0x8b5a36, roughness: 0.75 });
      const leafBushMat = api.createCraftMaterial(THREE, { color: 0x2f855a, roughness: 0.72 });
      const bloomCols = [0x93c5fd, 0xf472b6, 0xc4b5fd, 0xfde047];
      const planterSpecs = [
        [-3.82, 1.72, 0.88, 0],
        [1.14, 1.36, 0.78, 0],
        [2.22, 2.25, 0.68, 0],
        [3.18, -0.25, 0.86, Math.PI * 0.5],
      ];
      for (let p = 0; p < planterSpecs.length; p++) {
        const [px, pz, pw, ry] = planterSpecs[p];
        const pg = new THREE.Group();
        pg.position.set(px, 0.17, pz);
        pg.rotation.y = ry;
        root.add(pg);
        api.addBox(THREE, pg, pw, 0.28, 0.36, planterBoxMat, [0, 0.14, 0], { edges: true });
        for (let b = 0; b < 3; b++) {
          const bx = (b - 1) * (pw * 0.28);
          const bush = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), leafBushMat);
          bush.position.set(bx, 0.33, 0);
          pg.add(bush);
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), api.createCraftMaterial(THREE, { color: bloomCols[(p + b) % bloomCols.length], roughness: 0.55 }));
          fl.position.set(bx, 0.42, 0.03);
          pg.add(fl);
        }
      }

      const guardMat = api.createCraftMaterial(THREE, { color: 0xeef3fa, roughness: 0.35, metalness: 0.25 });
      const buildGuardSegment = (x0, z0, x1, z1) => {
        const dx = x1 - x0, dz = z1 - z0;
        const len = Math.hypot(dx, dz);
        const ang = Math.atan2(dx, dz);
        const g = new THREE.Group();
        g.position.set((x0 + x1) * 0.5, 0.17, (z0 + z1) * 0.5);
        g.rotation.y = ang;
        root.add(g);
        for (const s of [-len * 0.46, 0, len * 0.46]) {
          api.addCylinder(THREE, g, 0.032, 0.032, 0.58, 8, guardMat, [0, 0.29, s]);
        }
        api.addBox(THREE, g, 0.045, 0.05, len, guardMat, [0, 0.52, 0]);
        api.addBox(THREE, g, 0.040, 0.04, len, guardMat, [0, 0.32, 0]);
      };
      buildGuardSegment(-4.65, 2.52, -2.15, 2.52);
      buildGuardSegment(1.65, 2.52, 3.55, 2.52);
      buildGuardSegment(3.58, 2.48, 3.58, 0.65);

      const bollardMat = api.createCraftMaterial(THREE, { color: 0xe04f33, roughness: 0.45 });
      for (const bx of [-1.45, -0.55, 0.35]) {
        api.addCylinder(THREE, root, 0.048, 0.052, 0.56, 10, bollardMat, [bx, 0.45, 2.52]);
        api.addCylinder(THREE, root, 0.051, 0.051, 0.12, 10, guardMat, [bx, 0.55, 2.52]);
      }

      const coneMat = api.createCraftMaterial(THREE, { color: 0xf9632c, roughness: 0.48 });
      for (const [cx, cz] of [[-5.75, 2.38], [3.54, -1.62]]) {
        api.addBox(THREE, root, 0.34, 0.04, 0.34, darkMullionMat, [cx, 0.19, cz]);
        api.addCylinder(THREE, root, 0.035, 0.13, 0.48, 12, coneMat, [cx, 0.44, cz]);
        api.addCylinder(THREE, root, 0.072, 0.095, 0.12, 12, guardMat, [cx, 0.45, cz]);
      }

      const pylon = new THREE.Group();
      pylon.position.set(-5.32, 0.17, 1.48);
      pylon.rotation.y = 0.10;
      root.add(pylon);
      api.addCylinder(THREE, pylon, 0.085, 0.095, 4.35, 12, darkMullionMat, [-0.46, 2.17, 0]);
      api.addCylinder(THREE, pylon, 0.085, 0.095, 4.35, 12, darkMullionMat, [0.46, 2.17, 0]);

      const pylonMainTex = api.makeCanvasTexture(THREE, 256, 280, (ctx, w, h) => {
        ctx.fillStyle = '#fff9ed';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 8;
        ctx.strokeRect(4, 4, w - 8, h - 8);
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(w * 0.5, 108, 68, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(w * 0.45, 108, 50, 0.3, Math.PI * 1.75);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(w * 0.55, 120, 22, 25, 0, 0, Math.PI * 2);
        ctx.ellipse(w * 0.49, 86, 6, 18, -0.1, 0, Math.PI * 2);
        ctx.ellipse(w * 0.61, 86, 6, 18, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 34px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('つきみマート', w * 0.5, 232);
      });
      const pylonTopMat = api.createCraftMaterial(THREE, {
        map: pylonMainTex,
        emissiveMap: pylonMainTex,
        emissive: 0xfff3db,
        emissiveIntensity: 1.25,
        roughness: 0.24,
      });
      api.addBox(THREE, pylon, 1.22, 1.32, 0.28, pylonTopMat, [0, 3.86, 0], { edges: true });

      const makeStripSign = (bg, txt) => {
        const tex = api.makeCanvasTexture(THREE, 256, 72, (ctx, w, h) => {
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 34px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(txt, w * 0.5, h * 0.52);
        });
        return api.createCraftMaterial(THREE, { map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 1.12, roughness: 0.25 });
      };
      api.addBox(THREE, pylon, 1.18, 0.34, 0.24, makeStripSign('#f9632c', '24 時間営業'), [0, 2.95, 0], { edges: true });
      api.addBox(THREE, pylon, 1.18, 0.34, 0.24, makeStripSign('#10b981', '酒 たばこ ATM'), [0, 2.54, 0], { edges: true });
      api.addBox(THREE, pylon, 0.84, 0.34, 0.24, makeStripSign('#3b82f6', 'P  ◀'), [0.12, 2.12, 0], { edges: true });

      const odenTex = api.makeCanvasTexture(THREE, 160, 210, (ctx, w, h) => {
        ctx.fillStyle = '#e0531f';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#fff5dc';
        ctx.lineWidth = 6;
        ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.fillStyle = '#fff9eb';
        ctx.font = 'bold 34px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('おでん', w * 0.5, 68);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(w * 0.5, 118, 26, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = '#fff9eb';
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText('70円~', w * 0.5, 180);
      });
      api.addBox(THREE, pylon, 0.54, 0.72, 0.18, api.createCraftMaterial(THREE, { map: odenTex, emissiveMap: odenTex, emissive: 0xfff0d4, emissiveIntensity: 1.12, roughness: 0.28 }), [-0.46, 1.18, 0], { edges: true });

      const sigPole = new THREE.Group();
      sigPole.position.set(3.46, 0.17, 1.18);
      root.add(sigPole);
      const poleSteelMat = api.createCraftMaterial(THREE, { color: 0x7b8ba3, roughness: 0.42, metalness: 0.45 });
      api.addCylinder(THREE, sigPole, 0.095, 0.115, 4.55, 12, poleSteelMat, [0, 2.27, 0]);
      api.addCylinder(THREE, sigPole, 0.055, 0.055, 1.55, 10, poleSteelMat, [0.72, 4.28, 0], { rot: [0, 0, Math.PI * 0.5] });

      const streetLampMat = api.createCraftMaterial(THREE, { color: 0xfff7d6, emissive: 0xffd584, emissiveIntensity: 2.1, roughness: 0.15 });
      api.addBox(THREE, sigPole, 0.62, 0.12, 0.28, poleSteelMat, [1.18, 4.44, 0], { edges: true });
      api.addBox(THREE, sigPole, 0.52, 0.05, 0.22, streetLampMat, [1.18, 4.37, 0], { castShadow: false });
      const lampHalo = api.createLightGlowSprite(THREE, '#ffe094', 2.4, 0.48);
      lampHalo.position.set(1.18, 4.28, 0);
      sigPole.add(lampHalo);

      api.addBox(THREE, sigPole, 1.08, 0.36, 0.34, darkMullionMat, [1.58, 4.02, 0], { edges: true });
      const sigGreenMat = api.createCraftMaterial(THREE, { color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.8, roughness: 0.2 });
      const sigAmberMat = api.createCraftMaterial(THREE, { color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.15, roughness: 0.2 });
      const sigRedMat = api.createCraftMaterial(THREE, { color: 0xf87171, emissive: 0xef4444, emissiveIntensity: 0.15, roughness: 0.2 });
      api.addCylinder(THREE, sigPole, 0.10, 0.10, 0.06, 14, sigGreenMat, [1.26, 4.02, 0.16], { rot: [Math.PI * 0.5, 0, 0], castShadow: false });
      api.addCylinder(THREE, sigPole, 0.10, 0.10, 0.06, 14, sigAmberMat, [1.58, 4.02, 0.16], { rot: [Math.PI * 0.5, 0, 0], castShadow: false });
      api.addCylinder(THREE, sigPole, 0.10, 0.10, 0.06, 14, sigRedMat, [1.90, 4.02, 0.16], { rot: [Math.PI * 0.5, 0, 0], castShadow: false });

      const speedTex = api.makeCanvasTexture(THREE, 128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(64, 64, 58, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 14;
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 52px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('30', 64, 67);
      });
      api.addCylinder(THREE, sigPole, 0.26, 0.26, 0.04, 20, api.createCraftMaterial(THREE, { map: speedTex, roughness: 0.4 }), [0, 2.75, 0.12], { rot: [Math.PI * 0.5, 0, 0] });

      const wardTex = api.makeCanvasTexture(THREE, 256, 84, (ctx, w, h) => {
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.strokeRect(5, 5, w - 10, h - 10);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 34px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('月見町 三丁目', w * 0.5, h * 0.52);
      });
      api.addBox(THREE, sigPole, 0.78, 0.26, 0.04, api.createCraftMaterial(THREE, { map: wardTex, roughness: 0.4 }), [0, 2.28, 0.12]);

      const utilMat = api.createCraftMaterial(THREE, { color: 0x62718a, roughness: 0.65 });
      const pL = [-3.35, 0.17, -4.85];
      const pR = [3.15, 0.17, -4.85];
      for (const [ux, uy, uz] of [pL, pR]) {
        api.addCylinder(THREE, root, 0.11, 0.15, 6.35, 12, utilMat, [ux, uy + 3.15, uz], { edges: true });
        api.addBox(THREE, root, 1.18, 0.08, 0.08, utilMat, [ux, uy + 5.85, uz]);
        api.addBox(THREE, root, 1.18, 0.08, 0.08, utilMat, [ux, uy + 5.35, uz]);
        api.addCylinder(THREE, root, 0.18, 0.18, 0.56, 12, railMetalMat, [ux + 0.24, uy + 4.55, uz + 0.16], { edges: true });
      }
      for (const offX of [-0.45, -0.15, 0.15, 0.45]) {
        api.addHangingWire(THREE, root, [pL[0] + offX, 6.02, pL[2]], [pR[0] + offX, 6.02, pR[2]], 0.34, 0x172033, 0.016);
        api.addHangingWire(THREE, root, [pL[0] + offX, 5.52, pL[2]], [pR[0] + offX, 5.52, pR[2]], 0.28, 0x172033, 0.014);
      }

      api.addFoliageTree(THREE, root, { kind: 'maple', foliageColor: 0x26545c, trunkColor: 0x2b2634, scale: 0.92, pos: [-1.85, 0.17, -4.75] });
      api.addFoliageTree(THREE, root, { kind: 'maple', foliageColor: 0x26545c, trunkColor: 0x2b2634, scale: 0.85, pos: [1.95, 0.17, -4.72] });

      const rippleSpots = [
        [-4.2, 4.2], [-2.1, 4.8], [0.2, 4.5], [2.4, 4.9], [4.8, 3.8],
        [5.2, 1.2], [5.4, -1.6], [4.9, -3.8], [-5.4, 3.6], [1.2, 3.4],
      ];
      const ripples = api.createRippleOverlaySystem(THREE, rippleSpots, 0.072);
      root.add(ripples.group);

      const rain = api.createFullscreenRainSystem(THREE, 720, 22, 14);
      root.add(rain.lines);

      const sakura = api.createAtmosphericParticles(THREE, root, {
        count: 68,
        color: 0xffc4d8,
        size: 0.055,
        bounds: [14, 7, 12],
        center: [0, 3.5, 0],
      });

      return {
        lights,
        roadReflector,
        frontFasciaMat,
        sideFasciaMat,
        pylonTopMat,
        ceilingGlowMat,
        vendDisplayMat,
        streetLampMat,
        lampHalo,
        sigGreenMat,
        sigAmberMat,
        sigRedMat,
        hvacFans,
        catHead,
        catTail,
        ripples,
        rain,
        sakura,
        racks: [coolerRack, gondolaFront, gondolaMid, sideMagRack, cigBackRack],
        lastAccent: params.fasciaAccent,
        buildFasciaTexture,
        THREE,
        skyState: '',
      };
    },

    update({ rig, dt, time, state, params, setSky }) {
      if (rig.skyState !== state) {
        rig.skyState = state;
        if (state === 'golden_dusk') {
          setSky('#281e42', '#78405d', '#1c152e');
          rig.lights.key.color.setHex(0xffb270);
          rig.lights.key.intensity = 1.82;
          rig.lights.hemi.intensity = 1.06;
        } else if (state === 'sakura_drizzle') {
          setSky('#171a36', '#332e5c', '#101226');
          rig.lights.key.color.setHex(0xe5caff);
          rig.lights.key.intensity = 1.28;
          rig.lights.hemi.intensity = 0.92;
        } else if (state === 'dawn_mist') {
          setSky('#1f395e', '#487ea3', '#13233b');
          rig.lights.key.color.setHex(0xd8eeff);
          rig.lights.key.intensity = 1.68;
          rig.lights.hemi.intensity = 1.14;
        } else {
          setSky('#0d1830', '#1c3158', '#0a1224');
          rig.lights.key.color.setHex(0xc4dcff);
          rig.lights.key.intensity = 1.20;
          rig.lights.hemi.intensity = 0.92;
        }
      }

      if (params.fasciaAccent && params.fasciaAccent !== rig.lastAccent) {
        rig.lastAccent = params.fasciaAccent;
        const fTex = rig.buildFasciaTexture(true, params.fasciaAccent);
        const sTex = rig.buildFasciaTexture(false, params.fasciaAccent);
        if (rig.frontFasciaMat.map) rig.frontFasciaMat.map.dispose();
        if (rig.sideFasciaMat.map) rig.sideFasciaMat.map.dispose();
        rig.frontFasciaMat.map = fTex;
        rig.frontFasciaMat.emissiveMap = fTex;
        rig.sideFasciaMat.map = sTex;
        rig.sideFasciaMat.emissiveMap = sTex;
        rig.frontFasciaMat.needsUpdate = true;
        rig.sideFasciaMat.needsUpdate = true;
      }

      const warmth = params.storeWarmth ?? 1.12;
      const rainAmt = state === 'golden_dusk' ? (params.rainAmount ?? 0.95) * 0.25 : (params.rainAmount ?? 0.95);
      const refl = params.wetReflection ?? 0.88;

      rig.roadReflector.setReflectivity(refl);
      rig.roadReflector.setRippleAmp(0.0011 + rainAmt * 0.0016);

      rig.frontFasciaMat.emissiveIntensity = 1.18 * warmth;
      rig.sideFasciaMat.emissiveIntensity = 1.14 * warmth;
      rig.pylonTopMat.emissiveIntensity = 1.22 * warmth;
      rig.ceilingGlowMat.emissiveIntensity = 2.25 * warmth;
      rig.vendDisplayMat.emissiveIntensity = 1.32 * warmth;
      rig.streetLampMat.emissiveIntensity = 2.05 * warmth;
      rig.lampHalo.material.opacity = Math.min(0.88, 0.48 * warmth);

      if (rig.lights.spots[0]) rig.lights.spots[0].intensity = 13.5 * warmth;
      if (rig.lights.spots[1]) rig.lights.spots[1].intensity = 11.2 * warmth;

      for (const fan of rig.hvacFans) {
        fan.rotation.z -= dt * 11.0;
      }

      rig.catHead.rotation.y = Math.sin(time * 1.4) * 0.22;
      rig.catHead.rotation.z = Math.sin(time * 0.9) * 0.07;
      rig.catTail.rotation.z = Math.sin(time * 2.6) * 0.18;

      const cyc = time % 12.0;
      rig.sigGreenMat.emissiveIntensity = cyc < 6.5 ? 1.9 : 0.12;
      rig.sigAmberMat.emissiveIntensity = cyc >= 6.5 && cyc < 8.3 ? 1.9 : 0.12;
      rig.sigRedMat.emissiveIntensity = cyc >= 8.3 ? 1.9 : 0.12;

      rig.rain.lines.visible = rainAmt > 0.04;
      if (rainAmt > 0.04) rig.rain.update(dt, rainAmt);
      rig.ripples.group.visible = rainAmt > 0.04;
      if (rainAmt > 0.04) rig.ripples.update(dt, rainAmt);

      const showSakura = state === 'sakura_drizzle';
      rig.sakura.mesh.visible = showSakura;
      if (showSakura) rig.sakura.update(time, 1.0);
    },
  };
}
