export function createInkCatDefinition(E) {
const STATES = ['idle', 'working', 'waiting', 'success', 'confused', 'pet', 'sleep'];
const ONE_SHOT_STATES = new Set(['success', 'confused']);

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function organicWobble(u, seed, amp) {
  return (
    Math.sin(u * 1.15 + seed * 1.37) * 0.52 +
    Math.sin(u * 2.35 - seed * 0.89 + 1.4) * 0.30 +
    Math.cos(u * 0.58 + seed * 2.11) * 0.18
  ) * amp;
}

class Spring {
  constructor(value = 0, stiffness = 130, damping = 18) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.stiffness = stiffness;
    this.damping = damping;
  }
  set(target, stiffness, damping) {
    this.target = target;
    if (stiffness !== undefined) this.stiffness = stiffness;
    if (damping !== undefined) this.damping = damping;
  }
  impulse(v) {
    this.velocity += v;
  }
  step(dt) {
    const sub = dt > 0.02 ? 2 : 1;
    const h = dt / sub;
    for (let i = 0; i < sub; i++) {
      const f = (this.target - this.value) * this.stiffness;
      const d = -this.velocity * this.damping;
      this.velocity += (f + d) * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }
}

function evalCubic(p0, p1, p2, p3, u) {
  const m = 1 - u;
  const m2 = m * m;
  const u2 = u * u;
  const x = m2 * m * p0.x + 3 * m2 * u * p1.x + 3 * m * u2 * p2.x + u2 * u * p3.x;
  const y = m2 * m * p0.y + 3 * m2 * u * p1.y + 3 * m * u2 * p2.y + u2 * u * p3.y;
  const tx = 3 * m2 * (p1.x - p0.x) + 6 * m * u * (p2.x - p1.x) + 3 * u2 * (p3.x - p2.x);
  const ty = 3 * m2 * (p1.y - p0.y) + 6 * m * u * (p2.y - p1.y) + 3 * u2 * (p3.y - p2.y);
  return { x, y, tx, ty };
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-4) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function lerpSegments(segsA, segsB, t) {
  const out = [];
  for (let i = 0; i < segsA.length; i++) {
    const a = segsA[i], b = segsB[i];
    out.push([
      { x: lerp(a[0].x, b[0].x, t), y: lerp(a[0].y, b[0].y, t) },
      { x: lerp(a[1].x, b[1].x, t), y: lerp(a[1].y, b[1].y, t) },
      { x: lerp(a[2].x, b[2].x, t), y: lerp(a[2].y, b[2].y, t) },
      { x: lerp(a[3].x, b[3].x, t), y: lerp(a[3].y, b[3].y, t) },
    ]);
  }
  return out;
}

function sampleClosedBeziers(segs, stepsPerSeg = 9, boilAmp = 0.65, boilSeed = 0) {
  const pts = [];
  let idx = 0;
  for (let s = 0; s < segs.length; s++) {
    const [p0, p1, p2, p3] = segs[s];
    for (let i = 0; i < stepsPerSeg; i++) {
      const u = i / stepsPerSeg;
      const e = evalCubic(p0, p1, p2, p3, u);
      const len = Math.hypot(e.tx, e.ty) || 1;
      const nx = -e.ty / len;
      const ny = e.tx / len;
      const j = organicWobble(idx * 0.42, boilSeed, boilAmp);
      pts.push({ x: e.x + nx * j, y: e.y + ny * j });
      idx++;
    }
  }
  return pts;
}

function traceSmoothPolygon(ctx, pts) {
  const n = pts.length;
  if (n < 3) return;
  ctx.beginPath();
  const mx0 = (pts[n - 1].x + pts[0].x) * 0.5;
  const my0 = (pts[n - 1].y + pts[0].y) * 0.5;
  ctx.moveTo(mx0, my0);
  for (let i = 0; i < n; i++) {
    const cur = pts[i];
    const nxt = pts[(i + 1) % n];
    ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + nxt.x) * 0.5, (cur.y + nxt.y) * 0.5);
  }
  ctx.closePath();
}

function traceOpenPolyline(ctx, pts) {
  const n = pts.length;
  if (n < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < n - 1; i++) {
    const cur = pts[i];
    const nxt = pts[i + 1];
    ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + nxt.x) * 0.5, (cur.y + nxt.y) * 0.5);
  }
  ctx.lineTo(pts[n - 1].x, pts[n - 1].y);
}

