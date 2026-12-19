export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeOutBack = (t) => {
  const x = clamp(t, 0, 1) - 1;
  return 1 + 2.70158 * x * x * x + 1.70158 * x * x;
};
export const easeInOutSine = (t) => -(Math.cos(Math.PI * clamp(t, 0, 1)) - 1) / 2;
export const loopHarmonic = (time, cycleDuration = 2.0, k = 1) => (time * Math.PI * 2 * k) / Math.max(0.1, cycleDuration);

export function parseHexRgb(hex) {
  if (typeof hex !== 'string' || hex[0] !== '#') return [28, 34, 48];
  const v = hex.length === 4
    ? parseInt(hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3], 16)
    : parseInt(hex.slice(1, 7), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function rgbToHex(r, g, b) {
  const h = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return '#' + h(r) + h(g) + h(b);
}

export function darkenHex(hex, factor = 0.62) {
  const [r, g, b] = parseHexRgb(hex);
  const coolBoost = (1 - factor) * 18;
  return rgbToHex(r * factor * 0.94, g * factor * 0.97, b * factor + coolBoost);
}

export function lightenHex(hex, amount = 0.28) {
  const [r, g, b] = parseHexRgb(hex);
  return rgbToHex(
    r + (255 - r) * amount * 1.06,
    g + (255 - g) * amount * 1.02,
    b + (242 - b) * amount * 0.92
  );
}

export function noirToneHex(hex, isDark = true) {
  const [r, g, b] = parseHexRgb(hex);
  const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
  const v = isDark
    ? lerp(34, 232, Math.pow(lum, 0.85))
    : lerp(26, 218, Math.pow(lum, 0.92));
  return rgbToHex(v * 0.98, v * 0.985, v * 1.02);
}

export function rgbaHex(hex, alpha = 1) {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`;
}

export function evalKeyframeTrack(keyframes, p) {
  const u = clamp(p, 0, 1);
  if (u <= keyframes[0].t) return keyframes[0].v;
  const last = keyframes[keyframes.length - 1];
  if (u >= last.t) return last.v;
  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (u >= a.t && u <= b.t) {
      const local = (u - a.t) / Math.max(1e-5, b.t - a.t);
      const ease = b.ease || smoothstep;
      const w = ease === smoothstep ? smoothstep(0, 1, local) : ease(local);
      return lerp(a.v, b.v, w);
    }
  }
  return last.v;
}

export function traceRoundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function tracePolygon(ctx, pts) {
  const n = pts.length;
  if (n < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < n; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

export function traceSmoothPolygon(ctx, pts) {
  const n = pts.length;
  if (n < 3) return;
  const last = pts[n - 1];
  const first = pts[0];
  ctx.beginPath();
  ctx.moveTo((last.x + first.x) * 0.5, (last.y + first.y) * 0.5);
  for (let i = 0; i < n; i++) {
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + next.x) * 0.5, (cur.y + next.y) * 0.5);
  }
  ctx.closePath();
}

export function traceOpenCurve(ctx, pts) {
  const n = pts.length;
  if (n < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (n === 2) {
    ctx.lineTo(pts[1].x, pts[1].y);
    return;
  }
  for (let i = 1; i < n - 1; i++) {
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) * 0.5, (pts[i].y + pts[i + 1].y) * 0.5);
  }
  ctx.lineTo(pts[n - 1].x, pts[n - 1].y);
}

export function traceTaperedSegment(ctx, ax, ay, bx, by, rA, rB) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1e-4;
  const nx = -dy / len;
  const ny = dx / len;
  const ang = Math.atan2(dy, dx);
  ctx.beginPath();
  ctx.arc(ax, ay, rA, ang + Math.PI * 0.5, ang - Math.PI * 0.5, false);
  ctx.lineTo(bx + nx * rB, by + ny * rB);
  ctx.arc(bx, by, rB, ang - Math.PI * 0.5, ang + Math.PI * 0.5, false);
  ctx.closePath();
}

export function traceContinuousLimbChain(ctx, pts, radii) {
  if (!pts || pts.length < 2) return;
  const n = pts.length;
  const left = [];
  const right = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const r = radii[Math.min(i, radii.length - 1)] ?? 4;
    let tx = 0;
    let ty = 0;
    if (i > 0) {
      const dx = p.x - pts[i - 1].x;
      const dy = p.y - pts[i - 1].y;
      const d = Math.hypot(dx, dy) || 1;
      tx += dx / d;
      ty += dy / d;
    }
    if (i < n - 1) {
      const dx = pts[i + 1].x - p.x;
      const dy = pts[i + 1].y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      tx += dx / d;
      ty += dy / d;
    }
    const tl = Math.hypot(tx, ty) || 1;
    const nx = -ty / tl;
    const ny = tx / tl;
    left.push({ x: p.x + nx * r, y: p.y + ny * r });
    right.push({ x: p.x - nx * r, y: p.y - ny * r });
  }
  const startAng = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
  const endAng = Math.atan2(pts[n - 1].y - pts[n - 2].y, pts[n - 1].x - pts[n - 2].x);
  const rStart = radii[0] ?? 4;
  const rEnd = radii[Math.min(n - 1, radii.length - 1)] ?? 3;

  ctx.beginPath();
  ctx.moveTo(left[0].x, left[0].y);
  for (let i = 1; i < n; i++) {
    const cur = left[i];
    if (i < n - 1) {
      const next = left[i + 1];
      ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + next.x) * 0.5, (cur.y + next.y) * 0.5);
    } else {
      ctx.lineTo(cur.x, cur.y);
    }
  }
  ctx.arc(pts[n - 1].x, pts[n - 1].y, rEnd, endAng + Math.PI * 0.5, endAng - Math.PI * 0.5, true);
  for (let i = n - 2; i >= 0; i--) {
    const cur = right[i];
    if (i > 0) {
      const next = right[i - 1];
      ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + next.x) * 0.5, (cur.y + next.y) * 0.5);
    } else {
      ctx.lineTo(cur.x, cur.y);
    }
  }
  ctx.arc(pts[0].x, pts[0].y, rStart, startAng - Math.PI * 0.5, startAng + Math.PI * 0.5, true);
  ctx.closePath();
}

export function buildStoreZip(files) {
  const enc = new TextEncoder();
  const crcTable = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[i] = c >>> 0;
  }
  const crc32 = (bytes) => {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  };
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const f of files) {
    const nameB = enc.encode(f.name);
    const dataB = f.bytes instanceof Uint8Array ? f.bytes : enc.encode(String(f.content ?? ''));
    const crc = crc32(dataB);
    const lh = new Uint8Array(30 + nameB.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034B50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataB.length, true);
    lv.setUint32(22, dataB.length, true);
    lv.setUint16(26, nameB.length, true);
    lh.set(nameB, 30);
    locals.push(lh, dataB);

    const ch = new Uint8Array(46 + nameB.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014B50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataB.length, true);
    cv.setUint32(24, dataB.length, true);
    cv.setUint16(28, nameB.length, true);
    cv.setUint32(42, offset, true);
    ch.set(nameB, 46);
    centrals.push(ch);
    offset += lh.length + dataB.length;
  }
  const centralSize = centrals.reduce((a, b) => a + b.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054B50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  return new Blob([...locals, ...centrals, eocd], { type: 'application/zip' });
}

export function renderEmissiveGlow(ctx, x, y, radiusX, radiusY, hex, intensity = 0.45, rotation = 0) {
  if (!ctx || intensity <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(x, y);
  if (rotation) ctx.rotate(rotation);
  ctx.scale(1, radiusY / Math.max(1, radiusX));
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radiusX);
  grad.addColorStop(0, rgbaHex(lightenHex(hex, 0.45), clamp(intensity * 0.44, 0, 0.74)));
  grad.addColorStop(0.24, rgbaHex(hex, clamp(intensity * 0.24, 0, 0.50)));
  grad.addColorStop(0.52, rgbaHex(hex, clamp(intensity * 0.09, 0, 0.22)));
  grad.addColorStop(0.78, rgbaHex(hex, clamp(intensity * 0.02, 0, 0.07)));
  grad.addColorStop(1, rgbaHex(hex, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radiusX, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function solveTwoBoneIK(rx, ry, tx, ty, L1, L2, bend = 'forward') {
  const dx = tx - rx;
  const dy = ty - ry;
  const maxReach = Math.max(0.001, (L1 + L2) * 0.996);
  const minReach = Math.max(0.001, Math.abs(L1 - L2) + 0.001);
  const rawD = Math.hypot(dx, dy);
  const d = clamp(rawD, minReach, maxReach);
  const baseA = Math.atan2(dy, dx);
  const cosA1 = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const a1 = Math.acos(cosA1);
  const mPlus = { x: rx + Math.cos(baseA + a1) * L1, y: ry + Math.sin(baseA + a1) * L1 };
  const mMinus = { x: rx + Math.cos(baseA - a1) * L1, y: ry + Math.sin(baseA - a1) * L1 };
  let mid;
  if (bend === 'forward') mid = mPlus.x >= mMinus.x ? mPlus : mMinus;
  else if (bend === 'backward') mid = mPlus.x <= mMinus.x ? mPlus : mMinus;
  else if (bend === 'up') mid = mPlus.y <= mMinus.y ? mPlus : mMinus;
  else if (bend === 'down') mid = mPlus.y >= mMinus.y ? mPlus : mMinus;
  else mid = (typeof bend === 'number' && bend < 0) ? mMinus : mPlus;
  const endX = rawD > maxReach ? rx + (dx / (rawD || 1)) * maxReach : tx;
  const endY = rawD > maxReach ? ry + (dy / (rawD || 1)) * maxReach : ty;
  return { root: { x: rx, y: ry }, mid, end: { x: endX, y: endY } };
}

export function sampleFourPhaseGait(phase01, cfg = {}) {
  const u = ((phase01 % 1) + 1) % 1;
  const stride = cfg.stride ?? 28;
  const lift = cfg.lift ?? 18;
  const groundY = cfg.groundY ?? -5;
  return {
    x: evalKeyframeTrack([
      { t: 0.00, v: stride },
      { t: 0.22, v: stride * 0.20, ease: (k) => k },
      { t: 0.50, v: -stride, ease: (k) => k },
      { t: 0.76, v: 0.0, ease: easeInOutSine },
      { t: 1.00, v: stride, ease: easeOutCubic },
    ], u),
    y: evalKeyframeTrack([
      { t: 0.00, v: groundY - 1.5 },
      { t: 0.14, v: groundY },
      { t: 0.46, v: groundY },
      { t: 0.62, v: groundY - lift * 0.78, ease: easeOutCubic },
      { t: 0.78, v: groundY - lift, ease: easeInOutSine },
      { t: 1.00, v: groundY - 1.5, ease: easeInOutSine },
    ], u),
    footAngle: evalKeyframeTrack([
      { t: 0.00, v: -0.28 },
      { t: 0.16, v: 0.0 },
      { t: 0.44, v: 0.05 },
      { t: 0.56, v: 0.46 },
      { t: 0.78, v: 0.14 },
      { t: 1.00, v: -0.28 },
    ], u),
    phase: u,
  };
}

export function projectSphericalParallax(localX, localY, yaw, pitch, radius = 42, depth = 1.0) {
  const yClamp = clamp(yaw, -1.25, 1.25);
  const pClamp = clamp(pitch, -1, 1);
  const sideFactor = Math.sign(localX || 0) * yClamp;
  return {
    x: localX * (1 - Math.abs(yClamp) * 0.08) + yClamp * radius * 0.28 * depth,
    y: localY * (1 - Math.abs(pClamp) * 0.04) + pClamp * radius * 0.16 * depth,
    scaleX: clamp(1 - Math.abs(yClamp) * 0.12 * depth - Math.max(0, sideFactor) * 0.12 * depth, 0.62, 1.10),
    scaleY: clamp(1 - Math.abs(pClamp) * 0.06 * depth, 0.82, 1.06),
    zOrder: -sideFactor,
  };
}

export class FKChain {
  constructor(bones) {
    this.bones = bones.map((b) => ({
      name: b.name,
      length: b.length,
      minAngle: b.minAngle ?? -Math.PI,
      maxAngle: b.maxAngle ?? Math.PI,
      restAngle: b.restAngle ?? 0,
    }));
  }

  solve(rootX, rootY, baseAngle = 0, localAngles = []) {
    const joints = [{ x: rootX, y: rootY, angle: baseAngle }];
    const sockets = {};
    let x = rootX;
    let y = rootY;
    let accAngle = baseAngle;
    for (let i = 0; i < this.bones.length; i++) {
      const b = this.bones[i];
      const raw = localAngles[i] !== undefined ? localAngles[i] : b.restAngle;
      accAngle += clamp(raw, b.minAngle, b.maxAngle);
      x += Math.cos(accAngle) * b.length;
      y += Math.sin(accAngle) * b.length;
      const pt = { x, y, angle: accAngle, name: b.name };
      joints.push(pt);
      sockets[b.name] = pt;
    }
    return { joints, tip: joints[joints.length - 1], sockets };
  }
}

export class PhaseWaveChain {
  constructor(segmentCount = 6, segmentLength = 14, opts = {}) {
    this.count = Math.max(2, segmentCount);
    this.segLen = segmentLength;
    this.baseAngle = opts.baseAngle ?? Math.PI * 0.5;
    this.stiffness = opts.stiffness ?? 76;
    this.damping = opts.damping ?? 11.5;
    this.gravity = opts.gravity ?? 0;
    this.nodes = [];
    this.vel = [];
    for (let i = 0; i <= this.count; i++) {
      this.nodes.push({
        x: Math.cos(this.baseAngle) * this.segLen * i,
        y: Math.sin(this.baseAngle) * this.segLen * i,
      });
      this.vel.push({ x: 0, y: 0 });
    }
  }

  step(dt, rootX, rootY, opts = {}) {
    const safeDt = Math.min(dt, 0.05);
    const {
      baseAngle = this.baseAngle,
      bendPerSeg = 0,
      waveTime = 0,
      waveFreq = 2.4,
      wavePhaseLag = 0.55,
      waveAmp = 0.12,
      windX = 0,
      windY = 0,
      floorY = Infinity,
      segLen = this.segLen,
    } = opts;

    this.nodes[0].x = rootX;
    this.nodes[0].y = rootY;

    const targets = [{ x: rootX, y: rootY }];
    let accA = baseAngle;
    for (let i = 1; i <= this.count; i++) {
      const frac = i / this.count;
      const wave = Math.sin(waveTime * waveFreq - i * wavePhaseLag) * waveAmp * (0.25 + 0.75 * frac);
      const bend = Array.isArray(bendPerSeg) ? bendPerSeg[i - 1] ?? 0 : bendPerSeg;
      accA += bend + wave;
      const prev = targets[i - 1];
      targets.push({ x: prev.x + Math.cos(accA) * segLen, y: prev.y + Math.sin(accA) * segLen });
    }

    for (let i = 1; i <= this.count; i++) {
      const frac = i / this.count;
      const k = this.stiffness * lerp(1.15, 0.65, frac);
      const c = this.damping * lerp(1.1, 0.82, frac);
      const n = this.nodes[i];
      const v = this.vel[i];
      const tg = targets[i];

      v.x += ((tg.x - n.x) * k - v.x * c + windX * frac) * safeDt;
      v.y += ((tg.y - n.y) * k - v.y * c + (windY + this.gravity) * frac) * safeDt;
      n.x += v.x * safeDt;
      n.y += v.y * safeDt;

      const p = this.nodes[i - 1];
      const dx = n.x - p.x;
      const dy = n.y - p.y;
      const dist = Math.hypot(dx, dy) || 1e-4;
      let nx = p.x + (dx / dist) * segLen;
      let ny = p.y + (dy / dist) * segLen;
      if (ny > floorY) {
        const clampedDy = clamp(floorY - p.y, -segLen, segLen);
        const remX = Math.sqrt(Math.max(0, segLen * segLen - clampedDy * clampedDy));
        nx = p.x + (dx >= 0 ? (dx === 0 ? -1 : 1) : -1) * remX;
        ny = p.y + clampedDy;
      }
      n.x = nx;
      n.y = ny;
    }
    return this.nodes;
  }

  buildRibbonPolygon(radiusFn, boilSeed = 0, boilAmp = 0, notchTail = false) {
    const pts = this.nodes;
    const n = pts.length;
    const left = [];
    const right = [];
    let lnx = 0;
    let lny = -1;

    for (let i = 0; i < n; i++) {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(n - 1, i + 1)];
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const len = Math.hypot(tx, ty);
      if (len > 1e-4) {
        lnx = -ty / len;
        lny = tx / len;
      }
      const r = radiusFn(i / (n - 1));
      left.push({ x: pts[i].x + lnx * r, y: pts[i].y + lny * r });
      right.push({ x: pts[i].x - lnx * r, y: pts[i].y - lny * r });
    }

    const last = pts[n - 1];
    const prev = pts[n - 2];
    const tlen = Math.hypot(last.x - prev.x, last.y - prev.y) || 1;
    const ux = (last.x - prev.x) / tlen;
    const uy = (last.y - prev.y) / tlen;
    const tipR = radiusFn(1);

    if (notchTail) {
      const notch = { x: last.x - ux * tipR * 0.78, y: last.y - uy * tipR * 0.78 };
      const lTip = { x: left[n - 1].x + ux * tipR * 0.65, y: left[n - 1].y + uy * tipR * 0.65 };
      const rTip = { x: right[n - 1].x + ux * tipR * 0.65, y: right[n - 1].y + uy * tipR * 0.65 };
      return { poly: [...left, lTip, notch, rTip, ...right.slice().reverse()], left, right, tip: notch, tipDir: { x: ux, y: uy }, spine: pts };
    }

    const tip = { x: last.x + ux * tipR * 0.9, y: last.y + uy * tipR * 0.9 };
    return { poly: [...left, tip, ...right.slice().reverse()], left, right, tip, tipDir: { x: ux, y: uy }, spine: pts };
  }
}

export class ParticlePool {
  constructor(capacity = 64) {
    this.pool = Array.from({ length: capacity }, () => ({
      active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, color: '#FFF', gravity: 0, kind: 'dot',
    }));
  }

  spawn(cfg) {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) {
        p.active = true;
        p.x = cfg.x ?? 0;
        p.y = cfg.y ?? 0;
        p.vx = cfg.vx ?? 0;
        p.vy = cfg.vy ?? -30;
        p.life = 0;
        p.maxLife = Math.max(0.08, cfg.life ?? 0.7);
        p.size = cfg.size ?? 3;
        p.color = cfg.color ?? '#FFFFFF';
        p.gravity = cfg.gravity ?? 0;
        p.kind = cfg.kind ?? 'dot';
        return p;
      }
    }
    return null;
  }

  step(dt) {
    const safeDt = Math.min(dt, 0.05);
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life += safeDt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * safeDt;
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
    }
  }

  render(ctx, crisp = false) {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      const u = p.life / p.maxLife;
      const alpha = crisp ? (u < 0.85 ? 1 : 0) : Math.sin(u * Math.PI);
      if (alpha <= 0.02) continue;
      const r = p.size * (1 - u * 0.45);
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      if (p.kind === 'ember') {
        if (!crisp) ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'spark') {
        if (!crisp) ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.beginPath();
        ctx.moveTo(r * 2.8, 0);
        ctx.lineTo(0, r * 0.5);
        ctx.lineTo(-r * 2.0, 0);
        ctx.lineTo(0, -r * 0.5);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'shard') {
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 8 + i);
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.4);
        ctx.lineTo(r * 0.9, 0);
        ctx.lineTo(0, r * 1.4);
        ctx.lineTo(-r * 0.9, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

export const RENDER_PIPELINES = {
  'cel-comic': { label: 'Graphic Cel Ink' },
  'painterly-soft': { label: 'Painterly Soft Volume' },
  'hi-bit-pixel': { label: 'Hi-Bit Pixel Art' },
  'noir-ink': { label: 'Noir Ink & Accent' },
};

export const MOTION_PRESETS = {
  'balanced-60': { label: '60fps Balanced Natural', stiffnessScale: 1.0, dampingScale: 1.0, hitstopSec: 0, squashGain: 1.0 },
  'combat-60': { label: '60fps Action Hitstop', stiffnessScale: 2.35, dampingScale: 1.25, hitstopSec: 0.068, squashGain: 1.50 },
  'heavy-60': { label: '60fps Heavy Weight', stiffnessScale: 0.62, dampingScale: 0.88, hitstopSec: 0.045, squashGain: 1.25 },
  'snappy-ui-60': { label: '60fps Elastic UI', stiffnessScale: 1.45, dampingScale: 0.58, hitstopSec: 0, squashGain: 1.65 },
};

export const CADENCE_MODES = {
  '60': { label: '60 FPS', sampleFps: 0 },
  '24': { label: '24 FPS', sampleFps: 24 },
  '12': { label: '12 FPS', sampleFps: 12 },
};

export class Spring {
  constructor(initial = 0, stiffness = 150, damping = 18) {
    this.value = initial;
    this.target = initial;
    this.velocity = 0;
    this.stiffness = stiffness;
    this.damping = damping;
  }

  set(target) { this.target = target; }
  snap(value) { this.value = value; this.target = value; this.velocity = 0; }
  impulse(dv) { this.velocity += dv; }

  step(dt, stiffnessScale = 1, dampingScale = 1) {
    const safeDt = Math.min(dt, 0.05);
    const k = this.stiffness * stiffnessScale;
    const c = this.damping * dampingScale;
    const subSteps = k > 240 ? 2 : 1;
    const h = safeDt / subSteps;
    for (let i = 0; i < subSteps; i++) {
      this.velocity += ((this.target - this.value) * k - this.velocity * c) * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }
}

export class SpringBank {
  constructor(spec = {}, presetName = 'balanced-60') {
    this.springs = {};
    this.presetName = MOTION_PRESETS[presetName] ? presetName : 'balanced-60';
    for (const [key, cfg] of Object.entries(spec)) {
      this.springs[key] = Array.isArray(cfg)
        ? new Spring(cfg[0], cfg[1], cfg[2])
        : new Spring(cfg, 150, 18);
    }
  }

  setPreset(name) {
    if (MOTION_PRESETS[name]) this.presetName = name;
  }

  ensure(key, initial = 0, stiffness = 150, damping = 18) {
    if (!this.springs[key]) this.springs[key] = new Spring(initial, stiffness, damping);
    return this.springs[key];
  }

  setTargets(obj) {
    const p = MOTION_PRESETS[this.presetName] || MOTION_PRESETS['balanced-60'];
    const gain = p.squashGain ?? 1.0;
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        const adj = (k === 'squashX' || k === 'squashY') ? (1 + (v - 1) * gain) : v;
        this.ensure(k, adj).set(adj);
      }
    }
  }

  impulse(key, dv) { if (this.springs[key]) this.springs[key].impulse(dv); }
  snap(key, value) { this.ensure(key, value).snap(value); }

  stepAll(dt) {
    const p = MOTION_PRESETS[this.presetName] || MOTION_PRESETS['balanced-60'];
    const values = {};
    for (const [k, sp] of Object.entries(this.springs)) {
      values[k] = sp.step(dt, p.stiffnessScale, p.dampingScale);
    }
    return values;
  }
}

export class SignalBus {
  constructor() {
    this.raw = {
      pointerX: 0, pointerY: 0, pointerActive: 0,
      orbitYaw: 0, orbitPitch: 0.5236,
      vx: 0, vy: 0, grounded: 1, facing: 1, intensity: 0.5,
      hitX: 0, hitY: 0, hitFlash: 0,
    };
    this.smooth = { ...this.raw };
  }

  set(key, value) {
    this.raw[key] = value;
    if (this.smooth[key] === undefined) this.smooth[key] = value;
  }

  patch(obj) {
    for (const [k, v] of Object.entries(obj)) this.set(k, v);
  }

  triggerHit(dirX = -1, dirY = -0.3) {
    this.raw.hitX = dirX;
    this.raw.hitY = dirY;
    this.raw.hitFlash = 1;
    this.smooth.hitFlash = 1;
  }

  step(dt) {
    const safeDt = Math.min(dt, 0.05);
    const rate = 1 - Math.exp(-14 * safeDt);
    for (const k of Object.keys(this.raw)) {
      if (k === 'hitFlash') {
        this.raw.hitFlash = Math.max(0, this.raw.hitFlash - safeDt * 6.0);
        this.smooth.hitFlash = this.raw.hitFlash;
      } else if (k === 'hitX' || k === 'hitY') {
        this.raw[k] *= Math.exp(-9 * safeDt);
        this.smooth[k] = lerp(this.smooth[k], this.raw[k], rate);
      } else {
        this.smooth[k] = lerp(this.smooth[k], this.raw[k], rate);
      }
    }
    return this.smooth;
  }

  get(key, fallback = 0) {
    return this.smooth[key] !== undefined ? this.smooth[key] : fallback;
  }
}

export class LayeredPoseMixer {
  constructor() { this.overrides = []; }

  pushOverride(name, duration, payload = {}, opts = {}) {
    const { fadeIn = 0.08, fadeOut = 0.16, replaceSame = true } = opts;
    if (replaceSame) this.overrides = this.overrides.filter((o) => o.name !== name);
    this.overrides.push({ name, elapsed: 0, duration: Math.max(0.05, duration), fadeIn, fadeOut, payload });
  }

  stepOverrides(dt) {
    const active = [];
    for (const o of this.overrides) {
      o.elapsed += dt;
      if (o.elapsed < o.duration) {
        const wIn = o.fadeIn > 0 ? clamp(o.elapsed / o.fadeIn, 0, 1) : 1;
        const wOut = o.fadeOut > 0 ? clamp((o.duration - o.elapsed) / o.fadeOut, 0, 1) : 1;
        o.progress = o.elapsed / o.duration;
        o.weight = smoothstep(0, 1, Math.min(wIn, wOut));
        active.push(o);
      }
    }
    this.overrides = active;
    return active;
  }
}

function createOffscreenCanvas(w, h) {
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  return null;
}


export class PixelArtPostProcessor {
  constructor(gridW = 160, gridH = 150) {
    this.gridW = gridW;
    this.gridH = gridH;
    this.srcCanvas = createOffscreenCanvas(gridW, gridH);
    this.outCanvas = createOffscreenCanvas(gridW, gridH);
    this.srcCtx = this.srcCanvas ? this.srcCanvas.getContext('2d', { willReadFrequently: true }) : null;
    this.outCtx = this.outCanvas ? this.outCanvas.getContext('2d') : null;
  }

  resize(gridW, gridH) {
    if (!this.srcCanvas || !this.outCanvas) return;
    if (this.gridW !== gridW || this.gridH !== gridH) {
      this.gridW = gridW;
      this.gridH = gridH;
      this.srcCanvas.width = gridW;
      this.srcCanvas.height = gridH;
      this.outCanvas.width = gridW;
      this.outCanvas.height = gridH;
    }
  }

  renderLayered(targetCtx, logicalW, logicalH, drawSilhouetteFn, drawDetailsFn, opts = {}) {
    if (!this.srcCtx || !this.outCtx) {
      drawSilhouetteFn(targetCtx, 1);
      if (drawDetailsFn) drawDetailsFn(targetCtx, 1);
      return;
    }
    const gw = opts.gridW || 160;
    const gh = Math.max(64, Math.round(gw * (logicalH / logicalW)));
    this.resize(gw, gh);
    const isDark = opts.isDark !== false;
    const scale = gw / logicalW;

    const sctx = this.srcCtx;
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.clearRect(0, 0, gw, gh);
    sctx.imageSmoothingEnabled = false;
    sctx.save();
    sctx.scale(scale, scale);
    drawSilhouetteFn(sctx, scale);
    sctx.restore();

    const img = sctx.getImageData(0, 0, gw, gh);
    const d = img.data;
    const n = gw * gh;
    const mask = new Uint8Array(n);
    let minX = gw, maxX = 0, minY = gh, maxY = 0;
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const p = y * gw + x;
        if (d[p * 4 + 3] >= 128) {
          mask[p] = 1;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);

    const out = this.outCtx.createImageData(gw, gh);
    const od = out.data;

    const furLit = isDark ? [31, 35, 52] : [30, 34, 50];
    const furCore = isDark ? [16, 17, 25] : [16, 17, 25];
    const furDeep = isDark ? [11, 12, 18] : [11, 12, 18];
    const outlineDark = [194, 196, 210, 196];

    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const p = y * gw + x;
        const o = p * 4;
        if (mask[p]) {
          const u = (x - minX) / spanX;
          const v = (y - minY) / spanY;
          const shade = u * 0.34 + v * 0.66;
          const col = shade < 0.30 ? furLit : (shade > 0.78 ? furDeep : furCore);
          od[o] = col[0]; od[o + 1] = col[1]; od[o + 2] = col[2]; od[o + 3] = 255;
        } else if (isDark) {
          const touch =
            (y > 0 && mask[(y - 1) * gw + x]) ||
            (y + 1 < gh && mask[(y + 1) * gw + x]) ||
            (x > 0 && mask[y * gw + (x - 1)]) ||
            (x + 1 < gw && mask[y * gw + (x + 1)]);
          if (touch) {
            od[o] = outlineDark[0];
            od[o + 1] = outlineDark[1];
            od[o + 2] = outlineDark[2];
            od[o + 3] = outlineDark[3];
          }
        }
      }
    }

    this.outCtx.putImageData(out, 0, 0);

    if (drawDetailsFn) {
      const dctx = this.outCtx;
      dctx.save();
      dctx.imageSmoothingEnabled = false;
      drawDetailsFn(dctx, scale, gw, gh);
      dctx.restore();
    }

    targetCtx.save();
    targetCtx.imageSmoothingEnabled = false;
    targetCtx.drawImage(this.outCanvas, 0, 0, gw, gh, 0, 0, logicalW, logicalH);
    targetCtx.restore();
  }
}

export class UnionOutlineCompositor {
  constructor(width = 640, height = 600) {
    this.strokeCanvas = createOffscreenCanvas(width, height);
    this.maskCanvas = createOffscreenCanvas(width, height);
    this.pixelHiCanvas = createOffscreenCanvas(426, 400);
    this.pixelIdCanvas = createOffscreenCanvas(213, 200);
    this.pixelOutCanvas = createOffscreenCanvas(213, 200);
    this.pixelBloomCanvas = createOffscreenCanvas(320, 300);
    this.strokeCtx = this.strokeCanvas ? this.strokeCanvas.getContext('2d') : null;
    this.maskCtx = this.maskCanvas ? this.maskCanvas.getContext('2d') : null;
    this.pixelHiCtx = this.pixelHiCanvas ? this.pixelHiCanvas.getContext('2d', { willReadFrequently: true }) : null;
    this.pixelIdCtx = this.pixelIdCanvas ? this.pixelIdCanvas.getContext('2d', { willReadFrequently: true }) : null;
    this.pixelOutCtx = this.pixelOutCanvas ? this.pixelOutCanvas.getContext('2d') : null;
    this.pixelBloomCtx = this.pixelBloomCanvas ? this.pixelBloomCanvas.getContext('2d') : null;
    this._alphaMask = null;
    this._groupBuf = null;
    this._emBuf = null;
    this._outlineFlag = null;
    this._lastPalette = null;
    this._pixelIdScale = 200 / 300;
  }

  resize(width, height) {
    if (!this.strokeCanvas || !this.maskCanvas) return;
    if (this.strokeCanvas.width !== width || this.strokeCanvas.height !== height) {
      this.strokeCanvas.width = width;
      this.strokeCanvas.height = height;
      this.maskCanvas.width = width;
      this.maskCanvas.height = height;
    }
  }

  dispose() {
    for (const c of [this.strokeCanvas, this.maskCanvas, this.pixelHiCanvas, this.pixelIdCanvas, this.pixelOutCanvas, this.pixelBloomCanvas]) {
      if (c) { c.width = 0; c.height = 0; }
    }
    this.strokeCtx = null;
    this.maskCtx = null;
    this.pixelHiCtx = null;
    this.pixelIdCtx = null;
    this.pixelOutCtx = null;
    this.pixelBloomCtx = null;
    this._alphaMask = null;
    this._groupBuf = null;
    this._emBuf = null;
    this._outlineFlag = null;
  }

  _applyPartTransform(ctx, part) {
    if (part.x || part.y) ctx.translate(part.x || 0, part.y || 0);
    if (part.rotation) ctx.rotate(part.rotation);
    if (part.scaleX !== undefined || part.scaleY !== undefined) {
      ctx.scale(part.scaleX ?? 1, part.scaleY ?? 1);
    }
  }

  _drawGroup(targetCtx, groupParts, cfg) {
    const {
      width, height, scale, originX, originY, facing,
      style, inkColor, outlineAlpha, outlineWidth,
      hitFlash, isDark, lightDirX = 1,
    } = cfg;

    targetCtx.save();
    targetCtx.translate(originX, originY);
    targetCtx.scale(facing, 1);

    for (const part of groupParts) {
      targetCtx.save();
      this._applyPartTransform(targetCtx, part);
      part.trace(targetCtx);

      if (hitFlash > 0.35) {
        targetCtx.fillStyle = '#FFFFFF';
        targetCtx.fill();
        targetCtx.restore();
        continue;
      }

      if (part.emissive) {
        targetCtx.fillStyle = part.fill;
        targetCtx.fill();
        targetCtx.save();
        targetCtx.clip();
        targetCtx.translate(1.4 * lightDirX, -1.2);
        part.trace(targetCtx);
        targetCtx.fillStyle = lightenHex(part.fill, 0.56);
        targetCtx.fill();
        targetCtx.restore();
        targetCtx.restore();
        continue;
      }

      const baseFill = style === 'noir-ink' ? noirToneHex(part.fill, isDark) : part.fill;
      const shadeFill = style === 'noir-ink'
        ? darkenHex(baseFill, 0.44)
        : (part.shade || darkenHex(baseFill, 0.62));

      targetCtx.fillStyle = baseFill;
      targetCtx.fill();

      const sx = part.lightShiftX ?? 3.4;
      const sy = part.lightShiftY ?? -2.8;

      if (style === 'painterly-soft') {
        targetCtx.save();
        targetCtx.clip();
        const grad = targetCtx.createLinearGradient(-22, -48, 22, 34);
        grad.addColorStop(0, rgbaHex(lightenHex(baseFill, 0.34), 0.65));
        grad.addColorStop(0.50, 'rgba(0,0,0,0)');
        grad.addColorStop(1, rgbaHex(darkenHex(baseFill, 0.58), 0.55));
        targetCtx.fillStyle = grad;
        targetCtx.fillRect(-340, -340, 680, 680);
        targetCtx.restore();
      } else if (sx !== 0 || sy !== 0) {
        targetCtx.save();
        targetCtx.clip();
        targetCtx.fillStyle = shadeFill;
        targetCtx.fill();
        targetCtx.translate(sx * lightDirX, sy);
        part.trace(targetCtx);
        targetCtx.fillStyle = baseFill;
        targetCtx.fill();
        targetCtx.restore();
      }

      if (typeof part.rim === 'string' && style !== 'painterly-soft') {
        targetCtx.save();
        targetCtx.clip();
        const rimTone = style === 'noir-ink' ? '#FFFFFF' : part.rim;
        targetCtx.strokeStyle = rgbaHex(rimTone, style === 'hi-bit-pixel' ? 0.88 : 0.48);
        targetCtx.lineWidth = style === 'hi-bit-pixel' ? 1.8 : 1.7;
        targetCtx.translate(1.2 * lightDirX, 1.2);
        part.trace(targetCtx);
        targetCtx.stroke();
        targetCtx.restore();
      }

      if (part.innerStroke && style !== 'hi-bit-pixel') {
        targetCtx.strokeStyle = style === 'noir-ink'
          ? (isDark ? 'rgba(240,242,248,0.65)' : 'rgba(20,22,28,0.55)')
          : style === 'painterly-soft'
            ? rgbaHex(part.innerStroke, 0.45)
            : part.innerStroke;
        targetCtx.lineWidth = part.innerStrokeWidth ?? 1.2;
        targetCtx.lineJoin = 'round';
        targetCtx.lineCap = 'round';
        targetCtx.stroke();
      }
      targetCtx.restore();
    }
    targetCtx.restore();

    if (style === 'hi-bit-pixel') return;

    const effWidth = style === 'painterly-soft'
      ? outlineWidth * 0.52
      : style === 'noir-ink'
        ? outlineWidth * 1.15
        : outlineWidth;
    const effAlpha = style === 'painterly-soft' ? 0.42 : outlineAlpha;

    if (this.strokeCtx && this.maskCtx && effWidth > 0 && effAlpha > 0) {
      const mk = this.maskCtx;
      const st = this.strokeCtx;
      const bScale = this._bufScale || scale;

      mk.setTransform(bScale, 0, 0, bScale, 0, 0);
      mk.clearRect(0, 0, width, height);
      mk.save();
      mk.translate(originX, originY);
      mk.scale(facing, 1);
      mk.fillStyle = '#000';
      for (const part of groupParts) {
        if (part.outline === false) continue;
        mk.save();
        this._applyPartTransform(mk, part);
        part.trace(mk);
        mk.fill();
        mk.restore();
      }
      mk.restore();

      st.setTransform(bScale, 0, 0, bScale, 0, 0);
      st.clearRect(0, 0, width, height);
      st.save();
      st.translate(originX, originY);
      st.scale(facing, 1);
      st.lineCap = 'round';
      st.lineJoin = 'round';

      for (const part of groupParts) {
        if (part.outline === false) continue;
        st.save();
        this._applyPartTransform(st, part);
        st.strokeStyle = hitFlash > 0.35
          ? '#FFFFFF'
          : part.emissive
            ? darkenHex(part.fill, 0.56)
            : style === 'painterly-soft'
              ? darkenHex(part.fill, 0.44)
              : inkColor;
        st.lineWidth = part.emissive ? effWidth * 0.5 : effWidth;
        part.trace(st);
        st.stroke();
        st.restore();
      }
      st.restore();

      st.setTransform(1, 0, 0, 1, 0, 0);
      st.globalCompositeOperation = 'destination-out';
      st.drawImage(this.maskCanvas, 0, 0);
      st.globalCompositeOperation = 'source-over';

      targetCtx.save();
      targetCtx.globalAlpha = effAlpha;
      targetCtx.drawImage(this.strokeCanvas, 0, 0, width, height);
      targetCtx.restore();
    }
  }

  composeParts(targetCtx, cfg) {
    const {
      width,
      height,
      scale = 2,
      parts = [],
      style = 'cel-comic',
      isDark = true,
      rimColor = 'rgba(182, 198, 228, 0.16)',
    } = cfg;

    const sorted = parts.slice().sort((a, b) => (a.z ?? 0) - (b.z ?? 0));

    if (style === 'hi-bit-pixel') {
      if (!this._lastPalette) this._lastPalette = [];
      this._lastPalette.push([14, 17, 25], [255, 255, 255]);
      const groupIds = new Map();
      let nextGid = 1;

      for (const part of sorted) {
        for (const hex of [part.fill, part.shade, part.rim]) {
          if (typeof hex === 'string' && hex[0] === '#') {
            this._lastPalette.push(
              parseHexRgb(hex),
              parseHexRgb(lightenHex(hex, 0.26)),
              parseHexRgb(darkenHex(hex, 0.56))
            );
          }
        }
        const gName = part.group ?? 'body';
        if (!groupIds.has(gName)) groupIds.set(gName, nextGid++);
      }

      this._drawGroup(targetCtx, sorted, { ...cfg, outlineAlpha: 0, outlineWidth: 0 });

      if (this.pixelIdCtx) {
        const ictx = this.pixelIdCtx;
        ictx.save();
        ictx.setTransform(this._pixelIdScale, 0, 0, this._pixelIdScale, 0, 0);
        ictx.translate(cfg.originX, cfg.originY);
        ictx.scale(cfg.facing, 1);
        for (const part of sorted) {
          if (part.outline === false) continue;
          const gid = groupIds.get(part.group ?? 'body') || 1;
          const emBit = part.emissive ? 160 : 0;
          ictx.save();
          this._applyPartTransform(ictx, part);
          part.trace(ictx);
          ictx.fillStyle = `rgb(${gid * 7}, ${emBit}, 0)`;
          ictx.fill();
          ictx.restore();
        }
        ictx.restore();
      }
      return;
    }

    const bScale = Math.min(scale, 1.5);
    this._bufScale = bScale;
    this.resize(Math.max(1, Math.round(width * bScale)), Math.max(1, Math.round(height * bScale)));

    if (isDark && cfg.rimLight !== false && this.strokeCtx && this.maskCtx) {
      const mk = this.maskCtx;
      const st = this.strokeCtx;
      mk.setTransform(bScale, 0, 0, bScale, 0, 0);
      mk.clearRect(0, 0, width, height);
      mk.save();
      mk.translate(cfg.originX, cfg.originY);
      mk.scale(cfg.facing, 1);
      mk.fillStyle = '#000';
      for (const part of sorted) {
        if (part.outline === false) continue;
        mk.save();
        this._applyPartTransform(mk, part);
        part.trace(mk);
        mk.fill();
        mk.restore();
      }
      mk.restore();

      st.setTransform(bScale, 0, 0, bScale, 0, 0);
      st.clearRect(0, 0, width, height);
      st.save();
      st.translate(cfg.originX, cfg.originY);
      st.scale(cfg.facing, 1);
      st.lineCap = 'round';
      st.lineJoin = 'round';
      st.strokeStyle = style === 'noir-ink'
        ? 'rgba(235, 240, 250, 0.28)'
        : style === 'painterly-soft'
          ? 'rgba(218, 228, 248, 0.22)'
          : rimColor;
      st.lineWidth = (cfg.outlineWidth ?? 2.1) + (style === 'painterly-soft' ? 0.6 : 1.5);
      for (const part of sorted) {
        if (part.outline === false) continue;
        st.save();
        this._applyPartTransform(st, part);
        part.trace(st);
        st.stroke();
        st.restore();
      }
      st.restore();

      st.setTransform(1, 0, 0, 1, 0, 0);
      st.globalCompositeOperation = 'destination-out';
      st.drawImage(this.maskCanvas, 0, 0);
      st.globalCompositeOperation = 'source-over';
      targetCtx.save();
      targetCtx.drawImage(this.strokeCanvas, 0, 0, width, height);
      targetCtx.restore();
    }

    const runs = [];
    for (const part of sorted) {
      const g = part.group ?? 'body';
      if (!runs.length || runs[runs.length - 1].group !== g) {
        runs.push({ group: g, items: [part] });
      } else {
        runs[runs.length - 1].items.push(part);
      }
    }

    const mergedCfg = {
      inkColor: '#0B0E16',
      outlineAlpha: 0.96,
      outlineWidth: 2.0,
      hitFlash: 0,
      ...cfg,
    };

    for (const run of runs) {
      this._drawGroup(targetCtx, run.items, mergedCfg);
    }
  }

  quantizePixelArt(pW, pH) {
    if (!this.pixelHiCtx || !this.pixelOutCtx) return null;
    const hiW = pW * 2;
    const hiH = pH * 2;
    const hiData = this.pixelHiCtx.getImageData(0, 0, hiW, hiH).data;
    const idData = this.pixelIdCtx ? this.pixelIdCtx.getImageData(0, 0, pW, pH).data : null;
    const outImg = this.pixelOutCtx.createImageData(pW, pH);
    const out = outImg.data;
    const len = pW * pH;

    if (!this._alphaMask || this._alphaMask.length !== len) {
      this._alphaMask = new Uint8Array(len);
      this._groupBuf = new Uint8Array(len);
      this._emBuf = new Uint8Array(len);
      this._outlineFlag = new Uint8Array(len);
    }
    const solid = this._alphaMask;
    const gbuf = this._groupBuf;
    const emBuf = this._emBuf;
    const outFlag = this._outlineFlag;
    emBuf.fill(0);
    outFlag.fill(0);
    const pal = this._lastPalette;

    for (let y = 0; y < pH; y++) {
      const row = y * pW;
      for (let x = 0; x < pW; x++) {
        const i = row + x;
        const o = i * 4;
        if (idData && idData[o + 3] >= 120) {
          gbuf[i] = Math.round(idData[o] / 7);
          emBuf[i] = idData[o + 1] > 80 ? 1 : 0;
        } else {
          gbuf[i] = 0;
        }

        let bestA = 0;
        let sr = 0;
        let sg = 0;
        let sb = 0;
        for (let dy = 0; dy < 2; dy++) {
          for (let dx = 0; dx < 2; dx++) {
            const ho = ((y * 2 + dy) * hiW + (x * 2 + dx)) * 4;
            const ha = hiData[ho + 3];
            if (ha > bestA) {
              bestA = ha;
              sr = hiData[ho];
              sg = hiData[ho + 1];
              sb = hiData[ho + 2];
            }
          }
        }

        if (bestA >= 152) {
          solid[i] = 1;
          const inv = 255 / bestA;
          const r0 = clamp(sr * inv, 0, 255);
          const g0 = clamp(sg * inv, 0, 255);
          const b0 = clamp(sb * inv, 0, 255);

          if (pal && pal.length > 2) {
            let best = pal[0];
            let bestD = Infinity;
            for (let p = 0; p < pal.length; p++) {
              const c = pal[p];
              const dr = r0 - c[0];
              const dg = g0 - c[1];
              const db = b0 - c[2];
              const d = dr * dr * 2 + dg * dg * 4 + db * db;
              if (d < bestD) { bestD = d; best = c; }
            }
            if (bestD < 2600) {
              out[o] = best[0]; out[o + 1] = best[1]; out[o + 2] = best[2];
            } else {
              out[o] = Math.round(r0 / 12) * 12;
              out[o + 1] = Math.round(g0 / 12) * 12;
              out[o + 2] = Math.round(b0 / 12) * 12;
            }
          } else {
            out[o] = Math.round(r0 / 12) * 12;
            out[o + 1] = Math.round(g0 / 12) * 12;
            out[o + 2] = Math.round(b0 / 12) * 12;
          }
          out[o + 3] = 255;
        } else {
          solid[i] = 0;
          out[o + 3] = 0;
        }
      }
    }

    for (let y = 1; y < pH - 1; y++) {
      const row = y * pW;
      for (let x = 1; x < pW - 1; x++) {
        const idx = row + x;
        if (!solid[idx]) continue;
        if (!solid[idx - 1] && !solid[idx + 1] && !solid[idx - pW] && !solid[idx + pW]) {
          solid[idx] = 0;
          out[idx * 4 + 3] = 0;
        }
      }
    }

    for (let y = 1; y < pH - 1; y++) {
      const row = y * pW;
      for (let x = 1; x < pW - 1; x++) {
        const idx = row + x;
        if (!solid[idx] || emBuf[idx]) continue;
        const g = gbuf[idx];
        const o = idx * 4;
        if (!solid[idx - pW] || (!solid[idx + 1] && solid[idx + pW])) {
          out[o] = clamp(Math.round(out[o] + (255 - out[o]) * 0.26), 0, 255);
          out[o + 1] = clamp(Math.round(out[o + 1] + (255 - out[o + 1]) * 0.24), 0, 255);
          out[o + 2] = clamp(Math.round(out[o + 2] + (245 - out[o + 2]) * 0.20), 0, 255);
        } else if (g > 0) {
          const gr = gbuf[idx + 1];
          const gd = gbuf[idx + pW];
          if ((gr > 0 && gr !== g && !emBuf[idx + 1]) || (gd > 0 && gd !== g && !emBuf[idx + pW])) {
            out[o] = Math.round(out[o] * 0.52);
            out[o + 1] = Math.round(out[o + 1] * 0.54);
            out[o + 2] = Math.round(out[o + 2] * 0.66);
          }
        }
      }
    }

    for (let y = 1; y < pH - 1; y++) {
      const row = y * pW;
      for (let x = 1; x < pW - 1; x++) {
        const idx = row + x;
        if (solid[idx]) continue;
        const nIdx = solid[idx - 1] ? idx - 1
          : solid[idx + 1] ? idx + 1
          : solid[idx - pW] ? idx - pW
          : solid[idx + pW] ? idx + pW
          : -1;
        if (nIdx >= 0) {
          const no = nIdx * 4;
          const o = idx * 4;
          const isLitSide = (nIdx === idx + pW) || (nIdx === idx - 1);
          const k = emBuf[nIdx] ? 0.56 : (isLitSide ? 0.44 : 0.30);
          out[o] = Math.max(12, Math.round(out[no] * k));
          out[o + 1] = Math.max(14, Math.round(out[no + 1] * (k + 0.02)));
          out[o + 2] = Math.max(22, Math.round(out[no + 2] * (k + 0.12)));
          out[o + 3] = 255;
          outFlag[idx] = 1;
        }
      }
    }

    for (let y = 1; y < pH - 1; y++) {
      const row = y * pW;
      for (let x = 1; x < pW - 1; x++) {
        const idx = row + x;
        if (!outFlag[idx]) continue;
        const u = outFlag[idx - pW];
        const d = outFlag[idx + pW];
        const l = outFlag[idx - 1];
        const r = outFlag[idx + 1];
        const corner = (u && l && !d && !r && solid[idx + pW + 1])
          || (u && r && !d && !l && solid[idx + pW - 1])
          || (d && l && !u && !r && solid[idx - pW + 1])
          || (d && r && !u && !l && solid[idx - pW - 1]);
        if (corner) out[idx * 4 + 3] = 0;
      }
    }

    this._lastPalette = null;
    this.pixelOutCtx.putImageData(outImg, 0, 0);
    return this.pixelOutCanvas;
  }
}

export class CharacterActor {
  constructor(definition, initialOptions = {}) {
    this.def = definition;
    this.logicalW = definition.logicalWidth ?? 320;
    this.logicalH = definition.logicalHeight ?? 300;
    this.dna = { ...(definition.defaultDna || {}), ...(initialOptions.dna || {}) };
    this.state = initialOptions.state || definition.defaultState || 'idle';
    this.returnState = this.state;
    this.loopOneShot = Boolean(initialOptions.loop);
    this.isDark = initialOptions.isDark !== undefined ? Boolean(initialOptions.isDark) : (initialOptions.theme !== 'light');
    this.reducedMotion = Boolean(initialOptions.reducedMotion);
    const reqStyle = initialOptions.renderStyle || initialOptions.style || this.dna.renderStyle || definition.defaultStyle || 'cel-comic';
    this.renderStyle = RENDER_PIPELINES[reqStyle] ? reqStyle : 'cel-comic';
    this.style = this.renderStyle;
    const reqCadence = String(initialOptions.cadence || this.dna.cadence || '60');
    this.cadence = CADENCE_MODES[reqCadence] ? reqCadence : '60';

    this.globalTime = 0;
    this.stateTime = 0;
    this.facing = 1;
    this._sampleAccum = 0;
    this._hitstopTimer = 0;

    this.signals = new SignalBus();
    this.mixer = new LayeredPoseMixer();
    const reqPreset = initialOptions.motionPreset || this.dna.motionPreset || definition.defaultMotionPreset || 'balanced-60';
    this.springs = new SpringBank(definition.defaultSprings || {}, MOTION_PRESETS[reqPreset] ? reqPreset : 'balanced-60');
    this.compositor = new UnionOutlineCompositor(this.logicalW * 2, this.logicalH * 2);

    this.rig = definition.createRig ? definition.createRig(this) : {};
    this.sockets = {};
    this.hitZones = {};
    this.activeHitbox = null;
    this.lastPose = {};
    this.displayPose = null;
    this._listeners = new Map();
    this._firedStateEvents = new Set();
  }

  onEvent(eventName, handler) {
    if (!this._listeners.has(eventName)) this._listeners.set(eventName, new Set());
    this._listeners.get(eventName).add(handler);
    return () => this._listeners.get(eventName)?.delete(handler);
  }

  emitEvent(eventName, payload = {}, onceKey = null) {
    if (onceKey !== null) {
      if (this._firedStateEvents.has(onceKey)) return;
      this._firedStateEvents.add(onceKey);
    }
    if (eventName === 'hitframe') {
      const preset = MOTION_PRESETS[this.springs.presetName] || MOTION_PRESETS['balanced-60'];
      if (preset.hitstopSec > 0) this._hitstopTimer = Math.max(this._hitstopTimer, preset.hitstopSec);
    }
    const evt = { type: eventName, state: this.state, time: this.stateTime, ...payload };
    this._listeners.get(eventName)?.forEach((fn) => fn(evt));
    this._listeners.get('*')?.forEach((fn) => fn(evt));
  }

  setState(nextState, opts = {}) {
    if (!this.def.states || !this.def.states[nextState]) return;
    if (opts.loop !== undefined) this.loopOneShot = Boolean(opts.loop);
    const prev = this.state;
    const meta = this.def.states[nextState];
    if (meta.oneShot && !this.def.states[this.state]?.oneShot) {
      this.returnState = this.state;
    }
    this.state = nextState;
    this.stateTime = 0;
    this.activeHitbox = null;
    this.displayPose = null;
    this._sampleAccum = 999;
    this._firedStateEvents.clear();
    if (this.def.onStateEnter) this.def.onStateEnter(this, nextState, opts);
    if (prev !== nextState) this.emitEvent('state-change', { from: prev, to: nextState });
  }

  trigger(stateName) { this.setState(stateName, { loop: false }); }

  setDna(patch) {
    Object.assign(this.dna, patch);
    if (patch.motionPreset && MOTION_PRESETS[patch.motionPreset]) {
      this.springs.setPreset(patch.motionPreset);
      this._sampleAccum = 999;
    }
    if (patch.renderStyle && RENDER_PIPELINES[patch.renderStyle]) {
      this.renderStyle = patch.renderStyle;
      this.style = patch.renderStyle;
    }
    if (patch.cadence !== undefined && CADENCE_MODES[String(patch.cadence)]) {
      this.cadence = String(patch.cadence);
      this._sampleAccum = 999;
    }
  }

  setSignal(key, value) { this.signals.set(key, value); }
  patchSignals(obj) { this.signals.patch(obj); }
  interact(zone, gesture = 'tap', payload = {}) {
    return this.def.onInteract ? this.def.onInteract(this, zone, gesture, payload) : null;
  }
  getSocket(name) { return this.sockets[name] || null; }

  getBounds() {
    const ox = this.logicalW * 0.5;
    const oy = this.logicalH * 0.86;
    const w = (this.dna.boundsW ?? 116) * (this.dna.scale ?? 1);
    const h = (this.dna.boundsH ?? 186) * (this.dna.scale ?? 1);
    return { x: ox - w * 0.5, y: oy - h, width: w, height: h };
  }

  getHurtbox() { return this.getBounds(); }
  getHitbox() { return this.activeHitbox; }

  dispose() {
    this.compositor?.dispose();
    this._listeners.clear();
  }

  update(dt) {
    if (this._hitstopTimer > 0) {
      this._hitstopTimer = Math.max(0, this._hitstopTimer - dt);
      return this.lastPose;
    }
    const safeDt = clamp(dt, 0.001, 0.05);
    this.globalTime += safeDt;
    this.stateTime += safeDt;
    this.activeHitbox = null;

    const sig = this.signals.step(safeDt);
    if (this.def.allowFlip !== false) {
      if (Math.abs(sig.vx) > 0.12) this.facing = sig.vx > 0 ? 1 : -1;
      else if (sig.facing) this.facing = sig.facing >= 0 ? 1 : -1;
    }

    const activeOverrides = this.mixer.stepOverrides(safeDt);
    const result = this.def.updatePose(this, safeDt, sig, activeOverrides);
    if (result && result.targets) this.springs.setTargets(result.targets);

    const vals = this.springs.stepAll(safeDt);
    const fullPose = { ...vals, ...(result && result.meta ? result.meta : {}) };

    const cad = CADENCE_MODES[this.cadence] || CADENCE_MODES['60'];
    if (cad.sampleFps > 0 && !this.reducedMotion) {
      this._sampleAccum += safeDt;
      const stepDur = 1 / cad.sampleFps;
      if (!this.displayPose || this._sampleAccum >= stepDur) {
        this._sampleAccum = this._sampleAccum >= stepDur ? this._sampleAccum % stepDur : 0;
        this.displayPose = { ...fullPose };
      }
      this.lastPose = this.displayPose;
    } else {
      this.lastPose = fullPose;
      this.displayPose = fullPose;
    }

    const stMeta = this.def.states?.[this.state];
    const dur = stMeta?.duration ?? 2.0;
    if (stMeta?.oneShot && this.stateTime >= dur) {
      if (!this.loopOneShot) {
        this.emitEvent('state-end', { state: this.state });
        this.setState(this.returnState || this.def.defaultState || 'idle');
      } else {
        this.stateTime = this.stateTime % dur;
        this._firedStateEvents.clear();
      }
    }
    return this.lastPose;
  }

  render(ctx, opts = {}) {
    const { scale = 2, bgColor = null, preserveBackground = false, pixelResolution = 200, x = 0, y = 0, debug = false } = opts;
    const W = this.logicalW;
    const H = this.logicalH;

    if (this.renderStyle === 'hi-bit-pixel' && this.compositor.pixelHiCanvas && this.compositor.pixelHiCtx) {
      const pH = clamp(Math.round(pixelResolution), 140, 240);
      const pW = Math.round((W / H) * pH);
      const hiW = pW * 2;
      const hiH = pH * 2;
      const hc = this.compositor.pixelHiCanvas;
      const ic = this.compositor.pixelIdCanvas;
      const oc = this.compositor.pixelOutCanvas;
      const bc = this.compositor.pixelBloomCanvas;
      if (hc.width !== hiW || hc.height !== hiH) {
        hc.width = hiW; hc.height = hiH;
        if (ic) { ic.width = pW; ic.height = pH; }
        oc.width = pW; oc.height = pH;
      }
      if (bc && (bc.width !== W || bc.height !== H)) { bc.width = W; bc.height = H; }
      this.compositor._pixelIdScale = pW / W;
      this.compositor._lastPalette = [];

      if (this.compositor.pixelIdCtx) {
        this.compositor.pixelIdCtx.setTransform(1, 0, 0, 1, 0, 0);
        this.compositor.pixelIdCtx.clearRect(0, 0, pW, pH);
      }
      if (this.compositor.pixelBloomCtx) {
        this.compositor.pixelBloomCtx.setTransform(1, 0, 0, 1, 0, 0);
        this.compositor.pixelBloomCtx.clearRect(0, 0, W, H);
      }

      const hctx = this.compositor.pixelHiCtx;
      hctx.setTransform(hiW / W, 0, 0, hiH / H, 0, 0);
      hctx.clearRect(0, 0, W, H);
      this.def.renderCharacter(this, hctx, {
        width: W,
        height: H,
        scale: hiW / W,
        boilSeed: 0,
        style: 'hi-bit-pixel',
        bloomCtx: this.compositor.pixelBloomCtx,
      });

      const crispCanvas = this.compositor.quantizePixelArt(pW, pH);

      ctx.save();
      ctx.setTransform(scale, 0, 0, scale, x * scale, y * scale);
      if (bgColor) {
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, W, H);
      } else if (!preserveBackground) {
        ctx.clearRect(0, 0, W, H);
      }
      if (crispCanvas) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(crispCanvas, 0, 0, W, H);
      }
      if (bc && this.compositor.pixelBloomCtx) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.40;
        ctx.drawImage(bc, 0, 0, W, H);
        ctx.restore();
      }
      if (debug) this._renderDebugOverlay(ctx);
      if (opts.showGrid || opts.showBoxes) this._renderGridAndBoxes(ctx, opts);
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, x * scale, y * scale);
    if (bgColor) {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, W, H);
    } else if (!preserveBackground) {
      ctx.clearRect(0, 0, W, H);
    }
    this.def.renderCharacter(this, ctx, {
      width: W,
      height: H,
      scale,
      boilSeed: 0,
      style: this.renderStyle,
      bloomCtx: ctx,
    });
    if (debug) this._renderDebugOverlay(ctx);
    if (opts.showGrid || opts.showBoxes) this._renderGridAndBoxes(ctx, opts);
    ctx.restore();
  }
  setFacing(dir) {
    const d = dir < 0 ? -1 : 1;
    this.facing = d;
    if (this.signals) {
      this.signals.patch({ facing: d });
      if (this.signals.smooth) this.signals.smooth.facing = d;
    }
  }

  setDark(v) {
    this.isDark = Boolean(v);
  }

  setStyle(s) {
    this.renderStyle = s;
    this.style = s;
  }

  setMotionPreset(p) {
    this.motionPreset = p;
    if (this.springs && this.springs.setPreset) this.springs.setPreset(p);
  }

  setCadence(c) {
    this.cadence = c;
  }

  setPointer(x, y, active = true) {
    if (this.signals) {
      this.signals.patch({ pointerX: x, pointerY: y, pointerActive: active ? 1 : 0 });
    }
  }

  _renderGridAndBoxes(ctx, opts) {
    const W = this.logicalW;
    const H = this.logicalH;
    const sc = opts.scale || 2;
    ctx.save();
    ctx.setTransform(sc, 0, 0, sc, 0, 0);
    if (opts.showGrid) {
      ctx.save();
      ctx.strokeStyle = this.isDark ? 'rgba(255,255,255,0.09)' : 'rgba(18,18,22,0.10)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= W; gx += 32) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
      }
      for (let gy = 0; gy <= H; gy += 32) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
      }
      ctx.strokeStyle = this.isDark ? 'rgba(255,255,255,0.28)' : 'rgba(18,18,22,0.28)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(W * 0.5, 0); ctx.lineTo(W * 0.5, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, H * 0.85); ctx.lineTo(W, H * 0.85); ctx.stroke();
      ctx.restore();
    }
    if (opts.showBoxes) {
      ctx.save();
      ctx.lineWidth = 1.25;
      ctx.font = '600 9px monospace';
      for (const [name, z] of Object.entries(this.hitZones || {})) {
        const zx = (this.facing < 0 && this.def.onPointer) ? (W - z.x) : z.x;
        ctx.strokeStyle = this.isDark ? 'rgba(72, 214, 184, 0.90)' : 'rgba(14, 134, 110, 0.90)';
        ctx.fillStyle = this.isDark ? 'rgba(72, 214, 184, 0.13)' : 'rgba(14, 134, 110, 0.13)';
        ctx.beginPath();
        ctx.arc(zx, z.y, z.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = this.isDark ? 'rgba(116, 240, 212, 0.98)' : 'rgba(12, 108, 88, 0.98)';
        ctx.fillText(name.toUpperCase(), zx - z.r * 0.52, z.y - z.r - 3);
      }
      if (this.activeHitbox) {
        const hb = this.activeHitbox;
        ctx.strokeStyle = 'rgba(235, 86, 78, 0.92)';
        ctx.fillStyle = 'rgba(235, 86, 78, 0.16)';
        ctx.fillRect(hb.x, hb.y, hb.width, hb.height);
        ctx.strokeRect(hb.x, hb.y, hb.width, hb.height);
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

export function buildSpriteAtlasLayout(animations, frameW = 160, frameH = 150, maxCols = 8) {
  const frames = {};
  const animMap = {};
  let idx = 0;

  for (const anim of animations) {
    const names = [];
    const count = Math.max(1, anim.frameCount);
    for (let f = 0; f < count; f++) {
      const col = idx % maxCols;
      const row = Math.floor(idx / maxCols);
      const name = `${anim.name}_${String(f).padStart(2, '0')}`;
      frames[name] = {
        frame: { x: col * frameW, y: row * frameH, w: frameW, h: frameH },
        rotated: false,
        trimmed: false,
        spriteSourceSize: { x: 0, y: 0, w: frameW, h: frameH },
        sourceSize: { w: frameW, h: frameH },
        duration: Math.round(1000 / (anim.fps || 12)),
      };
      names.push(name);
      idx++;
    }
    animMap[anim.name] = names;
  }

  const cols = Math.min(maxCols, Math.max(1, idx));
  const rows = Math.max(1, Math.ceil(idx / maxCols));
  return {
    sheetWidth: cols * frameW,
    sheetHeight: rows * frameH,
    cols,
    rows,
    totalFrames: idx,
    atlas: {
      frames,
      animations: animMap,
      meta: {
        format: 'RGBA8888',
        size: { w: cols * frameW, h: rows * frameH },
        scale: '1',
      },
    },
  };
}

export function bakeSpriteSheet(actor, animations, opts = {}) {
  const frameW = opts.frameW ?? 160;
  const frameH = opts.frameH ?? 150;
  const maxCols = opts.maxCols ?? 8;
  const bgColor = opts.bgColor ?? null;
  const includeFrames = Boolean(opts.includeFrames);
  const frames = [];

  const layout = buildSpriteAtlasLayout(animations, frameW, frameH, maxCols);
  const sheet = createOffscreenCanvas(layout.sheetWidth, layout.sheetHeight);
  const sctx = sheet.getContext('2d');
  const temp = createOffscreenCanvas(frameW, frameH);
  const tctx = temp.getContext('2d');

  const prevState = actor.state;
  const prevLoop = actor.loopOneShot;
  const scale = frameW / actor.logicalW;

  let idx = 0;
  for (const anim of animations) {
    const stMeta = actor.def.states?.[anim.name] || {};
    const dur = stMeta.duration || stMeta.cycleDuration || (anim.frameCount / (anim.fps || 12));
    const frameDt = dur / Math.max(1, anim.frameCount);
    actor.setState(anim.name, { loop: true });
    if (!stMeta.oneShot) {
      const warmSteps = Math.max(40, Math.round(dur / 0.016));
      for (let w = 0; w < warmSteps; w++) actor.update(dur / warmSteps);
    }
    for (let f = 0; f < anim.frameCount; f++) {
      const sub = Math.max(1, Math.ceil(frameDt / 0.018));
      for (let s = 0; s < sub; s++) actor.update(frameDt / sub);
      tctx.clearRect(0, 0, frameW, frameH);
      actor.render(tctx, { scale, bgColor });
      sctx.drawImage(temp, (idx % maxCols) * frameW, Math.floor(idx / maxCols) * frameH);
      if (includeFrames && typeof temp.toDataURL === 'function') {
        const key = `${anim.name}_${String(f).padStart(3, '0')}.png`;
        frames.push({ name: key, dataUrl: temp.toDataURL('image/png') });
      }
      idx++;
    }
  }

  actor.setState(prevState, { loop: prevLoop });
  return { canvas: sheet, atlas: layout.atlas, layout, frames };
}

function buildAdaptivePalette256(rgba, pixelCount, reserveTransparent) {
  const targetColors = reserveTransparent ? 255 : 256;
  const maxSamples = 12000;
  const stride = Math.max(1, Math.floor(pixelCount / maxSamples));
  const hist = new Int32Array(32768);
  const sumR = new Float64Array(32768);
  const sumG = new Float64Array(32768);
  const sumB = new Float64Array(32768);
  let unique = 0;

  for (let i = 0; i < pixelCount; i += stride) {
    const o = i * 4;
    if (reserveTransparent && rgba[o + 3] < 48) continue;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const idx = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    if (hist[idx] === 0) unique++;
    hist[idx]++;
    sumR[idx] += r;
    sumG[idx] += g;
    sumB[idx] += b;
  }

  const items = [];
  for (let k = 0; k < 32768; k++) {
    const c = hist[k];
    if (c > 0) {
      items.push({
        count: c,
        r: sumR[k] / c,
        g: sumG[k] / c,
        b: sumB[k] / c,
      });
    }
  }

  if (items.length === 0) {
    const fallback = [];
    for (let i = 0; i < 256; i++) fallback.push([i, i, i]);
    return fallback;
  }

  const makeBox = (list) => {
    let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0, total = 0;
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (it.r < rMin) rMin = it.r;
      if (it.r > rMax) rMax = it.r;
      if (it.g < gMin) gMin = it.g;
      if (it.g > gMax) gMax = it.g;
      if (it.b < bMin) bMin = it.b;
      if (it.b > bMax) bMax = it.b;
      total += it.count;
    }
    const dr = (rMax - rMin) * 1.1;
    const dg = (gMax - gMin) * 1.3;
    const db = (bMax - bMin) * 0.95;
    const axis = dg >= dr && dg >= db ? 'g' : (dr >= db ? 'r' : 'b');
    const span = Math.max(dr, dg, db);
    return { list, total, axis, score: span * Math.pow(total, 0.32), span };
  };

  const boxes = [makeBox(items)];
  while (boxes.length < targetColors) {
    let bestIdx = -1;
    let bestScore = 0;
    for (let i = 0; i < boxes.length; i++) {
      if (boxes[i].list.length > 1 && boxes[i].span > 0.5 && boxes[i].score > bestScore) {
        bestScore = boxes[i].score;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) break;
    const box = boxes[bestIdx];
    const ax = box.axis;
    box.list.sort((a, b) => a[ax] - b[ax]);
    const half = box.total * 0.5;
    let acc = 0;
    let split = 1;
    for (let i = 0; i < box.list.length - 1; i++) {
      acc += box.list[i].count;
      split = i + 1;
      if (acc >= half) break;
    }
    const left = box.list.slice(0, split);
    const right = box.list.slice(split);
    boxes.splice(bestIdx, 1, makeBox(left), makeBox(right));
  }

  const palette = [];
  for (let i = 0; i < boxes.length; i++) {
    const list = boxes[i].list;
    let sr = 0, sg = 0, sb = 0, sc = 0;
    for (let j = 0; j < list.length; j++) {
      const it = list[j];
      sr += it.r * it.count;
      sg += it.g * it.count;
      sb += it.b * it.count;
      sc += it.count;
    }
    if (sc > 0) {
      palette.push([
        Math.max(0, Math.min(255, Math.round(sr / sc))),
        Math.max(0, Math.min(255, Math.round(sg / sc))),
        Math.max(0, Math.min(255, Math.round(sb / sc))),
      ]);
    }
  }
  while (palette.length < 256) {
    palette.push([0, 0, 0]);
  }
  return palette;
}

export class Gif89aEncoder {
  constructor(width, height, delayCs = 4, opts = {}) {
    this.width = width | 0;
    this.height = height | 0;
    this.delayCs = Math.max(2, delayCs | 0);
    this.transparent = Boolean(opts.transparent);
    this.dither = Boolean(opts.dither);
    this.perFramePalette = opts.perFramePalette !== false;
    this.frames = [];
  }

  addFrame(rgbaData) {
    this.frames.push(new Uint8Array(rgbaData));
  }

  encode() {
    const out = [];
    const pushStr = (s) => { for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i)); };
    const push16 = (v) => { out.push(v & 0xff, (v >> 8) & 0xff); };

    const w = this.width;
    const h = this.height;
    const n = w * h;
    const globalPalette = this.frames.length > 0
      ? buildAdaptivePalette256(this.frames[0], n, this.transparent)
      : Array.from({ length: 256 }, (_, i) => [i, i, i]);

    pushStr('GIF89a');
    push16(w);
    push16(h);
    out.push(0xf7, this.transparent ? 0xff : 0x00, 0x00);
    for (let i = 0; i < 256; i++) {
      out.push(globalPalette[i][0], globalPalette[i][1], globalPalette[i][2]);
    }

    out.push(0x21, 0xff, 0x0b);
    pushStr('NETSCAPE2.0');
    out.push(0x03, 0x01, 0x00, 0x00, 0x00);

    const bayer4 = [
      -7.5, 0.5, -5.5, 2.5,
      4.5, -3.5, 6.5, -1.5,
      -4.5, 3.5, -6.5, 1.5,
      7.5, -0.5, 5.5, -2.5,
    ];

    for (let fIdx = 0; fIdx < this.frames.length; fIdx++) {
      const rgba = this.frames[fIdx];
      const useLocal = this.perFramePalette && fIdx > 0;
      const palette = useLocal ? buildAdaptivePalette256(rgba, n, this.transparent) : globalPalette;
      const palLimit = this.transparent ? 255 : 256;

      out.push(0x21, 0xf9, 0x04, this.transparent ? 0x09 : 0x00);
      push16(this.delayCs);
      out.push(this.transparent ? 0xff : 0x00, 0x00, 0x2c);
      push16(0); push16(0); push16(w); push16(h);

      if (useLocal) {
        out.push(0x87);
        for (let i = 0; i < 256; i++) {
          out.push(palette[i][0], palette[i][1], palette[i][2]);
        }
      } else {
        out.push(0x00);
      }
      out.push(8);

      const lut = new Int16Array(32768);
      lut.fill(-1);
      const lookupNearest = (r, g, b) => {
        const cr = r < 0 ? 0 : (r > 255 ? 255 : r);
        const cg = g < 0 ? 0 : (g > 255 ? 255 : g);
        const cb = b < 0 ? 0 : (b > 255 ? 255 : b);
        const key = ((cr >> 3) << 10) | ((cg >> 3) << 5) | (cb >> 3);
        let idx = lut[key];
        if (idx < 0) {
          const qr = (cr & 0xf8) + 4;
          const qg = (cg & 0xf8) + 4;
          const qb = (cb & 0xf8) + 4;
          let best = 0;
          let bestD = Infinity;
          for (let p = 0; p < palLimit; p++) {
            const dr = qr - palette[p][0];
            const dg = qg - palette[p][1];
            const db = qb - palette[p][2];
            const d = dr * dr * 2 + dg * dg * 4 + db * db;
            if (d < bestD) { bestD = d; best = p; }
          }
          idx = best;
          lut[key] = idx;
        }
        return idx;
      };

      const indices = new Uint8Array(n);
      if (this.dither) {
        for (let y = 0; y < h; y++) {
          const rowOff = y * w;
          const by = (y & 3) << 2;
          for (let x = 0; x < w; x++) {
            const i = rowOff + x;
            const o = i * 4;
            if (this.transparent && rgba[o + 3] < 48) {
              indices[i] = 255;
              continue;
            }
            const d = bayer4[by | (x & 3)] * 0.42;
            indices[i] = lookupNearest(
              (rgba[o] + d) | 0,
              (rgba[o + 1] + d) | 0,
              (rgba[o + 2] + d) | 0
            );
          }
        }
      } else {
        for (let i = 0; i < n; i++) {
          const o = i * 4;
          if (this.transparent && rgba[o + 3] < 48) {
            indices[i] = 255;
            continue;
          }
          indices[i] = lookupNearest(rgba[o], rgba[o + 1], rgba[o + 2]);
        }
      }

      const clearCode = 256;
      const eoiCode = 257;
      let codeSize = 9;
      let nextCode = 258;
      let dict = new Map();
      let bitBuf = 0;
      let bitCount = 0;
      const subBlock = [];
      const flushSub = () => {
        if (subBlock.length > 0) {
          out.push(subBlock.length, ...subBlock);
          subBlock.length = 0;
        }
      };
      const emitCode = (code) => {
        bitBuf |= code << bitCount;
        bitCount += codeSize;
        while (bitCount >= 8) {
          subBlock.push(bitBuf & 0xff);
          if (subBlock.length === 255) flushSub();
          bitBuf >>= 8;
          bitCount -= 8;
        }
      };

      emitCode(clearCode);
      let prefix = indices[0];
      for (let i = 1; i < n; i++) {
        const k = indices[i];
        const key = (prefix << 8) | k;
        const found = dict.get(key);
        if (found !== undefined) {
          prefix = found;
        } else {
          emitCode(prefix);
          if (nextCode < 4096) {
            dict.set(key, nextCode++);
            if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
          } else {
            emitCode(clearCode);
            dict = new Map();
            codeSize = 9;
            nextCode = 258;
          }
          prefix = k;
        }
      }
      emitCode(prefix);
      emitCode(eoiCode);
      if (bitCount > 0) subBlock.push(bitBuf & 0xff);
      flushSub();
      out.push(0x00);
    }

    out.push(0x3b);
    return new Uint8Array(out);
  }
}


export function getSupportedVideoFormats() {
  if (typeof MediaRecorder === 'undefined') return [];
  const list = [];
  const mp4Mimes = [
    'video/mp4;codecs=avc1.640028',
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
  ];
  const webmMimes = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const m of mp4Mimes) {
    try {
      if (MediaRecorder.isTypeSupported(m)) {
        list.push({ format: 'mp4', ext: 'mp4', label: 'MP4 (H.264)', mime: m });
        break;
      }
    } catch (_) {}
  }
  for (const m of webmMimes) {
    try {
      if (MediaRecorder.isTypeSupported(m)) {
        list.push({ format: 'webm', ext: 'webm', label: 'WEBM (VP9)', mime: m });
        break;
      }
    } catch (_) {}
  }
  return list;
}

export function recordPromoReel(sourceCanvas, opts = {}) {
  const durationMs = opts.durationMs || 3200;
  const fps = opts.fps || 30;
  const bgHex = opts.bgColor || '#0B0B0D';
  const onProgress = opts.onProgress || null;
  const requestedFormat = (opts.format || 'mp4').toLowerCase();

  return new Promise((resolve, reject) => {
    if (typeof MediaRecorder === 'undefined' || !sourceCanvas) {
      reject(new Error('MediaRecorder unavailable'));
      return;
    }
    const srcW = Math.max(320, sourceCanvas.width || 640);
    const srcH = Math.max(240, sourceCanvas.height || 480);
    const targetAspect = opts.aspectRatio || (srcW / srcH);
    let sx = 0, sy = 0, sw = srcW, sh = srcH;
    const srcAspect = srcW / srcH;
    if (Math.abs(srcAspect - targetAspect) > 0.01) {
      if (srcAspect > targetAspect) {
        sw = Math.round(srcH * targetAspect);
        sx = Math.round((srcW - sw) * 0.5);
      } else {
        sh = Math.round(srcW / targetAspect);
        sy = Math.round((srcH - sh) * 0.5);
      }
    }
    const maxDim = 1920;
    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    const outW = Math.max(320, Math.round((sw * scale) / 2) * 2);
    const outH = Math.max(240, Math.round((sh * scale) / 2) * 2);

    const recCanvas = document.createElement('canvas');
    recCanvas.width = outW;
    recCanvas.height = outH;
    const rctx = recCanvas.getContext('2d');
    rctx.imageSmoothingEnabled = true;
    rctx.imageSmoothingQuality = 'high';

    const onBeforeCapture = opts.onBeforeCapture || null;
    const copyFrame = () => {
      if (onBeforeCapture) { try { onBeforeCapture(); } catch (_) {} }
      rctx.fillStyle = bgHex;
      rctx.fillRect(0, 0, outW, outH);
      try {
        rctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, outW, outH);
      } catch (_) {}
    };
    copyFrame();

    const stream = recCanvas.captureStream ? recCanvas.captureStream(fps) : null;
    if (!stream) {
      reject(new Error('captureStream unavailable'));
      return;
    }

    const supported = getSupportedVideoFormats();
    let chosen = supported.find((s) => s.format === requestedFormat) || supported[0] || { mime: '', ext: 'webm', format: 'webm' };

    let recorder;
    try {
      recorder = chosen.mime
        ? new MediaRecorder(stream, { mimeType: chosen.mime, videoBitsPerSecond: 14000000 })
        : new MediaRecorder(stream);
    } catch (_) {
      recorder = new MediaRecorder(stream);
      const mt = recorder.mimeType || 'video/webm';
      chosen = { mime: mt, ext: mt.includes('mp4') ? 'mp4' : 'webm', format: mt.includes('mp4') ? 'mp4' : 'webm' };
    }

    const chunks = [];
    let finished = false;
    let rafId = 0;
    const startTs = performance.now();

    const finalize = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(rafId);
      stream.getTracks().forEach((t) => { try { t.stop(); } catch (_) {} });
      const mimeType = chosen.mime || recorder.mimeType || 'video/webm';
      const blob = new Blob(chunks, { type: mimeType });
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      resolve({ blob, ext, mimeType, width: outW, height: outH });
    };

    const stopNow = () => {
      if (finished) return;
      cancelAnimationFrame(rafId);
      try {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        } else {
          finalize();
        }
      } catch (_) {
        finalize();
      }
    };

    const pump = (now) => {
      if (finished) return;
      copyFrame();
      const elapsed = now - startTs;
      if (onProgress) onProgress(Math.min(1, elapsed / durationMs));
      if (elapsed >= durationMs) {
        stopNow();
        return;
      }
      rafId = requestAnimationFrame(pump);
    };

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onerror = (ev) => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(rafId);
      stream.getTracks().forEach((t) => { try { t.stop(); } catch (_) {} });
      reject((ev && ev.error) || new Error('MediaRecorder error'));
    };
    recorder.onstop = finalize;

    recorder.start(250);
    rafId = requestAnimationFrame(pump);
    setTimeout(stopNow, durationMs + 450);
  });
}

export function createEntityElementClass(definition) {
  return class TinyBoxElement extends BaseHTMLElement {
    static get observedAttributes() {
      return ['state', 'theme', 'size', 'interactive', 'loop', 'reduced-motion', 'render-style', 'motion-preset', 'cadence'];
    }

    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      const W = definition.logicalWidth ?? 320;
      const H = definition.logicalHeight ?? 300;
      this.shadowRoot.innerHTML = `
        <style>
          :host {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            position: relative;
            user-select: none;
            -webkit-user-select: none;
            touch-action: none;
            width: var(--entity-size, 160px);
            aspect-ratio: ${W} / ${H};
          }
          canvas { width: 100%; height: 100%; display: block; cursor: pointer; }
        </style>
        <canvas aria-label="${definition.displayName || definition.id}"></canvas>
      `;

      this.canvas = this.shadowRoot.querySelector('canvas');
      this.ctx = this.canvas.getContext('2d');
      this.actor = new CharacterActor(definition, { state: definition.defaultState || 'idle', theme: 'dark' });

      const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2.5) : 2;
      this._scale = Math.max(dpr, 2);
      this.canvas.width = Math.round(this.actor.logicalW * this._scale);
      this.canvas.height = Math.round(this.actor.logicalH * this._scale);
      this._rafId = null;
      this._lastTime = 0;
      this._paused = false;
      this._inViewport = true;
      this._interactive = true;
      this._isPointerDown = false;
      this._isStroking = false;
      this._downPos = { x: 0, y: 0 };
      this._lastClickTime = 0;

      this._onPointerMoveWin = this._handlePointerMove.bind(this);
      this._onPointerDown = (e) => {
        if (!this._interactive) return;
        this._isPointerDown = true;
        this._isStroking = false;
        this._downPos = { x: e.clientX, y: e.clientY };
      };
      this._onPointerUpWin = this._handlePointerUp.bind(this);
      this._onVisibility = () => {
        if (document.hidden) this._stopLoop();
        else if (!this._paused && this._inViewport) this._startLoop();
      };
    }

    connectedCallback() {
      this._syncAttributes();
      if (typeof window !== 'undefined') {
        this.canvas.addEventListener('pointerdown', this._onPointerDown);
        window.addEventListener('pointermove', this._onPointerMoveWin, { passive: true });
        window.addEventListener('pointerup', this._onPointerUpWin, { passive: true });
        document.addEventListener('visibilitychange', this._onVisibility);
        if (typeof IntersectionObserver !== 'undefined') {
          this._io = new IntersectionObserver(
            (entries) => {
              this._inViewport = entries.some((e) => e.isIntersecting);
              if (this._inViewport && !this._paused) this._startLoop();
            },
            { threshold: 0.01 }
          );
          this._io.observe(this);
        }
      }
      this._startLoop();
    }

    disconnectedCallback() {
      if (typeof window !== 'undefined') {
        this.canvas.removeEventListener('pointerdown', this._onPointerDown);
        window.removeEventListener('pointermove', this._onPointerMoveWin);
        window.removeEventListener('pointerup', this._onPointerUpWin);
        document.removeEventListener('visibilitychange', this._onVisibility);
        if (this._io) { this._io.disconnect(); this._io = null; }
      }
      this._stopLoop();
    }

    attributeChangedCallback() { this._syncAttributes(); }

    _syncAttributes() {
      const st = this.getAttribute('state');
      if (st && st !== this.actor.state && definition.states?.[st]) {
        const prev = this.actor.state;
        this.actor.setState(st, { loop: this.hasAttribute('loop') && this.getAttribute('loop') !== 'false' });
        this._emit('entity-state-change', { from: prev, to: st });
      }
      const theme = this.getAttribute('theme') || 'auto';
      if (theme === 'auto' && typeof window !== 'undefined' && window.matchMedia) {
        this.actor.isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      } else {
        this.actor.isDark = theme !== 'light';
      }
      const sz = this.getAttribute('size');
      if (sz) this.style.setProperty('--entity-size', /^\d+$/.test(sz.trim()) ? `${sz.trim()}px` : sz);
      this._interactive = this.getAttribute('interactive') !== 'false';
      this.actor.loopOneShot = this.hasAttribute('loop') && this.getAttribute('loop') !== 'false';

      const rmAttr = this.getAttribute('reduced-motion');
      if (rmAttr !== null) this.actor.reducedMotion = rmAttr !== 'false';
      else if (typeof window !== 'undefined' && window.matchMedia) {
        this.actor.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      }

      const rs = this.getAttribute('render-style');
      if (rs) this.actor.setDna({ renderStyle: rs });
      const mp = this.getAttribute('motion-preset');
      if (mp) this.actor.setDna({ motionPreset: mp });
      const cd = this.getAttribute('cadence');
      if (cd) this.actor.setDna({ cadence: cd });
    }

    _resolvePointerHit(clientX, clientY) {
      const r = this.canvas.getBoundingClientRect();
      const lx = r.width ? ((clientX - r.left) / r.width) * this.actor.logicalW : this.actor.logicalW * 0.5;
      const ly = r.height ? ((clientY - r.top) / r.height) * this.actor.logicalH : this.actor.logicalH * 0.5;
      if (definition.hitTest) return { pt: { x: lx, y: ly }, zone: definition.hitTest(this.actor, lx, ly) };
      let best = 'body';
      let bestD = Infinity;
      for (const [name, z] of Object.entries(this.actor.hitZones || {})) {
        const d = Math.hypot(lx - z.x, ly - z.y);
        if (d <= (z.r ?? 28) && d < bestD) { bestD = d; best = name; }
      }
      return { pt: { x: lx, y: ly }, zone: best };
    }

    _handlePointerMove(e) {
      if (!this._interactive) return;
      const r = this.canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nx = clamp((e.clientX - (r.left + r.width * 0.5)) / Math.max(r.width * 1.3, 180), -1, 1);
      const ny = clamp((e.clientY - (r.top + r.height * 0.5)) / Math.max(r.height * 1.3, 180), -1, 1);
      this.actor.patchSignals({ pointerX: nx, pointerY: ny, pointerActive: 1 });

      if (this._isPointerDown && !this._isStroking && Math.hypot(e.clientX - this._downPos.x, e.clientY - this._downPos.y) > 10) {
        this._isStroking = true;
        const { pt, zone } = this._resolvePointerHit(e.clientX, e.clientY);
        const res = this.actor.interact(zone, 'stroke', pt);
        this._emit('entity-interact', { zone, gesture: 'stroke', state: this.actor.state, detail: res });
      }
    }

    _handlePointerUp(e) {
      if (!this._isPointerDown) return;
      this._isPointerDown = false;
      if (this._isStroking) {
        this._isStroking = false;
        this.actor.interact('body', 'stroke-end');
        return;
      }
      const { pt, zone } = this._resolvePointerHit(e.clientX, e.clientY);
      const now = performance.now();
      const gesture = now - this._lastClickTime < 340 ? 'double-tap' : 'tap';
      this._lastClickTime = now;
      const res = this.actor.interact(zone, gesture, pt);
      this._emit('entity-interact', { zone, gesture, state: this.actor.state, detail: res });
    }

    _emit(name, detail) {
      this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
    }

    _startLoop() {
      if (this._rafId !== null || typeof requestAnimationFrame === 'undefined') return;
      this._lastTime = performance.now();
      const tick = (now) => {
        if (this._paused || !this._inViewport || (typeof document !== 'undefined' && document.hidden)) {
          this._rafId = null;
          return;
        }
        const dt = Math.min((now - this._lastTime) / 1000, 0.05);
        this._lastTime = now;
        this.actor.update(dt);
        this.actor.render(this.ctx, { scale: this._scale });
        this._rafId = requestAnimationFrame(tick);
      };
      this._rafId = requestAnimationFrame(tick);
    }

    _stopLoop() {
      if (this._rafId !== null && typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }

    get state() { return this.actor.state; }
    set state(v) { this.setState(v); }
    setState(nextState, opts = {}) {
      const prev = this.actor.state;
      this.actor.setState(nextState, opts);
      this.setAttribute('state', this.actor.state);
      if (prev !== this.actor.state) this._emit('entity-state-change', { from: prev, to: this.actor.state });
    }
    trigger(st) { this.setState(st, { loop: false }); }
    setDna(patch) { this.actor.setDna(patch); }
    setSignal(key, val) { this.actor.setSignal(key, val); }
    interact(zone, gesture = 'tap', payload = {}) {
      const res = this.actor.interact(zone, gesture, payload);
      this._emit('entity-interact', { zone, gesture, state: this.actor.state, detail: res });
      return res;
    }
    pause() { this._paused = true; this._stopLoop(); }
    resume() { this._paused = false; this._startLoop(); }
    dispose() { this._stopLoop(); this.actor.dispose(); }
    renderFrame() { this.actor.render(this.ctx, { scale: this._scale }); }
  };
}

export function measureActorOpticalBounds(def, opts = {}) {
  const lw = (def.canvas && def.canvas[0]) || def.logicalWidth || 320;
  const lh = (def.canvas && def.canvas[1]) || def.logicalHeight || 300;
  const sampleW = Math.round(lw * 0.5);
  const sampleH = Math.round(lh * 0.5);
  const c = createOffscreenCanvas(sampleW, sampleH);
  if (!c) return { cx: lw * 0.5, cy: lh * 0.52, w: lw * 0.72, h: lh * 0.72 };
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const probe = new CharacterActor(def, {
    isDark: opts.isDark !== false,
    style: opts.style || 'cel-comic',
    dna: opts.params ? { ...opts.params } : undefined,
  });
  if (opts.facing) probe.setFacing(opts.facing);
  if (opts.state) probe.setState(opts.state, { loop: true });
  for (let i = 0; i < 24; i++) probe.update(1 / 60);

  let minX = sampleW, minY = sampleH, maxX = 0, maxY = 0, found = false;
  const samples = 8;
  const dur = (probe.currentStateMeta && probe.currentStateMeta.duration) || 1.2;
  const stepDt = dur / samples;

  for (let s = 0; s < samples; s++) {
    ctx.clearRect(0, 0, sampleW, sampleH);
    probe.render(ctx, { scale: 0.5 });
    const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
    for (let y = 0; y < sampleH; y += 2) {
      const row = y * sampleW;
      for (let x = 0; x < sampleW; x += 2) {
        if (data[(row + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          found = true;
        }
      }
    }
    probe.update(stepDt);
  }

  if (!found) return { cx: lw * 0.5, cy: lh * 0.52, w: lw * 0.72, h: lh * 0.72 };
  const bx0 = minX * 2;
  const by0 = minY * 2;
  const bx1 = maxX * 2;
  const by1 = maxY * 2;
  return {
    cx: (bx0 + bx1) * 0.5,
    cy: (by0 + by1) * 0.5,
    w: Math.max(48, bx1 - bx0),
    h: Math.max(48, by1 - by0),
  };
}

export function normalizeEntityDefinition(raw) {
  if (!raw || raw._normalized) return raw;
  const stateEntries = Object.entries(raw.states || {});
  const firstState = stateEntries.length ? stateEntries[0][0] : 'idle';
  const defaultDna = { ...(raw.defaultDna || {}) };
  const dnaSchema = Array.isArray(raw.dnaSchema) ? [...raw.dnaSchema] : [];

  if (raw.params && typeof raw.params === 'object') {
    dnaSchema.length = 0;
    for (const [key, spec] of Object.entries(raw.params)) {
      if (spec && typeof spec === 'object') {
        defaultDna[key] = spec.default;
        dnaSchema.push({
          key,
          label: spec.label || key,
          type: spec.type || 'range',
          min: spec.min,
          max: spec.max,
          step: spec.step,
          options: Array.isArray(spec.options)
            ? spec.options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
            : undefined,
        });
      }
    }
  }

  const dim = raw.dimension || (raw.renderer === 'three-3d' ? '3d' : '2d');
  const is3d = dim === '3d';
  const cam = raw.camera || {};
  const lw = (raw.canvas && raw.canvas[0]) || raw.logicalWidth || 320;
  const lh = (raw.canvas && raw.canvas[1]) || raw.logicalHeight || 300;
  const arch = raw.archetype || (is3d ? 'world' : 'character');

  const norm = {
    ...raw,
    _normalized: true,
    dimension: dim,
    archetype: arch,
    displayName: raw.title || raw.displayName || raw.id,
    title: raw.title || raw.displayName || raw.id,
    category: raw.category || `${dim.toUpperCase()} ${arch[0].toUpperCase() + arch.slice(1)}`,
    entityKind: arch === 'world' || arch === 'architecture' ? 'scene' : (arch === 'prop' ? 'prop' : 'character'),
    renderer: is3d ? 'three-3d' : 'canvas-2d',
    logicalWidth: lw,
    logicalHeight: lh,
    defaultState: raw.defaultState || firstState,
    defaultDna,
    dnaSchema,
  };

  if (is3d) {
    norm.bgHex = cam.background || raw.bgHex || '#0b1324';
    norm.fov = cam.fov ?? raw.fov ?? 30;
    norm.exposure = cam.exposure ?? raw.exposure ?? 1.24;
    norm.fogDensity = cam.fog ?? raw.fogDensity ?? 0.0078;
    norm.cameraTarget = cam.target || raw.cameraTarget || [0, 1.5, 0];
    norm.defaultTheta = cam.yaw ?? raw.defaultTheta ?? 0.62;
    norm.defaultPhi = cam.pitch ?? raw.defaultPhi ?? 1.02;
    norm.defaultRadius = cam.distance ?? raw.defaultRadius ?? 21.5;
    norm.minRadius = cam.minDistance ?? raw.minRadius ?? 6.5;
    norm.maxRadius = cam.maxDistance ?? raw.maxRadius ?? 38.0;
    if (raw.setup && !raw.buildScene) {
      norm.buildScene = (THREE, scene, api, dna) => raw.setup({ THREE, scene, api, params: dna });
    }
    if (raw.update && !raw.updateScene) {
      norm.updateScene = (rig, dt, time, state, dna, scene, createSkyBackdropTexture, THREE) =>
        raw.update({ rig, dt, time, state, params: dna, scene, createSkyBackdropTexture, THREE });
    }
  } else {
    if (raw.setup && !raw.createRig) {
      norm.createRig = (actor) => raw.setup({ actor });
    }
    if (raw.update && !raw.updatePose) {
      norm.updatePose = (actor, dt, sig, overrides) =>
        raw.update({
          actor,
          rig: actor.rig,
          dt,
          time: actor.globalTime ?? 0,
          state: actor.state,
          stateTime: actor.stateTime,
          params: actor.dna,
          signals: sig,
          overrides,
        }) || { targets: {} };
    }
    if (raw.render && !raw.renderCharacter) {
      norm.renderCharacter = (actor, ctx, opts) =>
        raw.render({ actor, rig: actor.rig, ctx, params: actor.dna, ...opts });
    }
    if (raw.interact && !raw.onPointer) {
      norm.onPointer = (actor, kind, x, y) =>
        raw.interact({ actor, rig: actor.rig, kind, x, y, params: actor.dna });
    }
  }

  return norm;
}
