import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { buildDress, contactShadow, type Built } from '../dress/build';
import type { Model } from '@/data/products';
import { buildShowroom } from './showroom';
import { buildFittingRoom } from './fittingRoom';
import { bakeStatic, nextReflectFrame } from './kit';
import {
  cloneExterior,
  exteriorForStoreTime,
  nudgeExterior,
  paintSkyGradient,
  type ExteriorLook,
} from '@/lib/localTimeOfDay';

/* ================================================================
 *  "Walk into the boutique": storefront on Quivira Rd (sky/lighting follows local time).
 *  Scroll moves the camera from the street, through the door,
 *  past the racks, to the fitting room at the back.
 *  Facade sits in the plane z = 0; the shop runs to z = -14.
 * ================================================================ */

type Opts = {
  logo: [string, string, string];
  street: string;
  window: Model[];
  racks: Model[];
  hero: Model;
  fitting: Model[];
  mobile: boolean;
  onFitting?: (idx: number, deg: number) => void;
};

const C = {
  facade: '#4a1d27',
  trim: '#c9a46b',
  wall: '#efe3d8',
  wine: '#6b1322',
  blush: '#e9b9b5',
  warm: '#ffd6ad',
};

function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function createBoutique(host: HTMLElement, o: Opts) {
  let disposed = false;
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T) => { disposables.push(x); return x; };

  const renderer = new THREE.WebGLRenderer({ antialias: !o.mobile, powerPreference: 'high-performance' });
  let pixelRatio = Math.min(window.devicePixelRatio, o.mobile ? 1.25 : 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement;
  cv.style.cssText = 'display:block;width:100%;height:100%';
  host.prepend(cv);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.35;

  const outdoor = cloneExterior(exteriorForStoreTime());
  const outdoorGoal = cloneExterior(outdoor);
  let outdoorClock = 0;
  let skyPaintTick = 0;
  const winDay = new THREE.Color('#1e2830');
  const winNight = new THREE.Color('#ffd9a8');

  const sky = track(tex(16, 512, (g) => paintSkyGradient(g, 512, outdoor.sky)));
  scene.background = sky;
  scene.fog = new THREE.Fog(outdoor.fog, outdoor.fogNear, outdoor.fogFar);

  const hemi = new THREE.HemisphereLight(outdoor.hemiSky, outdoor.hemiGround, outdoor.hemiIntensity);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(outdoor.sunColor, outdoor.sunIntensity);
  sun.position.set(...outdoor.sunPosition);
  scene.add(sun);
  const streetPLs: THREE.PointLight[] = [];
  let starsMat: THREE.PointsMaterial | null = null;
  let pushOutdoor: (l: ExteriorLook, paintSky: boolean) => void = () => {};

  const std = (color: string, rough = 0.8, metal = 0) => track(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
  const brass = std(C.trim, 0.3, 0.9);

  /* ---------- street & sidewalk ---------- */
  const paving = track(tex(256, 256, (g) => {
    g.fillStyle = '#c2b1a6'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(60,40,40,0.25)'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); }
  }));
  paving.wrapS = paving.wrapT = THREE.RepeatWrapping; paving.repeat.set(16, 5);
  const walk = new THREE.Mesh(track(new THREE.PlaneGeometry(40, 7)), track(new THREE.MeshStandardMaterial({ map: paving, roughness: 0.55, metalness: 0.05 })));
  walk.rotation.x = -Math.PI / 2; walk.position.set(0, 0, 3.5);
  const road = new THREE.Mesh(track(new THREE.PlaneGeometry(60, 30)), std('#2b2426', 0.6));
  road.rotation.x = -Math.PI / 2; road.position.set(0, -0.12, 22);
  const curb = new THREE.Mesh(track(new THREE.BoxGeometry(40, 0.14, 0.3)), std('#9d918b'));
  curb.position.set(0, -0.05, 7);
  scene.add(walk, road, curb);

  /* ---------- neighbouring buildings and a starry sky ---------- */
  const litWin = track(new THREE.MeshBasicMaterial({ color: '#ffd9a8', toneMapped: false }));
  const darkWin = track(new THREE.MeshBasicMaterial({ color: '#3a2a3a' }));
  const winGeo = track(new THREE.PlaneGeometry(0.7, 1.0));
  for (const [x, w, h, col] of [[-11.2, 8, 8.5, '#2e1f2b'], [11.4, 8, 7.2, '#35232e'], [-19, 8, 11, '#271a26'], [19.5, 8, 9.5, '#2b1d29']] as [number, number, number, string][]) {
    const b = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, 6)), std(col, 0.95));
    b.position.set(x, h / 2, -3.2);
    scene.add(b);
    let k = 0;
    for (let yy = 1.6; yy < h - 0.8; yy += 1.7) for (let xx = -w / 2 + 1; xx < w / 2 - 0.6; xx += 1.5) {
      const wm = new THREE.Mesh(winGeo, (k++ * 7) % 5 < 2 ? litWin : darkWin);
      wm.position.set(x + xx, yy, -0.18);
      scene.add(wm);
    }
  }
  {
    const n = 420, sp = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { sp[i * 3] = (Math.random() - 0.5) * 120; sp[i * 3 + 1] = 9 + Math.random() * 40; sp[i * 3 + 2] = -40 - Math.random() * 10; }
    const sg = track(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    starsMat = track(new THREE.PointsMaterial({ color: '#ffffff', size: 0.16, sizeAttenuation: true, fog: false, transparent: true, opacity: 0.85 }));
    scene.add(new THREE.Points(sg, starsMat));
  }

  /* ---------- facade with door + two display windows ---------- */
  const shape = new THREE.Shape();
  shape.moveTo(-7, 0); shape.lineTo(7, 0); shape.lineTo(7, 5.6); shape.lineTo(-7, 5.6); shape.lineTo(-7, 0);
  const door = new THREE.Path();
  door.moveTo(-0.85, 0); door.lineTo(-0.85, 2.35); door.absarc(0, 2.35, 0.85, Math.PI, 0, true); door.lineTo(0.85, 0); door.lineTo(-0.85, 0);
  shape.holes.push(door);
  const winHole = (cx: number) => {
    const p = new THREE.Path();
    p.moveTo(cx - 1.45, 0.55); p.lineTo(cx + 1.45, 0.55); p.lineTo(cx + 1.45, 2.6); p.absarc(cx, 2.6, 1.45, 0, Math.PI, false); p.lineTo(cx - 1.45, 0.55);
    return p;
  };
  shape.holes.push(winHole(-3.4), winHole(3.4));
  const facadeGeo = track(new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: false, curveSegments: 32 }));
  facadeGeo.translate(0, 0, -0.35);
  const facade = new THREE.Mesh(facadeGeo, std(C.facade, 0.85));
  scene.add(facade);

  // brass arch trims
  const trimArch = (cx: number, w: number, yTop: number, yBot: number) => {
    const r = w / 2;
    const pts: THREE.Vector3[] = [new THREE.Vector3(cx - r, yBot, 0.02)];
    for (let i = 0; i <= 24; i++) { const a = Math.PI - (i / 24) * Math.PI; pts.push(new THREE.Vector3(cx + Math.cos(a) * r, yTop + Math.sin(a) * r, 0.02)); }
    pts.push(new THREE.Vector3(cx + r, yBot, 0.02));
    scene.add(new THREE.Mesh(track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1), 80, 0.035, 8, false)), brass));
  };
  trimArch(0, 1.7, 2.35, 0);
  trimArch(-3.4, 2.9, 2.6, 0.55);
  trimArch(3.4, 2.9, 2.6, 0.55);
  for (const cx of [-3.4, 3.4]) {
    const sill = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.08, 0.3)), brass);
    sill.position.set(cx, 0.53, 0.1);
    scene.add(sill);
    // glass with a faint reflection
    const glassShape = new THREE.Shape();
    glassShape.moveTo(cx - 1.45, 0.55); glassShape.lineTo(cx + 1.45, 0.55); glassShape.lineTo(cx + 1.45, 2.6); glassShape.absarc(cx, 2.6, 1.45, 0, Math.PI, false);
    const glass = new THREE.Mesh(track(new THREE.ShapeGeometry(glassShape, 24)), track(new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.2, envMapIntensity: 1.2 })));
    glass.position.z = -0.2;
    scene.add(glass);
  }

  // striped scalloped awning
  const awTex = track(tex(1024, 256, (g) => {
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#f6ece2' : C.wine; g.fillRect(i * 64, 0, 64, 200); }
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#f6ece2' : C.wine; g.beginPath(); g.arc(i * 64 + 32, 200, 32, 0, Math.PI); g.fill(); }
  }));
  const awning = new THREE.Mesh(track(new THREE.PlaneGeometry(13, 1.3)), track(new THREE.MeshStandardMaterial({ map: awTex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 })));
  awning.position.set(0, 3.95, 0.55);
  awning.rotation.x = -0.95;
  scene.add(awning);

  // signboard (logo image + address)
  const drawSignBase = (g: CanvasRenderingContext2D) => {
    g.fillStyle = '#f6ece2'; g.fillRect(0, 0, 2048, 400);
    g.strokeStyle = C.trim; g.lineWidth = 10; g.strokeRect(24, 24, 2000, 352);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 44px Manrope, sans-serif'; g.fillStyle = '#6f6662';
    g.fillText(`${o.street.toUpperCase()}  ·  SHAWNEE, KANSAS`, 1024, 330);
  };
  const signTex = track(tex(2048, 400, drawSignBase));
  const logoImg = new Image();
  logoImg.onload = () => {
    if (disposed) return;
    const probe = document.createElement('canvas');
    const pw = 1200, ph = 1200;
    probe.width = pw; probe.height = ph;
    const pg = probe.getContext('2d');
    if (!pg) return;
    pg.drawImage(logoImg, 0, 0, pw, ph);
    const imgData = pg.getImageData(0, 0, pw, ph);
    const { data } = imgData;
    let minX = pw, minY = ph, maxX = -1, maxY = -1;
    for (let y = 0; y < ph; y++) {
      for (let x = 0; x < pw; x++) {
        const idx = (y * pw + x) * 4;
        if (data[idx + 3] > 10) {
          data[idx] = Math.round(data[idx] * 0.55);
          data[idx + 1] = Math.round(data[idx + 1] * 0.55);
          data[idx + 2] = Math.round(data[idx + 2] * 0.55);
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    pg.putImageData(imgData, 0, 0);
    const g = (signTex.image as HTMLCanvasElement).getContext('2d');
    if (!g) return;
    drawSignBase(g);
    if (maxX >= minX && maxY >= minY) {
      const sw = maxX - minX + 1, sh = maxY - minY + 1;
      const maxW = 1800, maxH = 248;
      const scale = Math.min(maxW / sw, maxH / sh);
      const dw = sw * scale, dh = sh * scale;
      g.drawImage(probe, minX, minY, sw, sh, (2048 - dw) / 2, 38 + (maxH - dh) / 2, dw, dh);
    } else {
      g.drawImage(logoImg, (2048 - 248) / 2, 38, 248, 248);
    }
    signTex.needsUpdate = true;
  };
  logoImg.src = '/vshehelogob.svg';
  const sign = new THREE.Mesh(track(new THREE.PlaneGeometry(6.2, 1.21)), track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6, emissive: '#ffffff', emissiveMap: signTex, emissiveIntensity: 0.25 })));
  sign.position.set(0, 4.85, 0.06);
  scene.add(sign);
  for (const x of [-2.6, 0, 2.6]) {
    const lamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.07, 16, 12)), track(new THREE.MeshBasicMaterial({ color: '#fff1d6' })));
    lamp.position.set(x, 5.62, 0.45);
    scene.add(lamp);
  }
  const signMat = sign.material as THREE.MeshStandardMaterial;
  const signLight = new THREE.SpotLight('#ffe7c8', 30, 6, 0.9, 0.6, 2);
  signLight.position.set(0, 5.9, 1.4); signLight.target = sign;
  scene.add(signLight);

  // street lamps + planters
  for (const x of [-6.2, 6.2]) {
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 12)), std('#1b1718', 0.4, 0.8));
    pole.position.set(x, 1.8, 5.6);
    const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 20, 16)), track(new THREE.MeshBasicMaterial({ color: '#ffe2b0' })));
    bulb.position.set(x, 3.7, 5.6);
    const pl = new THREE.PointLight('#ffc98a', 9, 9, 2);
    pl.position.set(x, 3.6, 5.6);
    streetPLs.push(pl);
    scene.add(pole, bulb, pl);
  }

  pushOutdoor = (l: ExteriorLook, paintSky: boolean) => {
    if (paintSky) {
      const img = sky.image as HTMLCanvasElement;
      paintSkyGradient(img.getContext('2d')!, img.height, l.sky);
      sky.needsUpdate = true;
    }
    hemi.color.set(l.hemiSky);
    hemi.groundColor.set(l.hemiGround);
    hemi.intensity = l.hemiIntensity;
    sun.color.set(l.sunColor);
    sun.intensity = l.sunIntensity;
    sun.position.set(...l.sunPosition);
    renderer.toneMappingExposure = l.exposure;
    if (starsMat) starsMat.opacity = l.stars;
    signMat.emissiveIntensity = l.signEmissive;
    signLight.intensity = l.signSpot;
    for (const pl of streetPLs) pl.intensity = 9 * l.streetLights;
    litWin.color.copy(winNight).lerp(winDay, 1 - l.streetLights);
  };
  renderer.toneMappingExposure = outdoor.exposure;
  pushOutdoor(outdoor, true);
  Object.assign(outdoorGoal, cloneExterior(exteriorForStoreTime()));
  outdoorGoal.sky = [...outdoorGoal.sky] as ExteriorLook['sky'];
  outdoorGoal.sunPosition = [...outdoorGoal.sunPosition] as ExteriorLook['sunPosition'];
  for (const x of [-1.75, 1.75]) {
    const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.19, 0.5, 24)), std('#e9ddd1', 0.7));
    pot.position.set(x, 0.275, 0.55);
    const bush = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.33, 3)), std('#4f6b45', 0.9));
    bush.position.set(x, 0.8, 0.55); bush.scale.set(1, 1.3, 1);
    scene.add(pot, bush);
  }

  /* ---------- interior ---------- */
  const floorTex = track(tex(512, 512, (g) => {
    g.fillStyle = '#9a6b4a'; g.fillRect(0, 0, 512, 512);
    const tones = ['#a8774f', '#93623f', '#b38358', '#8c5c3c', '#a06e48'];
    for (let y = -2; y < 10; y++) for (let x = -2; x < 10; x++) {
      g.save(); g.translate(x * 64 + (y % 2) * 32, y * 64); g.rotate(Math.PI / 4);
      g.fillStyle = tones[(x * 7 + y * 3 + 20) % 5]; g.fillRect(0, 0, 90, 30);
      g.strokeStyle = 'rgba(40,20,10,0.35)'; g.lineWidth = 2; g.strokeRect(0, 0, 90, 30);
      g.restore();
    }
  }));
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(5, 9);
  const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(10.4, 14.5)), track(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.45, metalness: 0.05 })));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.005, -7.45);
  const wallMat = std(C.wall, 0.95);
  const room = new THREE.Group();
  const wallL = new THREE.Mesh(track(new THREE.PlaneGeometry(14.5, 4.6)), wallMat); wallL.rotation.y = Math.PI / 2; wallL.position.set(-5.1, 2.3, -7.45);
  const wallR = wallL.clone(); wallR.rotation.y = -Math.PI / 2; wallR.position.x = 5.1;
  const ceil = new THREE.Mesh(track(new THREE.PlaneGeometry(10.4, 14.5)), std('#f7efe8', 1)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.6, -7.45);
  room.add(floor, wallL, wallR, ceil);
  // dark baseboard (matches boutique interior)
  for (const side of [-1, 1]) {
    const w = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.14, 14.5)), std('#262224', 0.7));
    w.position.set(side * 5.07, 0.07, -7.45);
    room.add(w);
  }
  scene.add(room);

  // neon script on the back wall (Red, Gold, and White lights)
  const neon = track(tex(2048, 320, (g) => {
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.font = 'italic 400 150px "Bodoni Moda", Georgia, serif';
    const words: [string, string, string][] = [
      ['Good ', '#ff4d5a', '#e61c2e'],
      ['vibes ', '#ffd97d', '#d49e35'],
      ['only', '#ffffff', '#fff2d6'],
    ];
    const totalW = words.reduce((s, [w]) => s + g.measureText(w).width, 0);
    let nx = 1024 - totalW / 2;
    for (const [word, fill, glow] of words) {
      g.shadowColor = glow; g.shadowBlur = 36; g.fillStyle = fill;
      for (let i = 0; i < 3; i++) g.fillText(word, nx, 160);
      nx += g.measureText(word).width;
    }
  }));
  const neonMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(4.4, 0.69)), track(new THREE.MeshBasicMaterial({ map: neon, transparent: true, toneMapped: false })));
  neonMesh.position.set(0, 3.95, -12.17);
  scene.add(neonMesh);
  for (const [lx, lcol] of [[-1.15, '#ff3b4e'], [0, '#ffd166'], [1.15, '#ffffff']] as const) {
    const ng = new THREE.PointLight(lcol, 3.2, 4.5, 2);
    ng.position.set(lx, 3.9, -11.6);
    scene.add(ng);
  }

  // ceiling light panels + Sputnik gold chandeliers (from boutique photo)
  const panelMat = track(new THREE.MeshBasicMaterial({ color: '#fff8ee' }));
  for (const lz of [-2.2, -5.4, -8.6, -11.4]) {
    for (const lx of [-1.75, 1.75]) {
      const lp = new THREE.Mesh(track(new THREE.PlaneGeometry(1.15, 0.95)), panelMat);
      lp.rotation.x = Math.PI / 2;
      lp.position.set(lx, 4.58, lz);
      scene.add(lp);
    }
  }
  const bulbMat = track(new THREE.MeshBasicMaterial({ color: '#fff2d6' }));
  for (const z of [-2.6, -6.4]) {
    const cg = new THREE.Group();
    const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 1.05, 8)), brass);
    stem.position.y = 4.07;
    const hub = new THREE.Mesh(track(new THREE.SphereGeometry(0.06, 12, 10)), brass);
    hub.position.y = 3.55;
    cg.add(stem, hub);
    const armDirs = [
      [0.65, 0.18, 0.35], [-0.65, -0.15, 0.35], [0.45, -0.22, -0.55],
      [-0.45, 0.2, -0.55], [0.15, 0.35, 0.6], [-0.2, -0.3, -0.45],
    ];
    for (const [ax, ay, az] of armDirs) {
      const len = Math.hypot(ax, ay, az);
      const arm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.008, len, 6)), brass);
      arm.position.set(ax / 2, 3.55 + ay / 2, az / 2);
      arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(ax, ay, az).normalize());
      const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.065, 12, 10)), bulbMat);
      bulb.position.set(ax, 3.55 + ay, az);
      cg.add(arm, bulb);
    }
    cg.position.z = z;
    scene.add(cg);
    const pl = new THREE.PointLight(C.warm, 14, 11, 1.5);
    pl.position.set(0, 3.35, z);
    scene.add(pl);
  }

  // front-left window "YES, WE ARE OPEN" & blue neon "Open" signs
  const openCardTex = track(tex(256, 160, (g) => {
    g.fillStyle = '#d93232'; g.fillRect(0, 0, 256, 160);
    g.fillStyle = '#ffffff'; g.fillRect(10, 54, 236, 94);
    g.font = '700 26px Manrope, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('YES, WE ARE', 128, 30);
    g.fillStyle = '#1b1e24'; g.font = '800 58px Manrope, sans-serif';
    g.fillText('OPEN', 128, 104);
  }));
  const openCard = new THREE.Mesh(track(new THREE.PlaneGeometry(0.42, 0.26)), track(new THREE.MeshBasicMaterial({ map: openCardTex })));
  openCard.position.set(-4.2, 0.72, -0.22);
  scene.add(openCard);

  const openNeonTex = track(tex(256, 128, (g) => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'italic 600 76px "Bodoni Moda", Georgia, serif';
    g.shadowColor = '#3ea8ff'; g.shadowBlur = 22; g.fillStyle = '#ccebff';
    for (let i = 0; i < 3; i++) g.fillText('Open', 128, 64);
  }));
  const openNeon = new THREE.Mesh(track(new THREE.PlaneGeometry(0.55, 0.28)), track(new THREE.MeshBasicMaterial({ map: openNeonTex, transparent: true, toneMapped: false })));
  openNeon.position.set(-4.15, 2.55, -0.24);
  scene.add(openNeon);

  /* ---------- dresses ---------- */
  const dresses: Built[] = [];
  const place = (m: Model, x: number, y: number, z: number, ry: number, opts: Parameters<typeof buildDress>[1]) => {
    const b = buildDress(m, opts);
    b.group.position.set(x, y, z);
    b.group.rotation.y = ry;
    scene.add(b.group);
    dresses.push(b);
    return b;
  };
  const res = o.mobile ? 0.35 : 0.55;

  // window displays (on forms, on little plinths, lit by spots)
  o.window.slice(0, 2).forEach((m, i) => {
    const x = i ? 3.4 : -3.4;
    const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.45, 0.42, 32)), std('#f2e6dc', 0.6));
    plinth.position.set(x, 0.21, -1.05);
    scene.add(plinth);
    place(m, x, 0.42, -1.05, i ? -0.35 : 0.35, { form: true, res: o.mobile ? 0.45 : 0.7 });
    const sp = new THREE.SpotLight('#ffe2c4', 26, 5, 0.6, 0.5, 1.6);
    sp.position.set(x, 3.4, 0.4); sp.target.position.set(x, 1.3, -1.05);
    scene.add(sp, sp.target);
  });

  // freestanding gold boutique racks along both walls
  const addGoldRack = (rx: number, rz: number, len: number) => {
    const h = 2.25, w = 0.54, t = 0.018;
    const g = new THREE.Group();
    // top hanging rail + bottom base rails
    for (const y of [0.02, h]) {
      for (const dx of [-w / 2, w / 2]) {
        if (y === h && dx !== 0) continue;
        const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(t, t, len, 10)), brass);
        bar.rotation.x = Math.PI / 2;
        bar.position.set(dx, y, 0);
        g.add(bar);
      }
    }
    const topRail = new THREE.Mesh(track(new THREE.CylinderGeometry(t, t, len, 10)), brass);
    topRail.rotation.x = Math.PI / 2;
    topRail.position.set(0, h, 0);
    g.add(topRail);
    // end frames (vertical posts + top/bottom crossbars)
    for (const dz of [-len / 2, len / 2]) {
      const botCross = new THREE.Mesh(track(new THREE.CylinderGeometry(t, t, w, 8)), brass);
      botCross.rotation.z = Math.PI / 2;
      botCross.position.set(0, 0.02, dz);
      const topCross = botCross.clone();
      topCross.position.y = h;
      g.add(botCross, topCross);
      for (const dx of [-w / 2, w / 2]) {
        const post = new THREE.Mesh(track(new THREE.CylinderGeometry(t * 0.9, t * 0.9, h, 8)), brass);
        post.position.set(dx, h / 2, dz);
        g.add(post);
      }
    }
    g.position.set(rx, 0, rz);
    scene.add(g);
  };
  addGoldRack(-4.2, -5.8, 2.8);
  addGoldRack(-4.2, -9.2, 2.8);
  addGoldRack(4.2, -9.2, 2.8);
  const perSide = Math.ceil(o.racks.length / 2);
  o.racks.forEach((m, i) => {
    const side = i < perSide ? -1 : 1;
    const k = i % perSide;
    const z = side < 0
      ? -4.6 - k * (5.8 / Math.max(1, perSide - 1))
      : -7.8 - k * (2.6 / Math.max(1, perSide - 1));
    place(m, side * 4.2, 2.25 - 1.74, z, side < 0 ? Math.PI / 2 : -Math.PI / 2, { form: false, hanger: true, res });
  });

  // right-side entrance showroom, modelled on the shop photo
  buildShowroom(scene, track, o.mobile);

  // 9) framed quote canvas on the front-right wall (from Photo 1)
  const quoteCanvasTex = track(tex(320, 420, (g) => {
    g.fillStyle = '#f3ece4'; g.fillRect(0, 0, 320, 420);
    g.fillStyle = '#3b3330'; g.font = '600 26px Manrope, sans-serif';
    g.textAlign = 'left'; g.textBaseline = 'middle';
    const lines = ['Fashion', 'is what', 'you buy,', 'style is', 'what you', 'do with', 'it.'];
    lines.forEach((ln, idx) => g.fillText(ln, 44, 70 + idx * 46));
  }));
  const quoteFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 0.78, 0.58)), track(new THREE.MeshBasicMaterial({ map: quoteCanvasTex })));
  quoteFrame.position.set(5.06, 2.7, -2.35);
  scene.add(quoteFrame);

  // showroom props on the left: leaning brass mirrors, wireframe plant stands, wall shelf & welcome sign
  const mirrorMat = track(new THREE.MeshStandardMaterial({ color: '#dde5ea', roughness: 0.06, metalness: 0.92, envMapIntensity: 1.7 }));
  for (const [mz, mry] of [[-2.1, 0.14], [-3.25, 0.1]] as const) {
    const mg = new THREE.Group();
    const mw = 0.66, mh = 1.85;
    const pane = new THREE.Mesh(track(new THREE.PlaneGeometry(mw, mh)), mirrorMat);
    pane.rotation.y = Math.PI / 2;
    const backP = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, mh + 0.06, mw + 0.06)), brass);
    backP.position.x = -0.02;
    mg.add(backP, pane);
    mg.position.set(-4.9, mh / 2, mz);
    mg.rotation.set(0, mry, -0.1);
    scene.add(mg);
  }

  // slim gold wireframe plant stands + potted plants
  const potMat = std('#b86b4b', 0.75);
  const leafMat = std('#3b6e42', 0.65);
  for (const [px, pz, ph, leafCount] of [[-4.3, -2.25, 0.62, 6], [-4.3, -3.15, 0.88, 9]] as const) {
    const sg = new THREE.Group();
    const sw = 0.32, st = 0.009;
    for (const dx of [-sw / 2, sw / 2]) {
      for (const dz of [-sw / 2, sw / 2]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(st, st, ph, 6)), brass);
        leg.position.set(dx, ph / 2, dz);
        sg.add(leg);
      }
    }
    for (const sy of [0.02, ph]) {
      for (const dx of [-sw / 2, sw / 2]) {
        const b = new THREE.Mesh(track(new THREE.CylinderGeometry(st, st, sw, 6)), brass);
        b.rotation.x = Math.PI / 2; b.position.set(dx, sy, 0); sg.add(b);
      }
      for (const dz of [-sw / 2, sw / 2]) {
        const b = new THREE.Mesh(track(new THREE.CylinderGeometry(st, st, sw, 6)), brass);
        b.rotation.z = Math.PI / 2; b.position.set(0, sy, dz); sg.add(b);
      }
    }
    const topPlate = new THREE.Mesh(track(new THREE.BoxGeometry(sw, 0.015, sw)), std('#f2e8df', 0.5));
    topPlate.position.y = ph;
    const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.085, 0.18, 16)), potMat);
    pot.position.y = ph + 0.095;
    sg.add(topPlate, pot);
    for (let li = 0; li < leafCount; li++) {
      const ang = (li / leafCount) * Math.PI * 2;
      const leaf = new THREE.Mesh(track(new THREE.SphereGeometry(0.06, 8, 6)), leafMat);
      leaf.scale.set(1.5, 0.4, 0.7);
      leaf.position.set(Math.cos(ang) * 0.08, ph + 0.21 + (li % 2) * 0.04, Math.sin(ang) * 0.08);
      leaf.rotation.set(0.3, -ang, 0.35);
      sg.add(leaf);
    }
    sg.position.set(px, 0, pz);
    scene.add(sg);
  }

  // wall shelf & "FASHION" sign on left wall
  const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.04, 0.8)), std('#3b2f2a', 0.7));
  shelf.position.set(-4.94, 2.55, -5.2);
  const bagOnShelf = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.18, 0.22)), std('#2d2527', 0.6));
  bagOnShelf.position.set(-4.94, 2.66, -5.2);
  scene.add(shelf, bagOnShelf);

  const fashionTex = track(tex(512, 160, (g) => {
    g.fillStyle = '#1b181a'; g.fillRect(0, 0, 512, 160);
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(10, 10, 492, 140);
    g.fillStyle = '#ffffff'; g.font = '700 72px Manrope, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('FASHION', 256, 84);
  }));
  const fashionSign = new THREE.Mesh(track(new THREE.PlaneGeometry(0.75, 0.24)), track(new THREE.MeshBasicMaterial({ map: fashionTex })));
  fashionSign.rotation.y = Math.PI / 2;
  fashionSign.position.set(-5.06, 2.55, -2.55);
  scene.add(fashionSign);

  // standing "WELCOME" floor sign near entrance
  const welcomeTex = track(tex(256, 320, (g) => {
    g.fillStyle = '#faf4ee'; g.fillRect(0, 0, 256, 320);
    g.strokeStyle = '#221c1e'; g.lineWidth = 10; g.strokeRect(12, 12, 232, 296);
    g.fillStyle = '#221c1e'; g.font = '700 36px Manrope, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('WEL', 128, 125);
    g.fillText('COME', 128, 185);
  }));
  const wg = new THREE.Group();
  const wBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.02, 0.24)), std('#1e1a1b', 0.5));
  wBase.position.y = 0.01;
  const wPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 1.05, 8)), std('#1e1a1b', 0.5));
  wPole.position.y = 0.53;
  const wBoard = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.44, 0.025)), [
    std('#1e1a1b'), std('#1e1a1b'), std('#1e1a1b'), std('#1e1a1b'),
    track(new THREE.MeshBasicMaterial({ map: welcomeTex })), std('#1e1a1b'),
  ]);
  wBoard.position.y = 1.15;
  wg.add(wBase, wPole, wBoard);
  wg.position.set(-2.95, 0, -3.15);
  wg.rotation.y = 0.28;
  scene.add(wg);

  // velvet ottoman + rug
  const rug = new THREE.Mesh(track(new THREE.CircleGeometry(1.7, 64)), std(C.blush, 1));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.012, -6.4);
  const ott = new THREE.Mesh(track(new THREE.CylinderGeometry(0.7, 0.72, 0.42, 48)), track(new THREE.MeshPhysicalMaterial({ color: C.wine, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color('#ff9fb0'), sheenRoughness: 0.5 })));
  ott.position.set(0, 0.21, -6.4);
  scene.add(rug, ott);
  const sh = contactShadow(); sh.mesh.scale.set(2, 2, 1); sh.mesh.position.set(0, 0.02, -6.4); scene.add(sh.mesh); disposables.push(sh);

  // fitting room: arch, bright gallery-white interior with "dress by dress" suspended row (from fitting room photo)
  const archShape = new THREE.Shape();
  archShape.moveTo(-5.1, 0); archShape.lineTo(5.1, 0); archShape.lineTo(5.1, 4.6); archShape.lineTo(-5.1, 4.6); archShape.lineTo(-5.1, 0);
  const archHole = new THREE.Path();
  archHole.moveTo(-1.4, 0); archHole.lineTo(-1.4, 2.0); archHole.absarc(0, 2.0, 1.4, Math.PI, 0, true); archHole.lineTo(1.4, 0); archHole.lineTo(-1.4, 0);
  archShape.holes.push(archHole);
  const archMesh = new THREE.Mesh(track(new THREE.ExtrudeGeometry(archShape, { depth: 0.2, bevelEnabled: false, curveSegments: 32 })), std('#e7d3c8', 0.9));
  archMesh.position.set(0, 0, -12.4);
  scene.add(archMesh);
  trimArch(0, 2.8, 2.0, 0);
  scene.children[scene.children.length - 1].position.z = -12.18;
  const curtainGeo = track(new THREE.PlaneGeometry(0.9, 3.3, 40, 1));
  const cp = curtainGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 22) * 0.05);
  curtainGeo.computeVertexNormals();
  const velvet = track(new THREE.MeshPhysicalMaterial({ color: '#5a0f1d', roughness: 0.85, sheen: 1, sheenColor: new THREE.Color('#ff8fa0'), sheenRoughness: 0.45, side: THREE.DoubleSide }));
  for (const side of [-1, 1]) {
    const c = new THREE.Mesh(curtainGeo, velvet);
    c.position.set(side * 1.15, 1.65, -12.25);
    scene.add(c);
  }

  buildFittingRoom(scene, track, o.mobile);
  // everything above is static; the spinning fitting dresses below must stay separate
  bakeStatic([...scene.children], track);

  // 5 fitting room dresses arranged alternating left & right behind each other
  const fittingList = o.fitting.length ? o.fitting : [o.hero];
  const fittingDresses: { built: Built; group: THREE.Group; pos: THREE.Vector3; manualOffset: number }[] = [];
  fittingList.forEach((fm, idx) => {
    const side = idx === 0 ? 0 : idx % 2 === 1 ? 1 : -1;
    const fx = side * 1.05;
    const fz = -14.6 - idx * 3.4;
    const ped = new THREE.Mesh(track(new THREE.CylinderGeometry(0.52, 0.56, 0.16, 48)), brass);
    ped.position.set(fx, 0.08, fz);
    const pedTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.5, 0.5, 0.015, 48)), std('#f5f1ec', 0.4));
    pedTop.position.set(fx, 0.165, fz);
    scene.add(ped, pedTop);
    const built = place(fm, fx, 0.17, fz, 0, { form: true, res: o.mobile ? 0.55 : 0.85 });
    fittingDresses.push({ built, group: built.group, pos: new THREE.Vector3(fx, 1.05, fz), manualOffset: 0 });
  });
  const hero = fittingDresses[0].built;
  const heroSpot = new THREE.SpotLight('#fff1de', 42, 10, 0.65, 0.5, 1.4);
  heroSpot.position.set(0, 4.3, -12.8); heroSpot.target = hero.group;
  const frLight1 = new THREE.PointLight('#ffe6c7', 20, 12, 1.2);
  frLight1.position.set(0, 3.3, -18.05);
  const frLight2 = new THREE.PointLight('#ffe6c7', 20, 12, 1.2);
  frLight2.position.set(0, 3.3, -23.85);
  const frLight3 = new THREE.PointLight('#ffe3c0', 14, 8, 1.4);
  frLight3.position.set(0, 2.9, -29.6);
  scene.add(heroSpot, frLight1, frLight2, frLight3);

  /* ---------- camera path ---------- */
  const camera = new THREE.PerspectiveCamera(o.mobile ? 62 : 50, 1, 0.05, 80);
  // desktop opens off-centre (title on the left, shop on the right); phones open centred
  const startCam = new THREE.Vector3(0, 1.8, o.mobile ? 11.5 : 10.4);
  const startLook = new THREE.Vector3(0, 2.7, 0);
  const P = new THREE.CatmullRomCurve3([
    startCam,
    new THREE.Vector3(0, 1.7, 6.0),
    new THREE.Vector3(0, 1.6, 1.8),
    new THREE.Vector3(0, 1.6, -1.2),
    new THREE.Vector3(-0.6, 1.55, -3.6),
    new THREE.Vector3(-0.8, 1.45, -5.2),
    new THREE.Vector3(0.2, 1.5, -7.2),
    new THREE.Vector3(0, 1.35, -11.3),
  ], false, 'catmullrom', 0.3);
  const T = new THREE.CatmullRomCurve3([
    startLook,
    new THREE.Vector3(0.2, 2.2, 0),
    new THREE.Vector3(0, 1.6, -4),
    new THREE.Vector3(-2.4, 1.4, -4.6),
    new THREE.Vector3(3.8, 1.25, -4.7),
    new THREE.Vector3(3.4, 1.2, -5.8),
    new THREE.Vector3(1.8, 1.25, -9.2),
    new THREE.Vector3(0, 1.1, -14.0),
  ], false, 'catmullrom', 0.3);

  let progress = 0;
  let smoothP = 0;
  let scrollHeat = 0;
  let mouseX = 0, mouseY = 0;
  const lookTarget = new THREE.Vector3();
  const desiredCam = new THREE.Vector3();
  const setProgress = (p: number) => {
    const clamped = Math.max(0, Math.min(1, p));
    const jump = Math.abs(clamped - progress);
    if (jump > 0.0004) scrollHeat = 1;
    if (jump > 0.05) smoothP += (clamped - smoothP) * Math.min(1, jump * 3.5);
    progress = clamped;
  };
  const setPointer = (x: number, y: number) => { mouseX = x; mouseY = y; };
  let activeFitIdx = 0;
  const spinFitting = (deltaRad: number) => {
    const fd = fittingDresses[activeFitIdx];
    if (fd) fd.manualOffset += deltaRad;
  };

  let vw = 1, vh = 1;
  const resize = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    vw = w; vh = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // tall phones: widen the vertical FOV so roughly 40° stays visible across
    const portraitFov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(20)) / camera.aspect));
    camera.fov = camera.aspect < 0.8 ? THREE.MathUtils.clamp(portraitFov, 62, 78) : o.mobile ? 60 : 50;
    camera.updateProjectionMatrix();
  };
  resize();

  let fitLift = 0;
  let lastFitIdx = -1;
  let lastFitDeg = -1;
  let mirrorTick = 0;
  const clock = new THREE.Clock();
  let warmup = 0, slowFrames = 0;
  const frame = () => {
    const raw = clock.getDelta();
    const dt = Math.min(raw, 0.05);
    // if the device can't hold ~45fps, step the resolution down (start-up and tab-switch hitches are ignored)
    if (warmup < 3) warmup += dt;
    else if (raw < 0.1 && pixelRatio > 1) {
      slowFrames = raw > 1 / 42 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 28) {
        pixelRatio = Math.max(1, pixelRatio - 0.25);
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(vw, vh, false);
        slowFrames = 0; warmup = 1.5;
      }
    }
    scrollHeat = Math.max(0, scrollHeat - dt * 2.5);
    const catchUp = Math.abs(progress - smoothP) > 0.025 ? 11 : 6;
    smoothP += (progress - smoothP) * Math.min(1, dt * catchUp);
    const p = smoothP;
    if (p <= 0.48) {
      outdoorClock += dt;
      if (outdoorClock > 15) {
        outdoorClock = 0;
        const fresh = cloneExterior(exteriorForStoreTime());
        Object.assign(outdoorGoal, fresh);
        outdoorGoal.sky = [...fresh.sky] as ExteriorLook['sky'];
        outdoorGoal.sunPosition = [...fresh.sunPosition] as ExteriorLook['sunPosition'];
      }
      if (nudgeExterior(outdoor, outdoorGoal, dt * 0.45)) {
        pushOutdoor(outdoor, (skyPaintTick += 1) % 4 === 0);
      }
    }
    if (p <= 0.54) {
      if (scene.fog instanceof THREE.Fog) {
        if (p > 0.44) {
          scene.fog.color.set('#f3f1ed');
          scene.fog.near = 32;
          scene.fog.far = 85;
        } else {
          scene.fog.color.set(outdoor.fog);
          scene.fog.near = outdoor.fogNear;
          scene.fog.far = outdoor.fogFar;
        }
      }
      const sp = p / 0.54;
      P.getPointAt(sp, desiredCam);
      T.getPointAt(sp, lookTarget);
      camera.position.copy(desiredCam);
      camera.position.x += mouseX * 0.25;
      camera.position.y += -mouseY * 0.12;
      camera.lookAt(lookTarget);
      activeFitIdx = 0;
      fittingDresses[0].group.rotation.y += dt * 0.45;
    } else {
      // Clear outdoor dusk fog inside the bright fitting room
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.set('#f3f1ed');
        scene.fog.near = 32;
        scene.fog.far = 85;
      }
      const fp = Math.min(0.9999, (p - 0.54) / 0.46);
      if (fp < 0.18) {
        // Step through the arch and turn left to reveal the entire fitting room, then pan back to Dress 0 at center
        const rp = fp / 0.18;
        const pan = Math.sin(rp * Math.PI); // 0 -> 1 (left) -> 0 (center Dress 0)
        const first = fittingDresses[0];
        desiredCam.set(
          THREE.MathUtils.lerp(0, 0.85, pan),
          THREE.MathUtils.lerp(1.3, 1.48, pan),
          THREE.MathUtils.lerp(-11.3, first.pos.z + 3.35, rp),
        );
        lookTarget.set(
          THREE.MathUtils.lerp(0, -1.65, pan) + (1 - pan) * -0.25,
          THREE.MathUtils.lerp(1.05, 1.25, pan),
          THREE.MathUtils.lerp(first.pos.z, -19.5, pan),
        );
        camera.position.copy(desiredCam);
        camera.position.x += mouseX * 0.15;
        camera.position.y += -mouseY * 0.08;
        camera.lookAt(lookTarget);
        activeFitIdx = 0;
        first.group.rotation.y = first.manualOffset;
        if (lastFitIdx !== 0 || lastFitDeg !== 0) {
          lastFitIdx = 0; lastFitDeg = 0;
          o.onFitting?.(0, 0);
        }
      } else {
        const dp = (fp - 0.18) / 0.82;
        const n = fittingDresses.length;
        const t = dp * n;
        const idx = Math.min(n - 1, Math.floor(t));
        const local = t - idx;
        const spinPhase = Math.min(1, local / 0.72);
        const glidePhase = local > 0.72 && idx < n - 1 ? (local - 0.72) / 0.28 : 0;
        const ease = glidePhase * glidePhase * (3 - 2 * glidePhase);
        const cur = fittingDresses[idx];
        const next = fittingDresses[Math.min(n - 1, idx + 1)];
        activeFitIdx = idx;

        cur.group.rotation.y = spinPhase * Math.PI * 2 + cur.manualOffset;
        const degRaw = Math.round((((cur.group.rotation.y % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) * 180 / Math.PI) % 360;
        const degNow = scrollHeat > 0.12 ? Math.floor(degRaw / 6) * 6 : degRaw;
        if (idx !== lastFitIdx || degNow !== lastFitDeg) {
          lastFitIdx = idx; lastFitDeg = degNow;
          o.onFitting?.(idx, degNow);
        }

        desiredCam.set(
          THREE.MathUtils.lerp(cur.pos.x * 0.45, next.pos.x * 0.45, ease),
          1.15,
          THREE.MathUtils.lerp(cur.pos.z + 2.95, next.pos.z + 2.95, ease),
        );
        // on landscape screens the info card sits bottom-left, so keep the dress right of centre
        const side = camera.aspect < 0.9 ? 0 : 0.28;
        lookTarget.set(
          THREE.MathUtils.lerp(cur.pos.x - side, next.pos.x - side, ease),
          1.0,
          THREE.MathUtils.lerp(cur.pos.z, next.pos.z, ease),
        );
        camera.position.copy(desiredCam);
        camera.position.x += mouseX * 0.15;
        camera.position.y += -mouseY * 0.08;
        camera.lookAt(lookTarget);
      }
    }
    // lens shift: on wide screens the shop starts on the right, leaving the street on the left for the title
    const wide = !o.mobile && camera.aspect > 1.2;
    const k = Math.min(1, p / 0.14);
    const shift = wide ? (1 - k * k * (3 - 2 * k)) * 0.2 : 0;
    // portrait fitting room: lift the dress above the info card docked along the bottom
    fitLift += ((p > 0.54 && camera.aspect < 0.9 ? 0.13 : 0) - fitLift) * Math.min(1, dt * 4);
    if (shift > 0.001 || fitLift > 0.001) camera.setViewOffset(vw, vh, -shift * vw, fitLift * vh, vw, vh);
    else if (camera.view?.enabled) camera.clearViewOffset();
    mirrorTick++;
    if (scrollHeat <= 0.12 || (mirrorTick & 1) === 0) nextReflectFrame();
    renderer.render(scene, camera);
  };

  return {
    setProgress,
    setPointer,
    spinFitting,
    resize,
    frame,
    dispose: () => {
      disposed = true;
      dresses.forEach((d) => d.dispose());
      disposables.forEach((d) => d.dispose());
      envRT.dispose(); pmrem.dispose(); renderer.dispose(); cv.remove();
    },
  };
}
