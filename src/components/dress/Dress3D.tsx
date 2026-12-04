'use client';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { buildDress, buildOuter, contactShadow, type Built, type Dyn } from './build';
import type { Model, OuterModel } from '@/data/products';

import { VIEWS } from './views';
const Q = Math.PI / 2;

/** True when a scrollable ancestor (or the page) can still move vertically in the wheel direction. */
function pageCanScrollY(deltaY: number, from: HTMLElement): boolean {
  if (deltaY === 0) return false;
  let node: HTMLElement | null = from.parentElement;
  while (node && node !== document.documentElement) {
    const { overflowY } = getComputedStyle(node);
    if (/auto|scroll|overlay/.test(overflowY) && node.scrollHeight > node.clientHeight + 1) {
      const max = node.scrollHeight - node.clientHeight;
      if (deltaY < 0) return node.scrollTop > 0;
      return node.scrollTop < max - 1;
    }
    node = node.parentElement;
  }
  const root = document.scrollingElement;
  if (!root) return false;
  const max = root.scrollHeight - root.clientHeight;
  if (max <= 0) return false;
  if (deltaY < 0) return root.scrollTop > 0;
  return root.scrollTop < max - 1;
}

type Props = {
  model: Model;
  /** optional coat / blazer layered over the dress */
  outer?: OuterModel | null;
  className?: string;
  /** extra rotation driven from outside (e.g. page scroll), in radians */
  external?: { current: number };
  /** Wheel over the canvas turns the dress only when the page cannot scroll further (default true). */
  wheel?: boolean;
  showUi?: boolean;
  autoRotate?: boolean;
};

