'use client';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildDress, contactShadow, type Built } from './dress/build';
import type { Product } from '@/data/products';

const SIDES = ['Front', 'Right side', 'Back', 'Left side'] as const;

type Props = {
  items: Product[];
  /** Scroll progress 0..1 driven by Showcase360 */
  progressRef: { current: number };
  /** Currently focused dress index */
  activeIndex: number;
  /** Called when scroll or click changes the active dress */
  onActiveChange: (idx: number) => void;
  /** Called with 0..360 degree angle of the active dress */
  onDegChange: (deg: number) => void;
};

/** 3D gallery-white fitting room with dresses arranged alternating left & right behind each other. */
export default function FittingRoom3D({ items, progressRef, activeIndex, onActiveChange, onDegChange }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const api = useRef<{ gotoDress: (i: number) => void; setAngle: (rad: number) => void } | null>(null);
  const [view, setView] = useState(0);
  const [deg, setDeg] = useState(0);
  const [ready, setReady] = useState(false);

  const activeIdxRef = useRef(activeIndex);
  activeIdxRef.current = activeIndex;

  useEffect(() => {
    const el = wrap.current;
    if (!el || !items.length) return;

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(x: T) => { disposables.push(x); return x; };

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
    el.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f3f1ed');
    scene.fog = new THREE.Fog('#f3f1ed', 14, 28);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;

    const std = (color: string, rough = 0.8, metal = 0) =>
      track(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));

    const brass = std('#c9a46b', 0.28, 0.88);
    const galleryWhite = std('#f4f2ee', 0.85);
    const floorMat = std('#ebe8e3', 0.32, 0.08);
    const oak = std('#b58d63', 0.7);

    // lighting: soft bright gallery daylight
    scene.add(new THREE.HemisphereLight('#ffffff', '#dfd8ce', 1.15));
    const dir = new THREE.DirectionalLight('#fffaf2', 1.4);
    dir.position.set(3, 5, 4);
    scene.add(dir);

    // gallery-white room shell
    const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(8, 22)), floorMat);
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -7);
    const ceil = new THREE.Mesh(track(new THREE.PlaneGeometry(8, 22)), galleryWhite);
    ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.4, -7);
    const wallL = new THREE.Mesh(track(new THREE.PlaneGeometry(22, 4.4)), galleryWhite);
    wallL.rotation.y = Math.PI / 2; wallL.position.set(-3.6, 2.2, -7);
    const wallR = new THREE.Mesh(track(new THREE.PlaneGeometry(22, 4.4)), galleryWhite);
    wallR.rotation.y = -Math.PI / 2; wallR.position.set(3.6, 2.2, -7);
    scene.add(floor, ceil, wallL, wallR);

    // horizontal daylight strip window on the right wall
    const stripWin = new THREE.Mesh(track(new THREE.PlaneGeometry(14, 0.78)), track(new THREE.MeshBasicMaterial({ color: '#ffffff' })));
    stripWin.rotation.y = -Math.PI / 2;
    stripWin.position.set(3.57, 2.15, -7.2);
    scene.add(stripWin);

    // back architectural arch + glowing steps + warm sand back wall (from fitting room photo)
    const backShape = new THREE.Shape();
    backShape.moveTo(-3.6, 0); backShape.lineTo(3.6, 0); backShape.lineTo(3.6, 4.4); backShape.lineTo(-3.6, 4.4); backShape.lineTo(-3.6, 0);
    const archHole = new THREE.Path();
    archHole.moveTo(-1.15, 0); archHole.lineTo(-1.15, 2.1); archHole.absarc(0, 2.1, 1.15, Math.PI, 0, true); archHole.lineTo(1.15, 0); archHole.lineTo(-1.15, 0);
    backShape.holes.push(archHole);
    const backArch = new THREE.Mesh(track(new THREE.ExtrudeGeometry(backShape, { depth: 0.25, bevelEnabled: false, curveSegments: 32 })), galleryWhite);
    backArch.position.set(0, 0, -15.6);
    const sandWall = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 4.4)), std('#dec7a8', 0.88));
    sandWall.position.set(0, 2.2, -17.8);
    scene.add(backArch, sandWall);
    for (let s = 0; s < 2; s++) {
      const step = new THREE.Mesh(track(new THREE.BoxGeometry(2.3, 0.09, 0.4)), std('#f4efe8', 0.45));
      step.position.set(0, 0.045 + s * 0.09, -15.8 - s * 0.38);
      const glow = new THREE.Mesh(track(new THREE.BoxGeometry(2.28, 0.014, 0.02)), track(new THREE.MeshBasicMaterial({ color: '#fff3da' })));
      glow.position.set(0, 0.01 + s * 0.09, -15.6 - s * 0.38);
      scene.add(step, glow);
    }

    // wooden leaning ladder rack next to back arch
    const ladder = new THREE.Group();
    for (const lx of [-0.3, 0.3]) {
      const rail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 1.8, 8)), oak);
      rail.position.set(lx, 0.9, 0);
      ladder.add(rail);
    }
    const rung = new THREE.Mesh(track(new THREE.CylinderGeometry(0.013, 0.013, 0.6, 8)), oak);
    rung.rotation.z = Math.PI / 2; rung.position.y = 1.5;
    const lTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.13, 0.15, 0.42, 12)), std('#f5efe6', 0.75));
    lTop.scale.set(1.15, 1, 0.35); lTop.position.y = 1.22;
    const lSkirt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.19, 0.56, 12)), std('#6b634e', 0.8));
    lSkirt.scale.set(1.15, 1, 0.38); lSkirt.position.y = 0.72;
    const hat = new THREE.Mesh(track(new THREE.CylinderGeometry(0.13, 0.15, 0.07, 16)), std('#c4a47c', 0.85));
    hat.position.set(-0.3, 1.78, 0.04); hat.rotation.z = 0.35;
    ladder.add(rung, lTop, lSkirt, hat);
    ladder.position.set(1.75, 0, -15.2);
    ladder.rotation.x = -0.1;
    scene.add(ladder);

    // suspended "dress by dress" row hanging from ceiling along right wall
    const neutralPalette = ['#f4efe6', '#d8b989', '#5e4431', '#8a7b66', '#e6dfd3', '#3b3735', '#c8b49b'];
    for (let i = 0; i < 7; i++) {
      const rz = -1.8 - i * 1.65;
      const rx = 2.85;
      const cord = new THREE.Mesh(track(new THREE.CylinderGeometry(0.004, 0.004, 2.3, 6)), std('#e4e1dc', 0.5));
      cord.position.set(rx, 3.25, rz);
      const hBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.02, 0.015)), oak);
      hBar.position.set(rx, 2.08, rz);
      hBar.rotation.y = 0.2;
      const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.13, 0.16, 0.88, 12)), std(neutralPalette[i % neutralPalette.length], 0.78));
      body.scale.set(1.15, 1, 0.35);
      body.position.set(rx, 1.62, rz);
      body.rotation.y = 0.2;
      scene.add(cord, hBar, body);
    }

    // boutique mannequin on the left near the entrance (from photo)
    const manq = new THREE.Group();
    const mStand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.9, 8)), std('#1e1c1e', 0.5));
    mStand.position.y = 0.45;
    const mSkirt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.13, 0.16, 0.88, 16)), std('#3b3d42', 0.8));
    mSkirt.position.y = 0.82;
    const mTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.14, 0.46, 16)), std('#1f1f22', 0.75));
    mTop.position.y = 1.46;
    const mNeck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.055, 0.14, 12)), std('#e6dcd0', 0.7));
    mNeck.position.y = 1.75;
    manq.add(mStand, mSkirt, mTop, mNeck);
    manq.position.set(-2.65, 0, -1.6);
    manq.rotation.y = 0.45;
    scene.add(manq);

    // 5 featured dresses arranged alternating left & right behind each other
    const dresses: { built: Built; group: THREE.Group; pos: THREE.Vector3; manualOffset: number }[] = [];
    items.forEach((p, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * 0.82;
      const z = -1.8 - i * 2.65;
      const ped = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.5, 0.12, 40)), brass);
      ped.position.set(x, 0.06, z);
      const pedTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.45, 0.015, 40)), std('#f5f1ec', 0.4));
      pedTop.position.set(x, 0.125, z);
      scene.add(ped, pedTop);

      const sh = contactShadow();
      sh.mesh.scale.set(1.3, 1.3, 1);
      sh.mesh.position.set(x, 0.01, z);
      scene.add(sh.mesh);
      disposables.push(sh);

      const built = buildDress(p.model, { form: true, res: 0.85 });
      const turn = new THREE.Group();
      turn.add(built.group);
      turn.position.set(x, 0.13, z);
      scene.add(turn);
      dresses.push({ built, group: turn, pos: new THREE.Vector3(x, 1.0, z), manualOffset: 0 });
    });

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    const camPos = new THREE.Vector3();
    const lookAtPos = new THREE.Vector3();
    let targetOverrideIdx: number | null = null;

    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    // drag to spin the active dress
    let dragging = false, lastX = 0, moved = 0;
    const cv = renderer.domElement;
    const onDown = (e: PointerEvent) => { dragging = true; lastX = e.clientX; moved = 0; cv.setPointerCapture(e.pointerId); };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      moved += Math.abs(dx);
      const cur = dresses[activeIdxRef.current];
      if (cur) cur.manualOffset += dx * 0.012;
    };
    const onUp = () => {
      if (dragging && moved < 5) {
        const cur = dresses[activeIdxRef.current];
        if (cur) cur.manualOffset += Math.PI / 2;
      }
      dragging = false;
    };
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);

    api.current = {
      gotoDress: (i: number) => {
        targetOverrideIdx = i;
        onActiveChange(i);
      },
      setAngle: (rad: number) => {
        const cur = dresses[activeIdxRef.current];
        if (cur) cur.manualOffset = rad;
      },
    };

    let lastReportedIdx = -1;
    let lastReportedDeg = -1;
    let raf = 0;
    const smoothCam = new THREE.Vector3(dresses[0].pos.x, 1.08, dresses[0].pos.z + 2.9);
    const smoothLook = new THREE.Vector3(dresses[0].pos.x, 0.96, dresses[0].pos.z);

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const n = dresses.length;
      const p = Math.max(0, Math.min(0.9999, progressRef.current));
      const t = p * n;
      const idx = targetOverrideIdx !== null ? targetOverrideIdx : Math.min(n - 1, Math.floor(t));
      const local = targetOverrideIdx !== null ? 0.35 : (t - idx);

      // clear manual override if user scrolls noticeably
      if (targetOverrideIdx !== null && Math.abs(p - (targetOverrideIdx + 0.35) / n) > 0.14) {
        targetOverrideIdx = null;
      }

      if (idx !== lastReportedIdx) {
        lastReportedIdx = idx;
        onActiveChange(idx);
      }

      // First 72% of segment: spin active dress 360°; last 28%: glide to next alternating dress
      const spinPhase = Math.min(1, local / 0.72);
      const glidePhase = local > 0.72 && idx < n - 1 ? (local - 0.72) / 0.28 : 0;
      const easeGlide = glidePhase * glidePhase * (3 - 2 * glidePhase);

      const cur = dresses[idx];
      const next = dresses[Math.min(n - 1, idx + 1)];

      const scrollAngle = spinPhase * Math.PI * 2;
      cur.group.rotation.y = scrollAngle + cur.manualOffset;

      const degNow = Math.round((((cur.group.rotation.y % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) * 180 / Math.PI) % 360;
      if (degNow !== lastReportedDeg) {
        lastReportedDeg = degNow;
        setDeg(degNow);
        onDegChange(degNow);
        setView(Math.round(degNow / 90) % 4);
      }

      const desiredCamX = THREE.MathUtils.lerp(cur.pos.x, next.pos.x, easeGlide);
      const desiredCamZ = THREE.MathUtils.lerp(cur.pos.z + 2.85, next.pos.z + 2.85, easeGlide);
      const desiredLookX = THREE.MathUtils.lerp(cur.pos.x, next.pos.x, easeGlide);
      const desiredLookZ = THREE.MathUtils.lerp(cur.pos.z, next.pos.z, easeGlide);

      camPos.set(desiredCamX, 1.08, desiredCamZ);
      lookAtPos.set(desiredLookX, 0.96, desiredLookZ);

      smoothCam.lerp(camPos, 0.14);
      smoothLook.lerp(lookAtPos, 0.14);
      camera.position.copy(smoothCam);
      camera.lookAt(smoothLook);

      renderer.render(scene, camera);
    };

    setReady(true);
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('pointercancel', onUp);
      dresses.forEach((d) => d.built.dispose());
      disposables.forEach((d) => d.dispose());
      envRT.dispose(); pmrem.dispose(); renderer.dispose(); cv.remove();
    };
  }, [items]);

  return (
    <div ref={wrap} className="relative h-full w-full select-none overflow-hidden bg-[#f3f1ed]" style={{ touchAction: 'pan-y' }}>
      {ready && (
        <>
          <div className="pointer-events-none absolute left-5 top-5 flex items-center gap-2 rounded-full bg-white/85 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/80 shadow-sm backdrop-blur">
            <span>360° {SIDES[view]}</span>
            <span className="tabular-nums text-wine">{deg}°</span>
          </div>
          <div className="pointer-events-none absolute right-5 top-5 rounded-full bg-white/85 px-3.5 py-1.5 text-[11px] text-mute shadow-sm backdrop-blur">
            Scroll to tour · Drag to spin
          </div>
        </>
      )}
    </div>
  );
}
