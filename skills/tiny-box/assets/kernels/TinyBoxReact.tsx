import React, { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { CharacterActor } from './rig2d.js';
import type { EntityDefinition, MotionPresetName, RenderStyleName } from './rig2d.js';

export interface TinyBoxProps {
  definition: EntityDefinition;
  state?: string;
  theme?: 'dark' | 'light' | 'auto';
  size?: number | string;
  renderStyle?: RenderStyleName;
  motionPreset?: MotionPresetName;
  dna?: Record<string, any>;
  interactive?: boolean;
  loop?: boolean;
  reducedMotion?: boolean;
  debug?: boolean;
  className?: string;
  style?: React.CSSProperties;
  onInteract?: (detail: { zone: string; gesture: string; state: string; detail: any }) => void;
  onStateChange?: (detail: { from: string; to: string }) => void;
  onEvent?: (evt: any) => void;
}

export interface TinyBoxHandle {
  actor: CharacterActor | null;
  setState: (state: string, opts?: { loop?: boolean }) => void;
  trigger: (state: string) => void;
  setDna: (patch: Record<string, any>) => void;
  setSignal: (key: string, value: number) => void;
  interact: (zone: string, gesture?: string, payload?: any) => any;
}

export const TinyBoxCanvas = forwardRef<TinyBoxHandle, TinyBoxProps>(
  function TinyBoxCanvas(
    {
      definition,
      state,
      theme = 'dark',
      size = 160,
      renderStyle,
      motionPreset,
      dna,
      interactive = true,
      loop = false,
      reducedMotion = false,
      debug = false,
      className,
      style,
      onInteract,
      onStateChange,
      onEvent,
    },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const actorRef = useRef<CharacterActor | null>(null);
    const onInteractRef = useRef(onInteract);
    const onStateChangeRef = useRef(onStateChange);
    const onEventRef = useRef(onEvent);
    onInteractRef.current = onInteract;
    onStateChangeRef.current = onStateChange;
    onEventRef.current = onEvent;

    useImperativeHandle(ref, () => ({
      get actor() { return actorRef.current; },
      setState: (s, opts) => actorRef.current?.setState(s, opts),
      trigger: (s) => actorRef.current?.trigger(s),
      setDna: (p) => actorRef.current?.setDna(p),
      setSignal: (k, v) => actorRef.current?.setSignal(k, v),
      interact: (z, g = 'tap', payload = {}) => actorRef.current?.interact(z, g, payload),
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const resolvedTheme = theme === 'auto'
        ? (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : theme;

      const actor = new CharacterActor(definition, {
        state: state || definition.defaultState || 'idle',
        theme: resolvedTheme,
        renderStyle,
        motionPreset,
        dna,
        loop,
        reducedMotion,
      });
      actorRef.current = actor;

      const unsub = actor.onEvent('*', (evt) => {
        if (evt.type === 'state-change') onStateChangeRef.current?.({ from: evt.from, to: evt.to });
        onEventRef.current?.(evt);
      });

      const scale = Math.max(typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2.5) : 2, 2);
      canvas.width = Math.round(actor.logicalW * scale);
      canvas.height = Math.round(actor.logicalH * scale);

      let rafId = 0;
      let lastMs = performance.now();
      let visible = true;

      const tick = (now: number) => {
        if (!visible || document.hidden) { rafId = 0; return; }
        const dt = Math.min((now - lastMs) / 1000, 0.05);
        lastMs = now;
        actor.update(dt);
        actor.render(ctx, { scale, debug });
        rafId = requestAnimationFrame(tick);
      };
      const start = () => { if (!rafId) { lastMs = performance.now(); rafId = requestAnimationFrame(tick); } };

      const io = typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            visible = entries.some((e) => e.isIntersecting);
            if (visible) start();
          }, { threshold: 0.01 })
        : null;
      io?.observe(canvas);

      const onVis = () => { if (!document.hidden && visible) start(); };
      document.addEventListener('visibilitychange', onVis);

      let isDown = false;
      let isStroke = false;
      let downPt = { x: 0, y: 0 };
      let lastTap = 0;

      const resolveZone = (cx: number, cy: number) => {
        const r = canvas.getBoundingClientRect();
        const lx = r.width ? ((cx - r.left) / r.width) * actor.logicalW : actor.logicalW * 0.5;
        const ly = r.height ? ((cy - r.top) / r.height) * actor.logicalH : actor.logicalH * 0.5;
        let best = 'body';
        let bestD = Infinity;
        for (const [k, z] of Object.entries(actor.hitZones || {})) {
          const d = Math.hypot(lx - z.x, ly - z.y);
          if (d <= (z.r ?? 28) && d < bestD) { bestD = d; best = k; }
        }
        return { pt: { x: lx, y: ly }, zone: best };
      };

      const onDown = (e: PointerEvent) => {
        if (!interactive) return;
        isDown = true; isStroke = false; downPt = { x: e.clientX, y: e.clientY };
      };
      const onMove = (e: PointerEvent) => {
        if (!interactive) return;
        const r = canvas.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const nx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width * 0.5)) / Math.max(r.width * 1.3, 180)));
        const ny = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.5)) / Math.max(r.height * 1.3, 180)));
        actor.patchSignals({ pointerX: nx, pointerY: ny, pointerActive: 1 });
        if (isDown && !isStroke && Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y) > 10) {
          isStroke = true;
          const { pt, zone } = resolveZone(e.clientX, e.clientY);
          const detail = actor.interact(zone, 'stroke', pt);
          onInteractRef.current?.({ zone, gesture: 'stroke', state: actor.state, detail });
        }
      };
      const onUp = (e: PointerEvent) => {
        if (!isDown) return;
        isDown = false;
        if (isStroke) { isStroke = false; actor.interact('body', 'stroke-end'); return; }
        const { pt, zone } = resolveZone(e.clientX, e.clientY);
        const now = performance.now();
        const gesture = now - lastTap < 340 ? 'double-tap' : 'tap';
        lastTap = now;
        const detail = actor.interact(zone, gesture, pt);
        onInteractRef.current?.({ zone, gesture, state: actor.state, detail });
      };

      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      start();

      return () => {
        if (rafId) cancelAnimationFrame(rafId);
        io?.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        unsub();
        actor.dispose();
        actorRef.current = null;
      };
    }, [definition]);

    useEffect(() => {
      const a = actorRef.current;
      if (!a) return;
      if (state && state !== a.state) a.setState(state, { loop });
      a.loopOneShot = loop;
      a.reducedMotion = reducedMotion;
      a.isDark = theme === 'auto'
        ? (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches)
        : theme !== 'light';
      if (renderStyle) a.setDna({ renderStyle });
      if (motionPreset) a.setDna({ motionPreset });
      if (dna) a.setDna(dna);
    }, [state, theme, renderStyle, motionPreset, dna, loop, reducedMotion]);

    const widthStyle = typeof size === 'number' ? `${size}px` : size;
    const W = definition.logicalWidth ?? 320;
    const H = definition.logicalHeight ?? 300;
    return (
      <canvas
        ref={canvasRef}
        className={className}
        aria-label={definition.displayName || definition.id}
        style={{
          width: widthStyle,
          aspectRatio: `${W} / ${H}`,
          display: 'block',
          cursor: interactive ? 'pointer' : 'default',
          touchAction: 'none',
          ...style,
        }}
      />
    );
  }
);