/** Real-time 3D dress: drag to spin 360°, click for the next side, scroll to turn. */
export default function Dress3D({ model, outer = null, className = '', external, wheel = true, showUi = true, autoRotate = true }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const api = useRef<{ step: (d: number) => void; goto: (i: number) => void; setModel: (m: Model, o: OuterModel | null) => void } | null>(null);
  const [view, setView] = useState(0);
  const [deg, setDeg] = useState(0);
  const [touched, setTouched] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    el.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.7;

    const key = new THREE.DirectionalLight('#fff3e6', 2.3);
    key.position.set(-2.2, 3, 3);
    const rim = new THREE.DirectionalLight('#ffe6ea', 1.8);
    rim.position.set(2.5, 2.4, -3);
    const fill = new THREE.HemisphereLight('#ffffff', '#d9c9bd', 0.45);
    scene.add(key, rim, fill);

    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
    const shadow = contactShadow();
    scene.add(shadow.mesh);

    const turntable = new THREE.Group();
    scene.add(turntable);
    let built: Built | null = null;
    let coat: Built | null = null;
    let hasCoat = false;
    const setModel = (m: Model, o: OuterModel | null) => {
      if (built) { turntable.remove(built.group); built.dispose(); }
      if (coat) { turntable.remove(coat.group); coat.dispose(); coat = null; }
      built = buildDress(m);
      turntable.add(built.group);
      hasCoat = !!o;
      if (o) { coat = buildOuter(o, m); turntable.add(coat.group); }
      const s = Math.max(0.7, built.hemR * 2.6);
      shadow.mesh.scale.set(s, s, 1);
      fit();
      render();
    };

    const fit = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const H = 1.86, W = (built ? built.hemR : 0.4) * 2 + 0.35;
      const d = Math.max(H / 2 / half, W / 2 / (half * camera.aspect));
      camera.position.set(0, 0.95, d);
      camera.lookAt(0, 0.86, 0);
      camera.updateProjectionMatrix();
    };

    // rotation state
    const st = { angle: 0, vel: 0, dragging: false, tween: false, lastInteract: autoRotate ? -1e9 : 0, interacted: false };
    const dyn: Dyn = { flare: 0, phase: 0 };
    let phaseVel = 0;
    const shown: Dyn = { flare: 0, phase: 0 };
    let lastAngle = 0;
    let lastView = -1;
    let lastDeg = -1;

    const total = () => st.angle + (external ? external.current : 0);
    const render = () => renderer.render(scene, camera);

    const touch = () => {
      st.lastInteract = performance.now();
      if (!st.interacted) { st.interacted = true; setTouched(true); }
    };

    const step = (d: number) => {
      touch();
      const tot = total();
      const target = (Math.round(tot / Q) + d) * Q - (external ? external.current : 0);
      st.tween = true;
      st.vel = 0;
      gsap.to(st, { angle: target, duration: reduce ? 0 : 0.95, ease: 'power3.inOut', onComplete: () => { st.tween = false; } });
      kick();
    };
    const goto = (i: number) => {
      touch();
      const tot = total();
      const cur = Math.round(tot / Q);
      let diff = (((i - cur) % 4) + 4) % 4;
      if (diff === 3) diff = -1;
      step(diff);
    };
    api.current = { step, goto, setModel };

    // pointer: drag spins, click steps
    let down: { x: number; a: number; t: number; moved: boolean } | null = null;
    let prev = { a: 0, t: 0 };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest('button')) return;
      down = { x: e.clientX, a: st.angle, t: performance.now(), moved: false };
      prev = { a: st.angle, t: performance.now() };
      gsap.killTweensOf(st);
      st.tween = false;
      st.dragging = true;
      st.vel = 0;
      el.setPointerCapture(e.pointerId);
      touch();
      kick();
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - down.x;
      if (!down.moved && Math.abs(dx) > 5) down.moved = true;
      if (!down.moved) return;
      st.angle = down.a + dx * 0.011;
      const now = performance.now();
      const dt = Math.max(1, now - prev.t);
      st.vel = ((st.angle - prev.a) / dt) * 16.7;
      prev = { a: st.angle, t: now };
      touch();
    };
    const onUp = () => {
      if (!down) return;
      const wasClick = !down.moved;
      st.dragging = false;
      down = null;
      if (wasClick) step(1);
      else if (performance.now() - prev.t > 80) st.vel = 0;
      kick();
    };
    const onWheel = (e: WheelEvent) => {
      if (!wheel) return;
      const vertical = Math.abs(e.deltaY) >= Math.abs(e.deltaX);
      if (vertical && pageCanScrollY(e.deltaY, el)) return;
      e.preventDefault();
      gsap.killTweensOf(st);
      st.tween = false;
      const d = vertical ? e.deltaY : e.deltaX;
      st.vel = Math.max(-0.35, Math.min(0.35, st.vel + d * 0.0009));
      touch();
      kick();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('keydown', onKey);

    // loop (only while visible)
    let raf = 0;
    let visible = true;
    let t0 = performance.now();
    const frame = (now: number) => {
      const dt = Math.max(0, Math.min(50, now - t0)) / 16.7;
      t0 = Math.max(t0, now);
      if (!st.dragging && !st.tween) {
        st.angle += st.vel * dt;
        st.vel *= Math.pow(0.93, dt);
        if (Math.abs(st.vel) < 0.0004) st.vel = 0;
        if (autoRotate && !reduce && now - st.lastInteract > 5000 && st.vel === 0) st.angle += 0.0045 * dt;
      }
      const tot = total();
      turntable.rotation.y = tot;
      const w = dt > 0.05 ? (tot - lastAngle) / dt : 0;
      lastAngle = tot;
      if (!reduce && dt > 0) {
        const k = Math.min(dt, 2);
        const flareT = hasCoat ? 0 : Math.min(Math.abs(w) * 1.6, 0.13);
        dyn.flare += (flareT - dyn.flare) * 0.08 * k;
        const phaseT = Math.max(-2.6, Math.min(2.6, -w * 38));
        phaseVel += (phaseT - dyn.phase) * 0.06 * k;
        phaseVel *= Math.pow(0.86, k);
        dyn.phase += phaseVel * k;
        if (Math.abs(dyn.flare - shown.flare) > 2e-4 || Math.abs(dyn.phase - shown.phase) > 2e-3) {
          built?.update(dyn);
          shown.flare = dyn.flare;
          shown.phase = dyn.phase;
        }
      }
      const norm = ((tot % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const v = Math.round(norm / Q) % 4;
      if (v !== lastView) { lastView = v; setView(v); }
      const dg = Math.round((norm * 180) / Math.PI) % 360;
      if (dg !== lastDeg) { lastDeg = dg; setDeg(dg); }
      render();
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    const kick = () => { if (!raf && visible) { t0 = performance.now(); raf = requestAnimationFrame(frame); } };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(el);
    const ro = new ResizeObserver(() => { fit(); render(); });
    ro.observe(el);

    setModel(model, outer);
    setReady(true);
    kick();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      gsap.killTweensOf(st);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('keydown', onKey);
      built?.dispose();
      coat?.dispose();
      shadow.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      api.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // swap dress without tearing down the scene
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    api.current?.setModel(model, outer);
  }, [model, outer]);

  return (
    <div
      ref={wrap}
      tabIndex={0}
      role="img"
      aria-label={`3D view of the dress, showing the ${VIEWS[view].toLowerCase()}. Drag or press the arrow keys to turn it; click for the next side. The mouse wheel scrolls the page when your cursor is here.`}
      className={`relative cursor-grab touch-pan-y select-none text-ink outline-none active:cursor-grabbing ${className}`}
    >
      {!ready && <div className="absolute inset-0 animate-pulse bg-sand" />}
      {showUi && (
        <>
          <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 bg-white/85 px-3 py-2 text-[12px] font-semibold uppercase tracking-[0.14em] backdrop-blur">
            <span className="text-wine">360°</span>
            <span>{VIEWS[view]}</span>
            <span className="w-10 text-right tabular-nums text-mute">{deg}°</span>
          </div>
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5" onPointerDown={(e) => e.stopPropagation()}>
            {VIEWS.map((v, i) => (
              <button
                key={v}
                onClick={(e) => { e.stopPropagation(); api.current?.goto(i); }}
                aria-pressed={view === i}
                className={`h-9 rounded-full px-3.5 text-[12px] font-semibold backdrop-blur transition-colors ${view === i ? 'bg-ink text-white' : 'bg-white/80 hover:bg-white'}`}
              >
                {v === 'Right side' ? 'Side' : v === 'Left side' ? 'Other side' : v}
              </button>
            ))}
          </div>
          <p
            className={`pointer-events-none absolute right-4 top-4 hidden items-center gap-2 sm:flex text-[12px] font-medium text-ink/70 transition-opacity duration-700 ${touched ? 'opacity-0' : 'opacity-100'}`}
          >
            <svg width="22" height="14" viewBox="0 0 22 14" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M3 7c0-2.5 3.6-4.5 8-4.5S19 4.5 19 7s-3.6 4.5-8 4.5" /><path d="M8 9l3 2.5L8 14" /></svg>
            Drag or click to turn
          </p>
        </>
      )}
    </div>
  );
}