function sampleCatmullChain(joints, subSteps = 4) {
  const n = joints.length;
  const out = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = joints[Math.max(0, i - 1)];
    const p1 = joints[i];
    const p2 = joints[i + 1];
    const p3 = joints[Math.min(n - 1, i + 2)];
    const count = i === n - 2 ? subSteps : subSteps - 1;
    for (let s = 0; s <= count; s++) {
      const t = s / subSteps;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * (
        (2 * p1.x) +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3
      );
      const y = 0.5 * (
        (2 * p1.y) +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3
      );
      out.push({ x, y });
    }
  }
  return out;
}

  class CatRigCore {
    constructor() {
      this._logicalW = 320;
      this._logicalH = 300;
      this._scale = 2;
      this._isDark = true;
      this._state = 'idle';
      this._returnState = 'idle';
      this._stateTime = 0;
      this._globalTime = 0;
      this._loopOneShot = false;
      this._interactive = true;
      this._autoSleep = false;
      this._reducedMotion = false;
      this._dna = { coatColor: '#0D0E12', outlineLight: '#F4F0E8', eyeColor: '#FFFFFF', boilAmp: 1.05 };
      this.ctx = null;
      this._strokeCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
      this._strokeCtx = this._strokeCanvas ? this._strokeCanvas.getContext('2d') : null;
      this._maskCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
      this._maskCtx = this._maskCanvas ? this._maskCanvas.getContext('2d') : null;
    this._affinity = 50;
    this._inactivityTime = 0;
    this._pointerNorm = { x: 0, y: 0 };
    this._pointerActive = false;
    this._pointerLastMove = 0;
    this._isHovering = false;
    this._hoverZone = null;

    
    this._isHolding = false;
    this._pointerDownPos = null;
    this._pointerMovedDist = 0;
    this._lastDragPos = null;
    this._strokeAccum = 0;
    this._petZone = 'head';
    this._isPetting = false;
    this._petAfterglow = 0;

    
    this._playModeTimer = 0;
    this._swatTimer = -1;

    
    this._confusedDir = 1;
    this._lastClickTime = 0;
    this._rapidTapCount = 0;
    this._unimpressedTimer = 0;
    this._stretchTimer = -1;
    this._tailEvadeTimer = 0;
    this._tailEvadeDir = 1;
    this._tailPokeCount = 0;
    this._pawClickSide = 1;
    this._pawClickTimer = 0;
    this._earGlanceTimer = 0;
    this._earGlanceDir = 0;
    this._headAckTimer = 0;

    
    this._nextBlink = 3.4;
    this._blinkTimer = -1;
    this._blinkDur = 0.24;
    this._slowBlinkTimer = -1;
    this._nextEarFlick = 5.2;
    this._nextSaccade = 3.2;
    this._saccadeTarget = { x: 0, y: 0 };
    this._ambientTimer = 9.0;

    this._bones = {
      face: { x: 168, y: 180 },
      earL: { x: 136, y: 120 },
      earR: { x: 200, y: 120 },
      back: { x: 152, y: 222 },
      pawL: { x: 146, y: 254 },
      pawR: { x: 194, y: 254 },
      tailPts: [],
    };

    
    this.sp = {
      rootX: new Spring(16, 90, 16),
      leanX: new Spring(0, 85, 16),
      bodyH: new Spring(116, 90, 16),
      bodyWTop: new Spring(44, 95, 16),
      bodyWBot: new Spring(50, 95, 16),
      breath: new Spring(0, 100, 17),
      backArch: new Spring(0, 85, 15),
      pawLiftL: new Spring(0, 155, 16),
      pawLiftR: new Spring(0, 155, 16),
      swatAmt: new Spring(0, 180, 16),

      sleepMorph: new Spring(0, 30, 11.2),

      earL: new Spring(0.0, 150, 14),
      earR: new Spring(0.0, 150, 14),

      lookX: new Spring(0, 95, 16),
      lookY: new Spring(0, 95, 16),
      lidL: new Spring(0.28, 125, 17),
      lidR: new Spring(0.28, 125, 17),
      lowerLid: new Spring(0.02, 120, 17),
      eyeLScale: new Spring(1.0, 130, 17),
      eyeRScale: new Spring(1.0, 130, 17),
      pupilScale: new Spring(1.0, 115, 16),
      faceTilt: new Spring(0.0, 85, 15),
      headNodY: new Spring(0.0, 95, 16),

      
      t1x: new Spring(-70, 56, 12.5),
      t1y: new Spring(-16, 56, 12.5),
      t2x: new Spring(-90, 50, 11.8),
      t2y: new Spring(-56, 50, 11.8),
      t3x: new Spring(-84, 44, 11.0),
      t3y: new Spring(-106, 44, 11.0),

      sparkOp: new Spring(0, 120, 16),
      sparkProg: new Spring(0, 100, 15),

      
      mouthOpen: new Spring(0, 125, 16.5),     
      mouthW: new Spring(5.2, 125, 16.5),      
      mouthCY: new Spring(14.6, 125, 16.5),    
      mouthMidY: new Spring(17.4, 125, 16.5),  
      mouthEndY: new Spring(15.4, 125, 16.5),  
    };

    this._eyeMode = 'open';
    this._eyeTargetMode = 'open';
    this._eyeTransPhase = 0;
    this._eyeTransDir = 0;

    }

    _syncBuffers(s) {
      if (!this._strokeCanvas || !this._maskCanvas) return;
      const bw = Math.max(1, Math.round(this._logicalW * s));
      const bh = Math.max(1, Math.round(this._logicalH * s));
      if (this._strokeCanvas.width !== bw || this._strokeCanvas.height !== bh) {
        this._strokeCanvas.width = bw;
        this._strokeCanvas.height = bh;
        this._maskCanvas.width = bw;
        this._maskCanvas.height = bh;
      }
    }

    pet(zone = 'head') {
      this._petZone = zone === 'back' ? 'back' : 'head';
      this._inactivityTime = 0;
      this._playModeTimer = 0;
      this._bumpAffinity(3);
      this._isPetting = true;
      this._petAfterglow = 2.4;
      if (this._state !== 'pet') {
        this._returnState = ONE_SHOT_STATES.has(this._state) ? 'idle' : this._state;
        this.setState('pet');
      }
      this._emitInteract(this._petZone, 'stroke');
    }

    stretch() {
      if (this._state === 'sleep') this.setState('idle');
      this._stretchTimer = 0;
      this._inactivityTime = 0;
      this._emitInteract('body', 'stretch');
    }

    triggerHuntLock() {
      if (this._state !== 'idle') this.setState('idle');
      this._playModeTimer = 5.5;
      this._inactivityTime = 0;
      this._emitInteract('eyes', 'hunt');
    }

    slowBlink() {
      this._slowBlinkTimer = 0;
    }

    poke(zone = 'head') {
      this._inactivityTime = 0;
      if (this._state === 'sleep') {
        this.setState('idle');
        return;
      }
      if (this._playModeTimer > 0) {
        this._swatTimer = 0;
        this._playModeTimer = 3.5;
        this._bumpAffinity(2);
        this._emitInteract('paws', 'swat');
        return;
      }
      if (zone === 'tail') {
        this._tailPokeCount++;
        this._triggerTailEvade();
        this._emitInteract('tail', this._tailPokeCount >= 3 ? 'annoyed' : 'tap');
        if (this._tailPokeCount >= 3) this._tailPokeCount = 0;
        return;
      }
      if (zone === 'ear-l' || zone === 'ear-r') {
        const isLeft = zone === 'ear-l';
        if (isLeft) this.sp.earL.impulse(-6.8);
        else this.sp.earR.impulse(-6.8);
        this.sp.faceTilt.impulse(isLeft ? -36 : 36);
        this._earGlanceTimer = 0.72;
        this._earGlanceDir = isLeft ? -1 : 1;
        this._bumpAffinity(1);
        this._emitInteract(zone, 'tap');
        return;
      }
      if (zone === 'paw-l' || zone === 'paw-r' || zone === 'paws') {
        this._pawClickSide = zone === 'paw-l' ? -1 : 1;
        this._pawClickTimer = 0.72;
        if (this._pawClickSide < 0) this.sp.pawLiftL.impulse(28);
        else this.sp.pawLiftR.impulse(28);
        this._emitInteract('paws', 'tap');
        return;
      }

      const now = this._globalTime;
      if (now - this._lastClickTime < 0.72) {
        this._rapidTapCount++;
      } else {
        this._rapidTapCount = 1;
      }
      this._lastClickTime = now;

      if (this._rapidTapCount >= 3) {
        this._rapidTapCount = 0;
        this._unimpressedTimer = 1.7;
        this.sp.earL.impulse(-4.5);
        this.sp.earR.impulse(-4.5);
        this._emitInteract('head', 'combo');
        return;
      }

      this._headAckTimer = 0.68;
      this._slowBlinkTimer = 0;
      this._bumpAffinity(2);
      this._emitInteract(zone, 'tap');
    }

    lookAtNorm(nx, ny) {
      this._pointerNorm.x = clamp(nx, -1, 1);
      this._pointerNorm.y = clamp(ny, -1, 1);
      this._pointerActive = true;
      this._pointerLastMove = this._globalTime;
    }

    getHoverCursor() {
      if (this._isHolding && (this._hoverZone === 'head' || this._hoverZone === 'back' || this._isPetting)) return 'grabbing';
      if (this._hoverZone === 'head' || this._hoverZone === 'back') return 'grab';
      if (this._hoverZone) return 'pointer';
      return 'default';
    }

    handlePointerDown(lx, ly) {
      this._inactivityTime = 0;
      const zone = this._hitTestZone(lx, ly);
      this._hoverZone = zone;
      this._isHolding = true;
      this._isHovering = true;
      this._pointerDownPos = { x: lx, y: ly, zone: zone || 'head' };
      this._lastDragPos = { x: lx, y: ly };
      this._pointerMovedDist = 0;
      this._strokeAccum = 0;
      this._petZone = zone === 'back' ? 'back' : 'head';
    }

    handlePointerMove(lx, ly) {
      this._inactivityTime = 0;
      this._pointerNorm.x = clamp((lx / this._logicalW) * 2 - 1, -1, 1);
      this._pointerNorm.y = clamp((ly / this._logicalH) * 2 - 1, -1, 1);
      this._pointerActive = true;
      this._pointerLastMove = this._globalTime;
      this._isHovering = true;
      const zone = this._hitTestZone(lx, ly);
      this._hoverZone = zone;

      if (!this._isHolding || !this._lastDragPos) return;
      const step = Math.hypot(lx - this._lastDragPos.x, ly - this._lastDragPos.y);
      this._pointerMovedDist += step;
      this._lastDragPos = { x: lx, y: ly };

      if ((zone === 'head' || zone === 'back' || this._isPetting) && step > 0.8 && step < 90) {
        this._strokeAccum += step;
        if (zone === 'back') this._petZone = 'back';
        else if (zone === 'head') this._petZone = 'head';

        if (this._strokeAccum > 14 && this._state !== 'sleep') {
          this._strokeAccum = 0;
          this._bumpAffinity(1.5);
          if (!this._isPetting) {
            this._isPetting = true;
            this._playModeTimer = 0;
            this._returnState = ONE_SHOT_STATES.has(this._state) ? 'idle' : this._state;
            this.setState('pet');
            this._emitInteract(this._petZone, 'stroke');
          }
          this._petAfterglow = 1.4;
        }
      }
    }

    handlePointerUp(lx, ly) {
      if (!this._isHolding || !this._pointerDownPos) return;
      const wasTap = this._pointerMovedDist < 10;
      const tapZone = this._pointerDownPos.zone || this._hitTestZone(lx, ly) || 'head';

      this._isHolding = false;
      this._pointerDownPos = null;
      this._lastDragPos = null;

      if (this._isPetting) {
        this._petAfterglow = 0.9;
        this._slowBlinkTimer = 0;
        return;
      }

      if (wasTap) {
        const now = this._globalTime;
        if (this._lastDoubleTapTime >= 0 && now - this._lastDoubleTapTime < 0.34 && (tapZone === 'head' || tapZone === 'back') && this._state !== 'sleep') {
          this._lastDoubleTapTime = -10;
          this.stretch();
          return;
        }
        this._lastDoubleTapTime = now;
        this.poke(tapZone);
      }
    }

    setState(nextState, opts = {}) {
    if (!STATES.includes(nextState)) return;
    const prev = this._state;
    if (!ONE_SHOT_STATES.has(nextState) && nextState !== 'pet') {
      this._returnState = nextState;
    } else if (!ONE_SHOT_STATES.has(prev) && prev !== 'pet') {
      this._returnState = prev;
    }
    if (opts.loop !== undefined) this._loopOneShot = Boolean(opts.loop);

    this._state = nextState;
    this._stateTime = 0;
    if (nextState !== 'sleep') this._inactivityTime = 0;
    if (nextState !== 'idle') this._playModeTimer = 0;

    if (nextState === 'confused') {
      if (this._pointerActive && Math.abs(this._pointerNorm.x) > 0.12) {
        this._confusedDir = this._pointerNorm.x > 0 ? 1 : -1;
      } else {
        this._confusedDir = 1;
      }
    }

    if (prev !== nextState && !this._reducedMotion) {
      if (nextState === 'idle' && prev === 'sleep') {
        this._stretchTimer = 0;
        this._emitInteract('body', 'wake');
      }
    }

    if (prev !== nextState) {
    }
  }

  _hitTestZone(lx, ly) {
    const b = this._bones;
    if (Math.hypot(lx - b.earL.x, ly - b.earL.y) < 24) return 'ear-l';
    if (Math.hypot(lx - b.earR.x, ly - b.earR.y) < 24) return 'ear-r';
    if (this.sp.sleepMorph.value < 0.4) {
      if (Math.hypot(lx - b.pawL.x, ly - b.pawL.y) < 22) return 'paw-l';
      if (Math.hypot(lx - b.pawR.x, ly - b.pawR.y) < 22) return 'paw-r';
    }
    if (Math.hypot((lx - b.face.x) / 46, (ly - b.face.y) / 34) <= 1.0) return 'head';

    const pts = b.tailPts;
    for (let i = 0; i < pts.length - 1; i++) {
      if (distToSegment(lx, ly, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) < 17) return 'tail';
    }

    if (Math.hypot((lx - b.back.x) / 56, (ly - b.back.y) / 40) <= 1.0) return 'back';
    return null;
  }

  _triggerTailEvade() {
    
    this._tailEvadeTimer = 0.96;
    this._tailEvadeDir = this._tailEvadeDir > 0 ? -1 : 1;
    this.sp.earL.impulse(-3.6);
  }

  _bumpAffinity(delta) {
    const prev = Math.round(this._affinity);
    this._affinity = clamp(this._affinity + delta, 0, 100);
    const next = Math.round(this._affinity);
    if (next !== prev) {
    }
  }

  _emitInteract(zone, gesture) {
  }

  

  _update(dt) {
    const m = this._reducedMotion ? 0.2 : 1.0;
    this._globalTime += dt;
    this._stateTime += dt;
    const t = this._globalTime;
    const st = this._stateTime;

    if (this._playModeTimer > 0) this._playModeTimer = Math.max(0, this._playModeTimer - dt);
    if (this._unimpressedTimer > 0) this._unimpressedTimer = Math.max(0, this._unimpressedTimer - dt);
    if (this._tailEvadeTimer > 0) this._tailEvadeTimer = Math.max(0, this._tailEvadeTimer - dt);
    if (this._headAckTimer > 0) this._headAckTimer = Math.max(0, this._headAckTimer - dt);
    if (this._pawClickTimer > 0) this._pawClickTimer = Math.max(0, this._pawClickTimer - dt);
    if (this._earGlanceTimer > 0) this._earGlanceTimer = Math.max(0, this._earGlanceTimer - dt);

    if (this._stretchTimer >= 0) {
      this._stretchTimer += dt;
      if (this._stretchTimer >= 1.65) this._stretchTimer = -1;
    }
    if (this._swatTimer >= 0) {
      this._swatTimer += dt;
      if (this._swatTimer >= 0.48) this._swatTimer = -1;
    }

    if (this._isPetting && !this._isHolding) {
      this._petAfterglow -= dt;
      if (this._petAfterglow <= 0) {
        this._isPetting = false;
        if (this._state === 'pet' && !this._loopOneShot) {
          this.setState(this._returnState || 'idle');
        }
      }
    }

    if (this._state === 'idle' && !this._isHovering && !this._isHolding) {
      this._inactivityTime += dt;
      if (this._autoSleep && this._inactivityTime > 26) this.setState('sleep');
    } else if (this._state !== 'sleep') {
      this._inactivityTime = 0;
    }

    if (this._pointerActive && t - this._pointerLastMove > 4.5 && !this._isHovering) {
      this._pointerActive = false;
    }

    if (this._state === 'idle' && this._playModeTimer <= 0 && !this._reducedMotion) {
      this._ambientTimer -= dt;
      if (this._ambientTimer <= 0) {
        this._ambientTimer = 8.5 + Math.random() * 7.0;
        const r = Math.random();
        if (r < 0.55) this._slowBlinkTimer = 0;
        else if (r < 0.85) this.sp.earL.impulse(-3.2);
        else this.sp.t3x.impulse(42);
      }
    }

    this._nextSaccade -= dt;
    if (this._nextSaccade <= 0) {
      this._nextSaccade = 3.2 + Math.random() * 3.8;
      if (Math.random() < 0.5) this._saccadeTarget = { x: 0, y: 0 };
      else this._saccadeTarget = { x: (Math.random() - 0.5) * 0.62, y: (Math.random() - 0.5) * 0.22 };
    }

    if (this._slowBlinkTimer >= 0) {
      this._slowBlinkTimer += dt;
      if (this._slowBlinkTimer >= 0.95) this._slowBlinkTimer = -1;
    }
    const canBlink = this._state === 'idle' || this._state === 'waiting' || this._state === 'working' || this._state === 'confused';
    if (canBlink && this._slowBlinkTimer < 0 && this._playModeTimer <= 0) {
      if (this._blinkTimer >= 0) {
        this._blinkTimer += dt;
        if (this._blinkTimer >= this._blinkDur) {
          this._blinkTimer = -1;
          this._nextBlink = 3.4 + Math.random() * 4.2;
        }
      } else {
        this._nextBlink -= dt;
        if (this._nextBlink <= 0) {
          this._blinkTimer = 0;
          this._blinkDur = 0.24;
        }
      }
    } else {
      this._blinkTimer = -1;
    }

    if (this._state !== 'sleep' && !this._reducedMotion) {
      this._nextEarFlick -= dt;
      if (this._nextEarFlick <= 0) {
        this._nextEarFlick = 5.0 + Math.random() * 5.5;
        if (Math.random() > 0.5) this.sp.earL.impulse(-3.2);
        else this.sp.earR.impulse(-3.2);
      }
    }

    
    let rootX = 16;
    let leanX = 0;
    let bodyH = 116;
    let bodyWTop = 44;
    let bodyWBot = 50;
    let breath = Math.sin(t * 1.45) * 1.4 * m;
    let backArch = 0;
    let pawLiftL = this._pawClickTimer > 0 && this._pawClickSide < 0 ? 8.5 : 0;
    let pawLiftR = this._pawClickTimer > 0 && this._pawClickSide > 0 ? 8.5 : 0;
    let swatAmt = 0;
    let sleepMorph = 0;

    let earL = 0.0;
    let earR = 0.0;

    let lookX = this._pointerActive ? this._pointerNorm.x : this._saccadeTarget.x * 0.45;
    let lookY = this._pointerActive ? this._pointerNorm.y : this._saccadeTarget.y * 0.22;

    let lidL = 0.28;
    let lidR = 0.28;
    let lowerLid = 0.02;
    let eyeLScale = 1.0;
    let eyeRScale = 1.0;
    let pupilScale = 1.0;
    let faceTilt = 0.0;
    let headNodY = 0.0;
    let eyeMode = 'open';

    
    const tw1 = Math.sin(t * 1.25) * m;
    const tw2 = Math.sin(t * 1.25 - 0.65) * m;
    const tw3 = Math.sin(t * 1.25 - 1.30) * m;

    
    let t1x = -70 + tw1 * 2.5;
    let t1y = -15 + tw1 * 1.8;
    let t2x = -90 + tw2 * 5.5;
    let t2y = -56 + tw2 * 3.5;
    let t3x = -84 + tw3 * 10.5;
    let t3y = -106 + Math.cos(t * 1.25 - 1.0) * 3.0 * m;

    let sparkOp = 0;
    let sparkProg = 0;
    let mouthOpen = 0;
    let mouthW = this.sp.mouthW.target;
    let mouthCY = this.sp.mouthCY.target;
    let mouthMidY = this.sp.mouthMidY.target;
    let mouthEndY = this.sp.mouthEndY.target;

    
    switch (this._state) {
      case 'idle': {
        if (this._playModeTimer > 0) {
          
          bodyH = 102;
          bodyWBot = 54;
          earL = 0.22;
          earR = 0.22;
          lidL = 0.0;
          lidR = 0.0;
          pupilScale = 1.34;
          const twFast = Math.sin(t * 7.5) * m;
          const twFastLag = Math.sin(t * 7.5 - 0.7) * m;
          t1x = -74;
          t1y = -11;
          t2x = -96 + twFast * 4.5;
          t2y = -34 + twFast * 3.0;
          t3x = -102 + twFastLag * 12.0;
          t3y = -68 + Math.cos(t * 7.5) * 4.0 * m;
        } else if (this._autoSleep && this._inactivityTime > 18) {
          const drowsy = clamp((this._inactivityTime - 18) / 8, 0, 1);
          lidL = lerp(0.28, 0.72, drowsy);
          lidR = lerp(0.28, 0.72, drowsy);
        }
        break;
      }

      case 'working': {
        
        
        
        bodyH = 100;
        bodyWTop = 45;
        bodyWBot = 55;
        leanX = 5;
        headNodY = 5.0;
        earL = 0.26;
        earR = 0.26;
        lidL = 0.36;
        lidR = 0.36;
        lowerLid = 0.14;
        pupilScale = 0.92;

        if (!this._isHovering) {
          const cyc = (t * 0.56) % 1;
          if (cyc < 0.30) lookX = lerp(-0.54, -0.05, easeOutCubic(cyc / 0.30));
          else if (cyc < 0.60) lookX = lerp(-0.05, 0.44, easeOutCubic((cyc - 0.30) / 0.30));
          else if (cyc < 0.84) lookX = lerp(0.44, 0.70, easeOutCubic((cyc - 0.60) / 0.24));
          else lookX = lerp(0.70, -0.54, easeOutCubic((cyc - 0.84) / 0.16));
          lookY = 0.18;
        }

        const flick = Math.pow(Math.max(0, Math.sin(t * 2.2)), 4) * m;
        t1x = -72;
        t1y = -12;
        t2x = -95 + flick * 3;
        t2y = -36 + flick * 5;
        t3x = -94 + flick * 18;
        t3y = -78 + flick * 8;
        break;
      }

      case 'waiting': {
        
        
        
        bodyH = 122;
        bodyWTop = 42;
        bodyWBot = 46;
        earL = 0.28;
        earR = -0.06;
        lidL = 0.10;
        lidR = 0.16;
        pupilScale = 1.08;

        if (!this._pointerActive) {
          lookX = Math.sin(t * 0.55) * 0.32;
          lookY = -0.22;
        }

        const w1 = Math.sin(t * 1.35) * m;
        const w2 = Math.sin(t * 1.35 - 0.65) * m;
        const w3 = Math.sin(t * 1.35 - 1.30) * m;
        t1x = -68 + w1 * 2.5;
        t1y = -17;
        t2x = -86 + w2 * 6.5;
        t2y = -68;
        t3x = -74 + w3 * 13.0;
        t3y = -122 + Math.cos(t * 1.35 - 1.0) * 3.0 * m;
        break;
      }

      case 'success': {
        
        
        
        const dur = 2.0;
        const p = this._loopOneShot ? (st % dur) / dur : clamp(st / dur, 0, 1);
        const swell = p < 0.20 ? easeOutCubic(p / 0.20) : p < 0.78 ? 1.0 : 1 - easeInOutSine((p - 0.78) / 0.22);

        bodyH = 116 + swell * 6.0 * m;
        bodyWBot = 49;
        headNodY = -swell * 3.0 + Math.sin(p * Math.PI * 2) * 2.8 * swell * m;
        earL = 0.22 * swell;
        earR = 0.22 * swell;
        eyeMode = swell > 0.22 ? 'happy' : 'open';
        mouthOpen = smoothstep(0.18, 0.52, swell);
        mouthW = 5.4; mouthCY = 14.6; mouthMidY = 17.6; mouthEndY = 15.4;

        const quiver = Math.sin(t * 15) * 4.0 * swell * m;
        t1x = lerp(-70, -66, swell);
        t1y = lerp(-15, -20, swell);
        t2x = lerp(-90, -84, swell) + quiver * 0.35;
        t2y = lerp(-56, -86, swell);
        t3x = lerp(-84, -62, swell) + quiver;
        t3y = lerp(-106, -132, swell);

        const spk = clamp((p - 0.10) / 0.70, 0, 1);
        sparkOp = Math.sin(spk * Math.PI);
        sparkProg = easeOutCubic(spk);

        if (!this._loopOneShot && st >= dur) {
          this.setState(this._returnState || 'idle');
        }
        break;
      }

      case 'confused': {
        
        const dur = 2.1;
        const p = this._loopOneShot ? (st % dur) / dur : clamp(st / dur, 0, 1);

        let tiltAmt = 0;
        if (p < 0.22) tiltAmt = easeInOutSine(p / 0.22);
        else if (p < 0.76) tiltAmt = 1.0 + Math.sin((p - 0.22) * Math.PI * 2) * 0.04;
        else tiltAmt = 1 - easeInOutSine((p - 0.76) / 0.24);

        const dir = this._confusedDir;
        leanX = dir * 10.5 * tiltAmt * m;
        faceTilt = dir * 13.5 * tiltAmt * m;

        earL = dir > 0 ? -0.34 * tiltAmt : 0.32 * tiltAmt;
        earR = dir > 0 ? 0.32 * tiltAmt : -0.34 * tiltAmt;

        eyeLScale = lerp(1.0, dir > 0 ? 0.84 : 1.18, tiltAmt);
        eyeRScale = lerp(1.0, dir > 0 ? 1.18 : 0.84, tiltAmt);
        lidL = lerp(0.28, dir > 0 ? 0.40 : 0.0, tiltAmt);
        lidR = lerp(0.28, dir > 0 ? 0.0 : 0.40, tiltAmt);
        pupilScale = lerp(1.0, 1.14, tiltAmt);
        mouthOpen = smoothstep(0.16, 0.56, tiltAmt);
        mouthW = 5.3; mouthCY = 14.2; mouthMidY = 15.8; mouthEndY = 17.2;

        if (!this._pointerActive) {
          lookX = dir * 0.42 * tiltAmt;
          lookY = -0.06 * tiltAmt;
        }

        t1x = -70;
        t1y = -16;
        t2x = -92;
        t2y = -68;
        t3x = lerp(-84, -68, tiltAmt) + Math.sin(t * 1.8) * 3.5 * m;
        t3y = lerp(-106, -118, tiltAmt);

        if (!this._loopOneShot && st >= dur) {
          this.setState(this._returnState || 'idle');
        }
        break;
      }

      case 'pet': {
        
        const isBack = this._petZone === 'back';
        const purrBreath = Math.sin(t * 2.5) * 2.8 * m;

        bodyH = (isBack ? 116 : 104) + purrBreath;
        bodyWTop = 46;
        bodyWBot = 55;
        backArch = isBack ? 16.0 : 2.5;
        headNodY = isBack ? 5.5 : -4.5 + Math.sin(t * 2.5) * 1.5 * m;
        faceTilt = isBack ? -5.0 : 3.5;

        earL = -0.44;
        earR = -0.44;
        eyeMode = 'happy';
        mouthOpen = 1.0;
        mouthW = 5.4; mouthCY = 14.6; mouthMidY = 17.6; mouthEndY = 15.4;

        
        const tremor = Math.sin(t * 14) * 3.5 * m;
        t1x = -68;
        t1y = -18;
        t2x = -86 + tremor * 0.35;
        t2y = -76;
        t3x = -68 + tremor;
        t3y = -126;
        break;
      }

      case 'sleep': {
        
        const phase = (t * 0.22) % 1;
        const sleepBreath = easeInOutSine(phase < 0.45 ? phase / 0.45 : 1 - (phase - 0.45) / 0.55);

        sleepMorph = 1;
        rootX = 4;
        breath = sleepBreath * 4.0 * m;
        faceTilt = 4.2 - sleepBreath * 0.8 * m;
        earL = -0.22 - sleepBreath * 0.03;
        earR = -0.28 - sleepBreath * 0.03;
        eyeMode = 'sleep';
        lookX = 0;
        lookY = 0.1;
        break;
      }
    }

    

    
    if (this._stretchTimer >= 0) {
      const p = this._stretchTimer / 1.65;
      const sAmt = p < 0.28 ? easeInOutSine(p / 0.28) : p < 0.72 ? 1.0 : 1 - easeInOutSine((p - 0.72) / 0.28);
      bodyH = lerp(bodyH, 126, sAmt * m);
      backArch = lerp(backArch, 16, sAmt * m);
      leanX = lerp(leanX, 9, sAmt * m);
      earL = lerp(earL, -0.30, sAmt);
      earR = lerp(earR, -0.30, sAmt);
      eyeMode = sAmt > 0.22 ? 'happy' : eyeMode;
      if (sAmt > 0.22) {
        mouthOpen = Math.max(mouthOpen, smoothstep(0.22, 0.55, sAmt));
        mouthW = 5.4; mouthCY = 14.6; mouthMidY = 17.6; mouthEndY = 15.4;
      }
      t1x = lerp(t1x, -66, sAmt);
      t1y = lerp(t1y, -20, sAmt);
      t2x = lerp(t2x, -84, sAmt);
      t2y = lerp(t2y, -86, sAmt);
      t3x = lerp(t3x, -64, sAmt);
      t3y = lerp(t3y, -134, sAmt);
    }

    
    if (this._swatTimer >= 0) {
      const p = this._swatTimer / 0.48;
      swatAmt = Math.sin(clamp(p / 0.55, 0, 1) * Math.PI);
      leanX += swatAmt * 9 * m;
      earL = 0.24;
      earR = 0.24;
      lidL = 0;
      lidR = 0;
      pupilScale = 1.35;
    }

    
    if (this._earGlanceTimer > 0 && this._state !== 'sleep') {
      lookX = this._earGlanceDir * 0.72;
      lookY = -0.35;
    }

    
    if (this._pawClickTimer > 0 && this._state !== 'sleep') {
      lookX = this._pawClickSide * 0.32;
      lookY = 0.62;
      headNodY += 3.0;
    }

    
    if (this._unimpressedTimer > 0 && this._state !== 'sleep') {
      lidL = 0.56;
      lidR = 0.56;
      lowerLid = 0.16;
      earL = -0.28;
      earR = -0.28;
      pupilScale = 0.88;
      mouthOpen = 1.0;
      mouthW = 4.3; mouthCY = 15.6; mouthMidY = 15.4; mouthEndY = 15.6;
    }

    
    if (this._tailEvadeTimer > 0 && this._state !== 'sleep') {
      const p = 1 - this._tailEvadeTimer / 0.96; 
      const env = Math.sin(clamp(p, 0, 1) * Math.PI);
      const d = this._tailEvadeDir; 

      
      const wRoot = Math.sin(clamp((p - 0.00) / 0.55, 0, 1) * Math.PI);
      const wMid  = Math.sin(clamp((p - 0.14) / 0.60, 0, 1) * Math.PI);
      const wTip  = Math.sin(clamp((p - 0.28) / 0.65, 0, 1) * Math.PI);

      
      t1x += (d > 0 ? 10 : -8) * wRoot * m;
      t1y -= 8 * wRoot * m;
      t2x += (d > 0 ? 18 : -16) * wMid * m;
      t2y -= 14 * wMid * m;
      t3x += (d > 0 ? 28 : -22) * wTip * m - (d > 0 ? 10 : -8) * wRoot * m; 
      t3y -= 18 * wTip * m;

      lookX = lerp(lookX, -0.82, env);
      lookY = lerp(lookY, 0.20, env);
      faceTilt -= 5.0 * env * m;
      lidL = Math.max(lidL, lerp(0.28, 0.40, env));
      lidR = Math.max(lidR, lerp(0.28, 0.40, env));
    }

    
    if (this._headAckTimer > 0 && this._state !== 'sleep') {
      const k = Math.sin((this._headAckTimer / 0.68) * Math.PI);
      headNodY += k * 2.8 * m;
      earL -= 0.16 * k;
      earR -= 0.16 * k;
    }

    
    if (this._slowBlinkTimer >= 0 && eyeMode === 'open') {
      const sp = this._slowBlinkTimer / 0.95;
      let closeAmt = 0;
      if (sp < 0.32) closeAmt = easeInOutSine(sp / 0.32);
      else if (sp < 0.64) closeAmt = 1.0;
      else closeAmt = 1 - easeInOutSine((sp - 0.64) / 0.36);
      lidL = lerp(lidL, 1.02, closeAmt);
      lidR = lerp(lidR, 1.02, closeAmt);
      lowerLid = lerp(lowerLid, 0.24, closeAmt);
    } else if (this._blinkTimer >= 0 && eyeMode === 'open') {
      const bp = this._blinkTimer / this._blinkDur;
      let closeAmt = 0;
      if (bp < 0.38) closeAmt = easeInOutSine(bp / 0.38);
      else if (bp < 0.50) closeAmt = 1.0;
      else closeAmt = 1 - easeInOutSine((bp - 0.50) / 0.50);
      lidL = lerp(lidL, 1.02, closeAmt);
      lidR = lerp(lidR, 1.02, closeAmt);
      lowerLid = lerp(lowerLid, 0.16, closeAmt);
    }

    if (eyeMode !== this._eyeTargetMode) {
      this._eyeTargetMode = eyeMode;
      if (this._eyeMode !== this._eyeTargetMode) {
        this._eyeTransDir = 1;
      } else {
        this._eyeTransDir = -1;
      }
    }
    if (this._eyeTransDir > 0) {
      this._eyeTransPhase = Math.min(1, this._eyeTransPhase + dt / 0.095);
      if (this._eyeTransPhase >= 1) {
        this._eyeMode = this._eyeTargetMode;
        this._eyeTransDir = -1;
      }
    } else if (this._eyeTransDir < 0) {
      this._eyeTransPhase = Math.max(0, this._eyeTransPhase - dt / 0.115);
      if (this._eyeTransPhase <= 0) {
        this._eyeTransPhase = 0;
        this._eyeTransDir = 0;
      }
    }

    const pFactor = this._state === 'sleep' || this._state === 'pet' || this._state === 'confused' ? 0 : 1;

    const sp = this.sp;
    sp.rootX.set(rootX);
    sp.leanX.set(leanX + lookX * 2.0 * pFactor * m);
    sp.bodyH.set(bodyH);
    sp.bodyWTop.set(bodyWTop);
    sp.bodyWBot.set(bodyWBot);
    sp.breath.set(breath);
    sp.backArch.set(backArch);
    sp.pawLiftL.set(pawLiftL);
    sp.pawLiftR.set(pawLiftR);
    sp.swatAmt.set(swatAmt);
    sp.sleepMorph.set(sleepMorph);

    sp.earL.set(earL);
    sp.earR.set(earR);

    sp.lookX.set(lookX);
    sp.lookY.set(lookY);
    sp.lidL.set(lidL);
    sp.lidR.set(lidR);
    sp.lowerLid.set(lowerLid);
    sp.eyeLScale.set(eyeLScale);
    sp.eyeRScale.set(eyeRScale);
    sp.pupilScale.set(pupilScale);
    sp.faceTilt.set(faceTilt + lookX * 1.4 * pFactor * m);
    sp.headNodY.set(headNodY);

    sp.t1x.set(t1x);
    sp.t1y.set(t1y);
    sp.t2x.set(t2x);
    sp.t2y.set(t2y);
    sp.t3x.set(t3x);
    sp.t3y.set(t3y);

    sp.sparkOp.set(sparkOp);
    sp.sparkProg.set(sparkProg);
    sp.mouthOpen.set(mouthOpen);
    sp.mouthW.set(mouthW);
    sp.mouthCY.set(mouthCY);
    sp.mouthMidY.set(mouthMidY);
    sp.mouthEndY.set(mouthEndY);

    for (const k in sp) sp[k].step(dt);
  }

  

  _buildStanding12(leanX, bodyH, wTop, wBot, breath, backArch, earL, earR, pawLiftL, pawLiftR, swatAmt) {
    const topY = -bodyH - breath * 0.35;
    const tiltRad = (leanX * 0.34 * Math.PI) / 180;
    const ct = Math.cos(tiltRad);
    const st = Math.sin(tiltRad);
    const crownPt = (x, y) => ({ x: leanX + x * ct - y * st, y: topY + x * st + y * ct });

    
    const eL = clamp(earL, -0.58, 0.42);
    const eR = clamp(earR, -0.58, 0.42);
    const earH = 31;
    const lTipDrop = -eL * 6 + Math.abs(eL) * 4.5;
    const rTipDrop = -eR * 6 + Math.abs(eR) * 4.5;

    const lEarBaseOuter = crownPt(-wTop * 0.94, 16);
    const lEarTip = crownPt(-wTop * 0.72 - eL * 13, -earH + lTipDrop);
    const lEarBaseInner = crownPt(-wTop * 0.20, 2);

    const rEarBaseInner = crownPt(wTop * 0.20, 2);
    const rEarTip = crownPt(wTop * 0.72 + eR * 13, -earH + rTipDrop);
    const rEarBaseOuter = crownPt(wTop * 0.94, 16);

    
    const liftL = clamp(pawLiftL, 0, 10);
    const liftR = clamp(pawLiftR, 0, 10);
    const sw = clamp(swatAmt, 0, 1.2);

    
    const footLX = -27 + liftL * 0.65;
    const footLY = -liftL * 0.85;
    const footRX = 27 - liftR * 0.65 + sw * 13;
    const footRY = -liftR * 0.85 - sw * 12;

    const bellyBaseY = -12;
    const bellyLY = Math.min(bellyBaseY, footLY - 5.5);
    const bellyRY = Math.min(bellyBaseY, footRY - 5.5);
    const bellyMidY = Math.min(bellyBaseY - 1.5, Math.min(bellyLY, bellyRY) - 1.0);

    const pBotLOuter = { x: -wBot - breath * 0.35 + liftL * 0.45, y: -22 - liftL * 0.45 };
    const pFootLTip = { x: footLX, y: footLY };
    const pFootLInner = { x: footLX + 12.5, y: bellyLY };

    const pFootRInner = { x: footRX - 12.5, y: bellyRY };
    const pFootRTip = { x: footRX, y: footRY };
    const pBotROuter = { x: wBot + breath * 0.35 - liftR * 0.45 + sw * 6, y: -22 - liftR * 0.45 - sw * 6 };

    const segs = [
      
      [
        pBotLOuter,
        { x: -wBot * 1.07 - breath * 0.45 - backArch * 1.15, y: -bodyH * 0.48 - backArch * 0.65 },
        { x: leanX - wTop * 1.06 - backArch * 0.45, y: topY + bodyH * 0.34 },
        lEarBaseOuter,
      ],
      
      [
        lEarBaseOuter,
        crownPt(-wTop * 0.94 - eL * 4, -earH * 0.42 + lTipDrop * 0.35),
        crownPt(-wTop * 0.80 - eL * 10, -earH * 0.86 + lTipDrop * 0.82),
        lEarTip,
      ],
      
      [
        lEarTip,
        crownPt(-wTop * 0.50 - eL * 5, -earH * 0.74 + lTipDrop * 0.75),
        crownPt(-wTop * 0.30, -earH * 0.08),
        lEarBaseInner,
      ],
      
      [
        lEarBaseInner,
        crownPt(-wTop * 0.08, 4.0),
        crownPt(wTop * 0.08, 4.0),
        rEarBaseInner,
      ],
      
      [
        rEarBaseInner,
        crownPt(wTop * 0.30, -earH * 0.08),
        crownPt(wTop * 0.50 + eR * 5, -earH * 0.74 + rTipDrop * 0.75),
        rEarTip,
      ],
      
      [
        rEarTip,
        crownPt(wTop * 0.80 + eR * 10, -earH * 0.86 + rTipDrop * 0.82),
        crownPt(wTop * 0.94 + eR * 4, -earH * 0.42 + rTipDrop * 0.35),
        rEarBaseOuter,
      ],
      
      [
        rEarBaseOuter,
        { x: leanX + wTop * 1.06 + breath * 0.25, y: topY + bodyH * 0.34 },
        { x: wBot * 1.07 + breath * 0.45, y: -bodyH * 0.48 },
        pBotROuter,
      ],
      
      [
        pBotROuter,
        { x: lerp(pBotROuter.x, footRX + 10, 0.45), y: lerp(pBotROuter.y, footRY, 0.75) },
        { x: footRX + 8.5, y: footRY + 0.5 },
        pFootRTip,
      ],
      
      [
        pFootRTip,
        { x: footRX - 7.0, y: footRY + 0.5 },
        { x: pFootRInner.x + 2.5, y: lerp(footRY, bellyRY, 0.72) },
        pFootRInner,
      ],
      
      [
        pFootRInner,
        { x: 9, y: bellyMidY },
        { x: -9, y: bellyMidY },
        pFootLInner,
      ],
      
      [
        pFootLInner,
        { x: pFootLInner.x - 2.5, y: lerp(footLY, bellyLY, 0.72) },
        { x: footLX + 7.0, y: footLY + 0.5 },
        pFootLTip,
      ],
      
      [
        pFootLTip,
        { x: footLX - 8.5, y: footLY + 0.5 },
        { x: lerp(pBotLOuter.x, footLX - 10, 0.45), y: lerp(pBotLOuter.y, footLY, 0.75) },
        pBotLOuter,
      ],
    ];

    return { segs, lEarTip, rEarTip, faceAnchor: crownPt(0, 44) };
  }

  _buildCurled12(breath, earL, earR) {
    const domeY = -72 - breath;
    const hx = 26;
    const hTopY = -57 - breath * 0.25;

    const lEarBaseOuter = { x: -10, y: domeY + 4 };
    const lEarTip = { x: hx - 16 - earL * 6, y: hTopY - 25 - earL * 4 };
    const lEarBaseInner = { x: hx - 7, y: hTopY };

    const rEarBaseInner = { x: hx + 8, y: hTopY + 3 };
    const rEarTip = { x: hx + 27 + earR * 6, y: hTopY - 23 - earR * 4 };
    const rEarBaseOuter = { x: hx + 33, y: hTopY + 12 };

    const segs = [
      [
        { x: -72, y: -26 },
        { x: -64, y: domeY + 10 },
        { x: -36, y: domeY - 2 },
        lEarBaseOuter,
      ],
      [
        lEarBaseOuter,
        { x: hx - 30, y: hTopY - 3 },
        { x: lEarTip.x - 6, y: lEarTip.y + 4 },
        lEarTip,
      ],
      [
        lEarTip,
        { x: lEarTip.x + 5, y: lEarTip.y + 3 },
        { x: hx - 11, y: hTopY - 8 },
        lEarBaseInner,
      ],
      [
        lEarBaseInner,
        { x: hx - 2, y: hTopY + 1 },
        { x: hx + 3, y: hTopY + 3 },
        rEarBaseInner,
      ],
      [
        rEarBaseInner,
        { x: hx + 13, y: hTopY - 3 },
        { x: rEarTip.x - 7, y: rEarTip.y + 2 },
        rEarTip,
      ],
      [
        rEarTip,
        { x: rEarTip.x + 4, y: rEarTip.y + 4 },
        { x: hx + 35, y: hTopY - 5 },
        rEarBaseOuter,
      ],
      [
        rEarBaseOuter,
        { x: 67, y: -44 },
        { x: 70, y: -24 },
        { x: 65, y: -12 },
      ],
      [
        { x: 65, y: -12 },
        { x: 62, y: -3 },
        { x: 56, y: 0 },
        { x: 46, y: 0 },
      ],
      [
        { x: 46, y: 0 },
        { x: 32, y: 0 },
        { x: 18, y: 0 },
        { x: 6, y: 0 },
      ],
      [
        { x: 6, y: 0 },
        { x: -8, y: 0 },
        { x: -22, y: 0 },
        { x: -34, y: 0 },
      ],
      [
        { x: -34, y: 0 },
        { x: -46, y: 0 },
        { x: -58, y: 0 },
        { x: -65, y: -4 },
      ],
      [
        { x: -65, y: -4 },
        { x: -73, y: -10 },
        { x: -75, y: -18 },
        { x: -72, y: -26 },
      ],
    ];

    return { segs, lEarTip, rEarTip, faceAnchor: { x: hx + 4, y: -28 - breath * 0.2 } };
  }

  

  _computeTailControlPoints(morphT) {
    const sp = this.sp;
    const t = this._globalTime;
    const m = this._reducedMotion ? 0.2 : 1.0;

    
    const a0 = { x: -35, y: -21 };
    const a1 = { x: sp.t1x.value, y: sp.t1y.value - 3 };
    const a2 = { x: sp.t2x.value, y: sp.t2y.value };
    const a3 = { x: sp.t3x.value, y: sp.t3y.value };

    if (morphT <= 0.002) return [a0, a1, a2, a3];

    
    const f0 = { x: -50, y: -20 };
    const f1 = { x: -86, y: -11 };
    const f2 = { x: -98, y: -2 };
    const f3 = { x: -76, y: 5 };

    
    
    const dreamTwitch = Math.sin(t * 0.72) > 0.94 ? Math.sin(t * 10) * 1.5 * m : 0;
    const s0 = { x: -62, y: -20 };
    const s1 = { x: -84, y: 1 };
    const s2 = { x: -34, y: 10 };
    const s3 = { x: 28, y: 3 + dreamTwitch };

    const lerpPt = (P, Q, u) => ({ x: lerp(P.x, Q.x, u), y: lerp(P.y, Q.y, u) });
    if (morphT <= 0.5) {
      const u = easeInOutSine(morphT / 0.5);
      return [lerpPt(a0, f0, u), lerpPt(a1, f1, u), lerpPt(a2, f2, u), lerpPt(a3, f3, u)];
    }
    const u = easeInOutSine((morphT - 0.5) / 0.5);
    return [lerpPt(f0, s0, u), lerpPt(f1, s1, u), lerpPt(f2, s2, u), lerpPt(f3, s3, u)];
  }

  _buildArticulatedTailGeometry(morphT, boilSeed, boilAmp) {
    const [p0, p1, p2, p3] = this._computeTailControlPoints(morphT);
    const steps = 24;
    const spine = [];
    const leftPts = [];   
    const rightPts = [];  
    const flecks = [];
    let lnx = 0, lny = -1;

    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const e = evalCubic(p0, p1, p2, p3, u);
      spine.push({ x: e.x, y: e.y });
      const len = Math.hypot(e.tx, e.ty);
      let nx = lnx, ny = lny;
      if (len > 1e-4) {
        nx = -e.ty / len;
        ny = e.tx / len;
        lnx = nx;
        lny = ny;
      }

      
      const rootFillet = 1 + 0.34 * Math.pow(Math.max(0, 1 - u / 0.24), 2);
      const awakeR = lerp(7.2, 13.6, Math.pow(u, 0.72)) * rootFillet * (1 - 0.12 * Math.pow(Math.max(0, u - 0.80) / 0.20, 2));
      const sleepR = lerp(11.4, 7.6, u);
      const baseR = lerp(awakeR, sleepR, morphT);

      const jL = organicWobble(i * 0.45, boilSeed + 3, boilAmp * 0.70);
      const jR = organicWobble(i * 0.45 + 3.7, boilSeed + 7, boilAmp * 0.70);

      leftPts.push({ x: e.x + nx * (baseR + jL), y: e.y + ny * (baseR + jL) });
      rightPts.push({ x: e.x - nx * (baseR + jR), y: e.y - ny * (baseR + jR) });

      if (i >= 6 && i <= steps - 3 && i % 2 === 0 && hash(i * 37.1) > 0.34) {
        flecks.push({
          x: e.x + nx * ((hash(i * 19.3) - 0.5) * baseR * 0.72),
          y: e.y + ny * ((hash(i * 19.3) - 0.5) * baseR * 0.72),
          ang: Math.atan2(e.ty, e.tx),
          len: 4.5 + hash(i * 11.7) * 5.8,
          w: 0.95 + hash(i * 7.3) * 0.65,
        });
      }
    }

    const end = evalCubic(p0, p1, p2, p3, 1);
    const elen = Math.hypot(end.tx, end.ty) || 1;
    const ux = end.tx / elen;
    const uy = end.ty / elen;
    const tipR = lerp(11.6, 7.6, morphT);
    const tipMid = { x: end.x + ux * tipR * 1.0, y: end.y + uy * tipR * 1.0 };

    const poly = [...leftPts, tipMid, ...rightPts.slice().reverse()];
    
    
    const innerFoldPts = [tipMid, ...rightPts.slice(3).reverse()];

    return { poly, innerFoldPts, spine, flecks };
  }

  _drawGraphicEye(ctx, x, y, scale, lidDrop, lowerPush, lookX, lookY, pupilScale, eyeMode, inkColor, transPhase = 0) {
    ctx.save();
    ctx.translate(x, y);
    const morph = smoothstep(0, 1, clamp(transPhase, 0, 1));

    if (eyeMode === 'happy') {
      const openAmt = 1 - morph;
      ctx.strokeStyle = '#FAF8F2';
      ctx.lineWidth = lerp(2.2, 3.2, openAmt);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10.8 * lerp(0.86, 1.0, openAmt), 2.2 * openAmt);
      ctx.quadraticCurveTo(0, -8.2 * openAmt, 10.8 * lerp(0.86, 1.0, openAmt), 2.2 * openAmt);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (eyeMode === 'sleep') {
      const openAmt = 1 - morph;
      ctx.strokeStyle = '#EAE6DC';
      ctx.lineWidth = lerp(2.1, 2.6, openAmt);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9.6 * lerp(0.90, 1.0, openAmt), -1.0 * openAmt);
      ctx.quadraticCurveTo(0, 5.2 * openAmt, 9.6 * lerp(0.90, 1.0, openAmt), -1.0 * openAmt);
      ctx.stroke();
      ctx.restore();
      return;
    }

    lidDrop = Math.max(lidDrop, morph * 0.98);
    lowerPush = Math.max(lowerPush, morph * 0.42);

    const r = 13.0 * scale;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.08, r * 0.94, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FAF8F2';
    ctx.fill();
    ctx.clip();

    const px = clamp(lookX * (r * 0.40), -r * 0.42, r * 0.42);
    const py = clamp(lookY * (r * 0.28) + lidDrop * 1.6, -r * 0.30, r * 0.34);
    const pRx = r * 0.43 * pupilScale;
    const pRy = r * 0.52 * pupilScale;

    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.ellipse(px, py, pRx, pRy, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FAF8F2';
    ctx.beginPath();
    ctx.arc(px - pRx * 0.34, py - pRy * 0.36, Math.max(1.35, r * 0.11), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (lidDrop > 0.01) {
      const ld = clamp(lidDrop, 0, 1.05);
      const lidY = lerp(-r * 1.08, r * 0.92, ld);
      const bow = lerp(1.0, 4.4, ld);
      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.moveTo(-r * 1.4, -r * 1.5);
      ctx.lineTo(r * 1.4, -r * 1.5);
      ctx.lineTo(r * 1.4, lidY);
      ctx.quadraticCurveTo(0, lidY + bow, -r * 1.4, lidY);
      ctx.closePath();
      ctx.fill();
    }

    if (lowerPush > 0.01) {
      const lp = clamp(lowerPush, 0, 1);
      const botY = lerp(r * 1.08, r * 0.24, lp);
      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.moveTo(-r * 1.4, r * 1.5);
      ctx.lineTo(r * 1.4, r * 1.5);
      ctx.lineTo(r * 1.4, botY);
      ctx.quadraticCurveTo(0, botY - 2.2 * lp, -r * 1.4, botY);
      ctx.closePath();
      ctx.fill();
    }

    if (morph > 0.65) {
      const creaseAlpha = ((morph - 0.65) / 0.35) * 0.88;
      ctx.strokeStyle = `rgba(244, 240, 232, ${creaseAlpha.toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9.2 * scale, 0.2);
      ctx.lineTo(9.2 * scale, 0.2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawFelineMicroMouth(ctx, openAmt, halfW, cy, midY, endY, boilSeed) {
    const o = clamp(openAmt, 0, 1);
    if (o <= 0.03) return;

    
    const geo = easeOutCubic(o);
    const vis = smoothstep(0.03, 0.28, o); 
    const w = halfW * lerp(0.16, 1.0, geo);
    const originY = 14.6; 
    const cY = lerp(originY, cy, geo);
    const mY = lerp(originY + 0.4, midY, geo);
    const eY = lerp(originY + 0.3, endY, geo);

    const jx = organicWobble(1.2, boilSeed, 0.22 * geo);
    const jy = organicWobble(2.9, boilSeed, 0.18 * geo);

    ctx.save();
    ctx.globalAlpha = vis * 0.94;
    ctx.strokeStyle = '#EFECE4';
    ctx.lineWidth = lerp(0.9, 1.55, geo);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(-w + jx, eY + jy);
    ctx.quadraticCurveTo(-w * 0.48, mY + jy, jx * 0.3, cY + jy);
    ctx.quadraticCurveTo(w * 0.48, mY + jy, w + jx, eY + jy);
    ctx.stroke();
    ctx.restore();
  }

  _drawPixelMode(ctx, pixelPost, width, height, facing) {
    const sp = this.sp;
    const W = width;
    const H = height;
    const isDark = this._isDark;
    const ox = W * 0.50 + sp.rootX.value;
    const oy = H * 0.85;
    const sleepAmt = clamp(sp.sleepMorph.value, 0, 1);
    const morphT = smoothstep(0.0, 1.0, sleepAmt);

    const standGeom = this._buildStanding12(
      sp.leanX.value, sp.bodyH.value, sp.bodyWTop.value, sp.bodyWBot.value,
      sp.breath.value, sp.backArch.value, sp.earL.value, sp.earR.value,
      sp.pawLiftL.value, sp.pawLiftR.value, sp.swatAmt.value
    );
    const curlGeom = this._buildCurled12(sp.breath.value, sp.earL.value, sp.earR.value);
    const morphedSegs = sleepAmt < 0.002 ? standGeom.segs : sleepAmt > 0.998 ? curlGeom.segs : lerpSegments(standGeom.segs, curlGeom.segs, morphT);
    const bodyPts = sampleClosedBeziers(morphedSegs, 9, 0, 0);
    const tailData = this._buildArticulatedTailGeometry(morphT, 0, 0);

    const faceAnchor = {
      x: lerp(standGeom.faceAnchor.x, curlGeom.faceAnchor.x, morphT),
      y: lerp(standGeom.faceAnchor.y, curlGeom.faceAnchor.y, morphT) + sp.headNodY.value * (1 - morphT),
    };
    const lEarTip = {
      x: lerp(standGeom.lEarTip.x, curlGeom.lEarTip.x, morphT),
      y: lerp(standGeom.lEarTip.y, curlGeom.lEarTip.y, morphT),
    };
    const rEarTip = {
      x: lerp(standGeom.rEarTip.x, curlGeom.rEarTip.x, morphT),
      y: lerp(standGeom.rEarTip.y, curlGeom.rEarTip.y, morphT),
    };

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const shRX = lerp(54, 76, morphT);
    const shCX = ox + lerp(-6, -2, morphT) * facing;
    ctx.fillStyle = isDark ? 'rgba(0, 0, 0, 0.36)' : 'rgba(18, 22, 34, 0.13)';
    ctx.fillRect(Math.round(shCX - shRX * 0.86), Math.round(oy - 1), Math.round(shRX * 1.72), 6);
    ctx.fillRect(Math.round(shCX - shRX * 0.62), Math.round(oy - 3), Math.round(shRX * 1.24), 10);
    ctx.restore();

    const drawPixelLine = (pctx, x0, y0, x1, y1, color) => {
      let ix0 = Math.round(x0), iy0 = Math.round(y0), ix1 = Math.round(x1), iy1 = Math.round(y1);
      const dx = Math.abs(ix1 - ix0), dy = Math.abs(iy1 - iy0);
      const stepX = ix0 < ix1 ? 1 : -1, stepY = iy0 < iy1 ? 1 : -1;
      let err = dx - dy;
      pctx.fillStyle = color;
      for (let guard = 0; guard < 48; guard++) {
        pctx.fillRect(ix0, iy0, 1, 1);
        if (ix0 === ix1 && iy0 === iy1) break;
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; ix0 += stepX; }
        if (e2 < dx) { err += dx; iy0 += stepY; }
      }
    };

    const drawSilhouette = (sctx) => {
      sctx.save();
      if (facing < 0) {
        sctx.translate(W, 0);
        sctx.scale(-1, 1);
      }
      sctx.translate(ox, oy);
      sctx.fillStyle = '#0D0E12';
      traceSmoothPolygon(sctx, tailData.poly);
      sctx.fill();
      traceSmoothPolygon(sctx, bodyPts);
      sctx.fill();
      sctx.restore();
    };

    const drawDetails = (pctx, pScale, gw) => {
      const toPX = (lx) => facing < 0 ? (gw - (ox + lx) * pScale) : ((ox + lx) * pScale);
      const toPY = (ly) => (oy + ly) * pScale;
      const dir = facing < 0 ? -1 : 1;

      if (morphT > 0.56 && tailData.innerFoldPts && tailData.innerFoldPts.length >= 3) {
        const foldCol = isDark ? 'rgba(220, 216, 206, 0.72)' : 'rgba(232, 228, 218, 0.80)';
        for (let i = 0; i < tailData.innerFoldPts.length - 1; i++) {
          const a = tailData.innerFoldPts[i], b = tailData.innerFoldPts[i + 1];
          drawPixelLine(pctx, toPX(a.x), toPY(a.y), toPX(b.x), toPY(b.y), foldCol);
        }
      }

      const lx = sp.lookX.value;
      const ly = sp.lookY.value;
      const faceX = faceAnchor.x + lx * lerp(4.8, 0.8, morphT);
      const faceY = faceAnchor.y + ly * lerp(2.8, 0.6, morphT);
      const eyeSep = lerp(18.0, 16.4, morphT);
      const transShut = Math.sin(clamp(this._eyeTransPhase, 0, 1) * Math.PI);

      const eyeBright = '#FBF6E6';
      const eyeShade = '#DFD5B9';
      const pupilCol = '#0C0D14';
      const noseCol = '#F5EFE0';
      const whCol = isDark ? '#D9D5CA' : '#1E212E';

      const drawPixEye = (side, eyeScale, lidVal) => {
        const cx = Math.round(toPX(faceX + side * eyeSep));
        const cy = Math.round(toPY(faceY));
        const rx = Math.max(5, Math.round(13.0 * eyeScale * pScale));
        const ry = Math.max(5, Math.round(11.4 * eyeScale * pScale));

        if (transShut > 0.72) {
          drawPixelLine(pctx, cx - rx + 1, cy + 1, cx + rx - 1, cy + 1, eyeBright);
          return;
        }
        if (this._eyeMode === 'happy') {
          const lift = Math.max(2, Math.round(ry * 0.52));
          drawPixelLine(pctx, cx - rx + 1, cy + 1, cx, cy - lift, eyeBright);
          drawPixelLine(pctx, cx, cy - lift, cx + rx - 1, cy + 1, eyeBright);
          drawPixelLine(pctx, cx - rx + 2, cy + 2, cx, cy - lift + 1, eyeShade);
          drawPixelLine(pctx, cx, cy - lift + 1, cx + rx - 2, cy + 2, eyeShade);
          return;
        }
        if (this._eyeMode === 'sleep') {
          const dip = Math.max(2, Math.round(ry * 0.45));
          drawPixelLine(pctx, cx - rx + 1, cy - 1, cx, cy + dip, eyeBright);
          drawPixelLine(pctx, cx, cy + dip, cx + rx - 1, cy - 1, eyeBright);
          return;
        }

        const effLid = clamp(lidVal + transShut * 0.85, 0, 1);
        if (effLid > 0.84) {
          drawPixelLine(pctx, cx - rx + 1, cy + 1, cx + rx - 1, cy + 1, eyeBright);
          return;
        }

        const lidCut = Math.round(ry * (-1.0 + effLid * 1.92));
        const lowCut = Math.round(ry * (1.0 - clamp(sp.lowerLid.value, 0, 0.6) * 1.1));
        for (let dy = -ry; dy <= ry; dy++) {
          if (dy < lidCut || dy > lowCut) continue;
          const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.5))));
          for (let dx = -span; dx <= span; dx++) {
            pctx.fillStyle = dy === lidCut ? eyeShade : eyeBright;
            pctx.fillRect(cx + dx, cy + dy, 1, 1);
          }
        }

        const pr = Math.max(2, Math.round(5.4 * sp.pupilScale.value * pScale));
        const px = cx + Math.round(lx * 2.4 * dir);
        const py = Math.max(cy + lidCut + 1, cy + Math.round(ly * 1.5));
        for (let dy = -pr; dy <= pr; dy++) {
          if (py + dy < cy + lidCut || py + dy > cy + lowCut) continue;
          for (let dx = -pr; dx <= pr; dx++) {
            if (dx * dx + dy * dy <= pr * pr) {
              pctx.fillStyle = pupilCol;
              pctx.fillRect(px + dx, py + dy, 1, 1);
            }
          }
        }
        if (py - 1 >= cy + lidCut) {
          pctx.fillStyle = '#FFFFFF';
          pctx.fillRect(px - 1, py - 1, 1, 1);
        }
      };

      drawPixEye(-1, sp.eyeLScale.value, sp.lidL.value);
      drawPixEye(1, sp.eyeRScale.value, sp.lidR.value);

      const nx = Math.round(toPX(faceX));
      const ny = Math.round(toPY(faceY + 9.4));
      pctx.fillStyle = noseCol;
      pctx.fillRect(nx - 1, ny, 2, 1);

      const wOff = lerp(35, 30, morphT);
      for (const side of [-1, 1]) {
        const bx = faceX + side * wOff;
        const by = faceY + 8.2;
        drawPixelLine(pctx, toPX(bx), toPY(by - 2.2), toPX(bx + side * 24.0), toPY(by - 5.4), whCol);
        drawPixelLine(pctx, toPX(bx), toPY(by + 3.2), toPX(bx + side * 22.0), toPY(by + 5.6), whCol);
      }

      const sparkOp = clamp(sp.sparkOp.value, 0, 1);
      if (sparkOp > 0.06) {
        const prog = sp.sparkProg.value;
        const sc = isDark ? '#FAF8F2' : '#14151A';
        for (const a of [-0.52, 0, 0.52]) {
          const r0 = lerp(8, 17, prog);
          const r1 = lerp(16, 29, prog);
          drawPixelLine(
            pctx,
            toPX(sp.leanX.value * 0.5 + Math.sin(a) * r0),
            toPY(-sp.bodyH.value - 46 - Math.cos(a) * r0),
            toPX(sp.leanX.value * 0.5 + Math.sin(a) * r1),
            toPY(-sp.bodyH.value - 46 - Math.cos(a) * r1),
            sc
          );
        }
      }
    };

    pixelPost.renderLayered(ctx, W, H, drawSilhouette, drawDetails, { gridW: 160, isDark });

    const toWorld = (pt) => ({ x: ox + pt.x, y: oy + pt.y });
    this._bones = {
      face: toWorld(faceAnchor),
      earL: toWorld({ x: lEarTip.x, y: lEarTip.y + 12 }),
      earR: toWorld({ x: rEarTip.x, y: rEarTip.y + 12 }),
      back: toWorld({ x: lerp(-12, -26, morphT), y: lerp(-48, -36, morphT) }),
      pawL: toWorld({ x: -27, y: -6 }),
      pawR: toWorld({ x: 27, y: -6 }),
      tailPts: tailData.spine.filter((_, i) => i % 2 === 0).map(toWorld),
    };
  }

  _render() {
    const ctx = this.ctx;
    const stCtx = this._strokeCtx;
    const mkCtx = this._maskCtx;
    const sp = this.sp;
    const W = this._logicalW;
    const H = this._logicalH;
    const s = this._scale || 2;

    const isDark = this._isDark;
    const inkColor = this._dna.coatColor || '#0D0E12';

    
    const boilSeed = this._reducedMotion ? 0 : Math.floor(this._globalTime * 8);
    const boilAmp = this._reducedMotion ? 0.30 : (this._dna.boilAmp ?? 1.05);

    const ox = W * 0.50 + sp.rootX.value;
    const oy = H * 0.85;
    const sleepAmt = clamp(sp.sleepMorph.value, 0, 1);
    const morphT = smoothstep(0.0, 1.0, sleepAmt);

    
    const standGeom = this._buildStanding12(
      sp.leanX.value, sp.bodyH.value, sp.bodyWTop.value, sp.bodyWBot.value,
      sp.breath.value, sp.backArch.value, sp.earL.value, sp.earR.value,
      sp.pawLiftL.value, sp.pawLiftR.value, sp.swatAmt.value
    );
    const curlGeom = this._buildCurled12(sp.breath.value, sp.earL.value, sp.earR.value);

    const morphedSegs = sleepAmt < 0.002 ? standGeom.segs : sleepAmt > 0.998 ? curlGeom.segs : lerpSegments(standGeom.segs, curlGeom.segs, morphT);
    const bodyPts = sampleClosedBeziers(morphedSegs, 9, boilAmp, boilSeed);

    const faceAnchor = {
      x: lerp(standGeom.faceAnchor.x, curlGeom.faceAnchor.x, morphT),
      y: lerp(standGeom.faceAnchor.y, curlGeom.faceAnchor.y, morphT) + sp.headNodY.value * (1 - morphT),
    };
    const lEarTip = {
      x: lerp(standGeom.lEarTip.x, curlGeom.lEarTip.x, morphT),
      y: lerp(standGeom.lEarTip.y, curlGeom.lEarTip.y, morphT),
    };
    const rEarTip = {
      x: lerp(standGeom.rEarTip.x, curlGeom.rEarTip.x, morphT),
      y: lerp(standGeom.rEarTip.y, curlGeom.rEarTip.y, morphT),
    };

    const tailData = this._buildArticulatedTailGeometry(morphT, boilSeed, boilAmp);

    
    const drawBoilingStroke = (target, pts, mainCol, mainW, ghostCol, ghostW, amp) => {
      target.save();
      target.lineCap = 'round';
      target.lineJoin = 'round';

      
      target.strokeStyle = mainCol;
      target.lineWidth = mainW;
      const p1 = pts.map((p, i) => ({
        x: p.x + organicWobble(i * 0.36, boilSeed * 1.7 + 11, amp),
        y: p.y + organicWobble(i * 0.36 + 2.3, boilSeed * 1.7 + 17, amp),
      }));
      traceSmoothPolygon(target, p1);
      target.stroke();

      
      target.strokeStyle = ghostCol;
      target.lineWidth = ghostW;
      const p2 = pts.map((p, i) => ({
        x: p.x + organicWobble(i * 0.44 + 1.5, boilSeed * 2.1 + 29, amp * 1.95),
        y: p.y + organicWobble(i * 0.44 + 4.2, boilSeed * 2.1 + 37, amp * 1.95),
      }));
      traceSmoothPolygon(target, p2);
      target.stroke();

      target.restore();
    };

    
    
    mkCtx.setTransform(s, 0, 0, s, 0, 0);
    mkCtx.clearRect(0, 0, W, H);
    mkCtx.save();
    mkCtx.translate(ox, oy);
    mkCtx.fillStyle = '#000';
    traceSmoothPolygon(mkCtx, tailData.poly);
    mkCtx.fill();
    traceSmoothPolygon(mkCtx, bodyPts);
    mkCtx.fill();
    mkCtx.restore();

    
    
    
    const solidTone = isDark ? (this._dna.outlineLight || '#F4F0E8') : '#14151A';
    const ghostTone = isDark ? 'rgba(244, 240, 232, 0.42)' : 'rgba(20, 21, 26, 0.48)';
    stCtx.setTransform(s, 0, 0, s, 0, 0);
    stCtx.clearRect(0, 0, W, H);
    stCtx.save();
    stCtx.translate(ox, oy);
    drawBoilingStroke(stCtx, tailData.poly, solidTone, isDark ? 4.3 : 2.8, ghostTone, isDark ? 1.7 : 1.3, 0.92);
    drawBoilingStroke(stCtx, bodyPts, solidTone, isDark ? 4.5 : 2.8, ghostTone, isDark ? 1.7 : 1.3, 0.98);
    stCtx.restore();

    
    stCtx.setTransform(1, 0, 0, 1, 0, 0);
    stCtx.globalCompositeOperation = 'destination-out';
    stCtx.drawImage(this._maskCanvas, 0, 0);
    stCtx.globalCompositeOperation = 'source-over';

    
    ctx.save();

    
    ctx.save();
    ctx.translate(ox + lerp(-6, -2, morphT), oy + 2);
    const shRX = lerp(58, 82, morphT);
    const shRY = lerp(7.2, 9.2, morphT);
    ctx.fillStyle = isDark ? 'rgba(0, 0, 0, 0.44)' : 'rgba(18, 20, 26, 0.12)';
    ctx.beginPath();
    ctx.ellipse(0, 0, shRX, shRY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    
    ctx.save();
    ctx.translate(ox, oy);
    ctx.fillStyle = inkColor;
    traceSmoothPolygon(ctx, tailData.poly);
    ctx.fill();
    traceSmoothPolygon(ctx, bodyPts);
    ctx.fill();
    ctx.restore();

    
    ctx.save();
    ctx.globalAlpha = isDark ? 0.88 : 0.28;
    ctx.drawImage(this._strokeCanvas, 0, 0, W, H);
    ctx.restore();

    ctx.save();
    ctx.translate(ox, oy);

    
    if (tailData.flecks.length) {
      ctx.save();
      traceSmoothPolygon(ctx, tailData.poly);
      ctx.clip();
      ctx.fillStyle = isDark ? 'rgba(244, 240, 232, 0.16)' : 'rgba(255, 255, 255, 0.22)';
      for (const f of tailData.flecks) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.ang);
        ctx.fillRect(-f.len * 0.5, -f.w * 0.5, f.len, f.w);
        ctx.restore();
      }
      ctx.restore();
    }

    
    if (morphT > 0.52) {
      const foldVis = smoothstep(0.52, 0.85, morphT);
      const pts = tailData.innerFoldPts.map((p, i) => ({
        x: p.x + organicWobble(i * 0.42, boilSeed * 1.7 + 5, 0.55),
        y: p.y + organicWobble(i * 0.42 + 2.1, boilSeed * 1.7 + 9, 0.55),
      }));
      const n = pts.length;
      if (n >= 3) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        for (let i = 0; i < n - 1; i++) {
          const prog = i / (n - 1); 
          const fade = prog < 0.65 ? 1.0 : 1 - smoothstep(0.65, 1.0, prog);
          if (fade <= 0.02) continue;
          ctx.strokeStyle = isDark
            ? `rgba(244, 240, 232, ${(0.84 * foldVis * fade).toFixed(3)})`
            : `rgba(246, 244, 238, ${(0.88 * foldVis * fade).toFixed(3)})`;
          ctx.lineWidth = lerp(2.1, 0.6, smoothstep(0.55, 1.0, prog));
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    
    const lx = sp.lookX.value;
    const ly = sp.lookY.value;
    const faceX = faceAnchor.x + lx * lerp(4.8, 0.8, morphT);
    const faceY = faceAnchor.y + ly * lerp(2.8, 0.6, morphT);
    const faceRot = (sp.faceTilt.value * Math.PI) / 180;

    ctx.save();
    ctx.translate(faceX, faceY);
    ctx.rotate(faceRot);

    const eyeSep = lerp(18.0, 16.4, morphT);
    this._drawGraphicEye(ctx, -eyeSep, 0, sp.eyeLScale.value, sp.lidL.value, sp.lowerLid.value, lx, ly, sp.pupilScale.value, this._eyeMode, inkColor, this._eyeTransPhase);
    this._drawGraphicEye(ctx, eyeSep, 0, sp.eyeRScale.value, sp.lidR.value, sp.lowerLid.value, lx, ly, sp.pupilScale.value, this._eyeMode, inkColor, this._eyeTransPhase);

    
    ctx.fillStyle = '#FAF8F2';
    ctx.beginPath();
    ctx.ellipse(0, 9.4, 2.9, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();

    this._drawFelineMicroMouth(ctx, sp.mouthOpen.value * (1 - morphT), sp.mouthW.value, sp.mouthCY.value, sp.mouthMidY.value, sp.mouthEndY.value, boilSeed);

    
    const whCol = isDark ? 'rgba(244, 240, 232, 0.86)' : '#14151A';
    const whInCol = 'rgba(250, 248, 242, 0.72)';
    const wBoil = organicWobble(1.7, boilSeed, 0.018);
    const drawWhiskers = (side) => {
      ctx.save();
      ctx.translate(side * lerp(34, 29, morphT), 8.2);
      ctx.rotate(side * morphT * 0.08 + side * wBoil);
      ctx.strokeStyle = whCol;
      ctx.lineWidth = 1.65;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(side * 5, -2.8);
      ctx.quadraticCurveTo(side * 17, -5.6, side * 29, -6.6);
      ctx.moveTo(side * 5, 3.6);
      ctx.quadraticCurveTo(side * 16, 4.8, side * 26, 6.4);
      ctx.stroke();

      ctx.strokeStyle = whInCol;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -2.0);
      ctx.lineTo(side * 7.5, -3.0);
      ctx.moveTo(0, 3.0);
      ctx.lineTo(side * 7.5, 3.8);
      ctx.stroke();
      ctx.restore();
    };
    drawWhiskers(-1);
    drawWhiskers(1);

    ctx.restore(); 

    
    const sparkOp = clamp(sp.sparkOp.value, 0, 1);
    if (sparkOp > 0.02) {
      const prog = sp.sparkProg.value;
      ctx.save();
      ctx.translate(sp.leanX.value * 0.5, -sp.bodyH.value - 46);
      ctx.globalAlpha = sparkOp;
      ctx.strokeStyle = isDark ? '#FAF8F2' : '#14151A';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      const rays = [-0.52, 0.0, 0.52];
      for (const a of rays) {
        const r0 = lerp(8, 17, prog);
        const r1 = lerp(16, 30, prog);
        ctx.beginPath();
        ctx.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0);
        ctx.lineTo(Math.sin(a) * r1, -Math.cos(a) * r1);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore(); 

    
    const toWorld = (pt) => ({ x: ox + pt.x, y: oy + pt.y });
    const tailPts = tailData.spine.filter((_, i) => i % 2 === 0).map(toWorld);

    this._bones = {
      face: toWorld(faceAnchor),
      earL: toWorld({ x: lEarTip.x, y: lEarTip.y + 12 }),
      earR: toWorld({ x: rEarTip.x, y: rEarTip.y + 12 }),
      back: toWorld({ x: lerp(-12, -26, morphT), y: lerp(-48, -36, morphT) }),
      pawL: toWorld({ x: -27, y: -6 }),
      pawR: toWorld({ x: 27, y: -6 }),
      tailPts,
    };
    ctx.restore();
  }

  }

  return {
    id: 'ink-cat',
    title: 'INK CAT COMPANION',
    dimension: '2d',
    archetype: 'character',
    canvas: [320, 300],
    subtitle: 'PRODUCTION 12-SEGMENT MORPH RIG · 6-SEG WAVE TAIL, 8FPS BOIL & FULL PET INTERACTION',
    params: {
      boilAmp: { label: 'Hand-Drawn Boil', type: 'range', default: 1.05, min: 0, max: 1.8, step: 0.05 },
      coatColor: { label: 'Coat Ink', type: 'color', default: '#101218' },
      outlineLight: { label: 'Dark-Mode Rim', type: 'color', default: '#F2EDE4' },
    },
    defaultSprings: {
      stateSync: [0, 120, 18],
    },
    states: {
      idle:     { label: 'Idle',     duration: 2.4, cycleDuration: 2.4, peakRatio: 0.5, auditFrameCount: 6, auditFps: 12 },
      working:  { label: 'Working',  duration: 2.0, cycleDuration: 2.0, peakRatio: 0.5, auditFrameCount: 8, auditFps: 14 },
      waiting:  { label: 'Waiting',  duration: 2.2, cycleDuration: 2.2, peakRatio: 0.5, auditFrameCount: 6, auditFps: 12 },
      success:  { label: 'Success',  oneShot: true, duration: 1.85, peakRatio: 0.45, auditFrameCount: 8, auditFps: 16 },
      confused: { label: 'Confused', oneShot: true, duration: 1.65, peakRatio: 0.42, auditFrameCount: 6, auditFps: 14 },
      pet:      { label: 'Pet',      duration: 1.8, cycleDuration: 1.8, peakRatio: 0.5, auditFrameCount: 6, auditFps: 12 },
      sleep:    { label: 'Sleep',    duration: 2.8, cycleDuration: 2.8, peakRatio: 0.5, auditFrameCount: 6, auditFps: 10 },
    },
    transitionPairs: [
      { from: 'idle', to: 'success', label: 'IDLE→SUCCESS' },
      { from: 'idle', to: 'sleep', label: 'IDLE→SLEEP' },
      { from: 'working', to: 'confused', label: 'WORK→CONFUSED' },
    ],
    setup() {
      return { core: new CatRigCore() };
    },
    interact({ actor, kind: type, x: lx, y: ly }) {
      const core = actor.rig.core;
      const mx = actor.facing < 0 ? (actor.logicalW - lx) : lx;
      if (type === 'down') core.handlePointerDown(mx, ly);
      else if (type === 'move') core.handlePointerMove(mx, ly);
      else if (type === 'up') core.handlePointerUp(mx, ly);
      else if (type === 'look') core.lookAtNorm((actor.facing < 0 ? -lx : lx), ly);
      if (core._state !== actor.state) {
        actor.state = core._state;
      }
      return core.getHoverCursor();
    },
    update({ actor, dt, signals: sig }) {
      const core = actor.rig.core;
      core._isDark = actor.isDark;
      core._reducedMotion = actor.reducedMotion;
      core._loopOneShot = actor.loopOneShot;
      core._dna = actor.dna;

      const presetMul = actor.motionPreset === 'heavy-60' ? 0.68
        : actor.motionPreset === 'snappy-ui-60' ? 1.50
        : actor.motionPreset === 'combat-60' ? 1.25 : 1.0;

      if (core._state !== actor.state) {
        core.setState(actor.state, { loop: actor.loopOneShot });
      }
      if (sig.pointerActive && !core._isHovering) {
        core._pointerNorm.x = actor.facing < 0 ? -sig.pointerX : sig.pointerX;
        core._pointerNorm.y = sig.pointerY;
        core._pointerActive = true;
        core._pointerLastMove = core._globalTime;
      }

      const cadenceFps = actor.cadence === '12fps' ? 12 : (actor.cadence === '24fps' ? 24 : 60);
      if (cadenceFps < 60) {
        core._cadenceAccum = (core._cadenceAccum || 0) + dt;
        const stepDur = 1 / cadenceFps;
        while (core._cadenceAccum >= stepDur) {
          core._update(stepDur * presetMul);
          core._cadenceAccum -= stepDur;
        }
      } else {
        core._update(dt * presetMul);
      }

      if (core._state !== actor.state) {
        actor.state = core._state;
      }
      const b = core._bones;
      actor.hitZones = {
        head: { x: b.face.x, y: b.face.y, r: 34 },
        'ear-l': { x: b.earL.x, y: b.earL.y, r: 19 },
        'ear-r': { x: b.earR.x, y: b.earR.y, r: 19 },
        'paw-l': { x: b.pawL.x, y: b.pawL.y, r: 18 },
        'paw-r': { x: b.pawR.x, y: b.pawR.y, r: 18 },
        back: { x: b.back.x, y: b.back.y, r: 42 },
        tail: { x: (b.tailPts && b.tailPts[3] ? b.tailPts[3].x : b.back.x - 42), y: (b.tailPts && b.tailPts[3] ? b.tailPts[3].y : b.back.y - 10), r: 22 },
      };
      return { targets: {} };
    },
    render({ actor, ctx, width, height, scale, style }) {
      const core = actor.rig.core;
      core._logicalW = width;
      core._logicalH = height;
      core._isDark = actor.isDark;

      if (style === 'hi-bit-pixel' && E.PixelArtPostProcessor) {
        if (!actor.rig.pixelPost) actor.rig.pixelPost = new E.PixelArtPostProcessor(160, 150);
        core._dna = { ...actor.dna, boilAmp: 0 };
        core._drawPixelMode(ctx, actor.rig.pixelPost, width, height, actor.facing);
        return;
      }

      core.ctx = ctx;
      core._scale = scale || 1;
      if (style === 'noir-ink') {
        core._dna = {
          ...actor.dna,
          coatColor: '#040406',
          outlineLight: '#FFFFFF',
          boilAmp: Math.max(0.75, (actor.dna.boilAmp ?? 1.05) * 1.25),
        };
      } else if (style === 'painterly-soft') {
        core._dna = {
          ...actor.dna,
          coatColor: '#1B1D28',
          outlineLight: '#EADFCB',
          boilAmp: Math.max(0.35, (actor.dna.boilAmp ?? 1.05) * 0.65),
        };
      } else {
        core._dna = actor.dna;
      }
      core._syncBuffers(core._scale);
      ctx.save();
      if (actor.facing < 0) {
        ctx.translate(width, 0);
        ctx.scale(-1, 1);
      }
      if (style === 'painterly-soft') {
        ctx.shadowColor = actor.isDark ? 'rgba(255, 224, 178, 0.24)' : 'rgba(42, 48, 72, 0.22)';
        ctx.shadowBlur = 11;
      }
      core._render();
      if (style === 'painterly-soft') {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        const vGrad = ctx.createRadialGradient(width * 0.38, height * 0.32, 16, width * 0.54, height * 0.68, 130);
        vGrad.addColorStop(0, 'rgba(130, 152, 206, 0.22)');
        vGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
        vGrad.addColorStop(1, 'rgba(255, 196, 132, 0.16)');
        ctx.fillStyle = vGrad;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
      ctx.restore();
    },
  };
}
