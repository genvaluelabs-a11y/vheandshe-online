import * as THREE from 'three';
import type { Model, OuterModel } from '@/data/products';

/* ------------------------------------------------------------------ *
 *  Procedural dress on a dress form.
 *  Units are metres; the form stands on y = 0, front faces +z.
 * ------------------------------------------------------------------ */

export const HIP = 0.9;
const WAIST = 1.1;
const MARGIN = 0.012;

// Dress-form cross sections: y, half-width, front depth, back depth
const FORM: [number, number, number, number][] = [
  [0.78, 0.165, 0.12, 0.13],
  [0.9, 0.182, 0.128, 0.152],
  [1.0, 0.156, 0.106, 0.122],
  [1.1, 0.138, 0.098, 0.098],
  [1.22, 0.15, 0.116, 0.1],
  [1.32, 0.168, 0.146, 0.106],
  [1.42, 0.18, 0.13, 0.11],
  [1.49, 0.18, 0.106, 0.1],
  [1.53, 0.156, 0.086, 0.086],
  [1.56, 0.1, 0.07, 0.07],
  [1.585, 0.06, 0.052, 0.052],
  [1.66, 0.05, 0.047, 0.047],
  [1.69, 0.046, 0.044, 0.044],
];

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// Smooth cubic (Catmull-Rom style) interpolation through the table so the
// surface has continuous curvature: no reflection bands on glossy fabrics.
function tangent(i: number, k: number) {
  const a = FORM[Math.max(0, i - 1)], b = FORM[Math.min(FORM.length - 1, i + 1)];
  return (b[k] - a[k]) / (b[0] - a[0]);
}
export function formAt(y: number): [number, number, number] {
  if (y <= FORM[0][0]) return [FORM[0][1], FORM[0][2], FORM[0][3]];
  for (let i = 0; i < FORM.length - 1; i++) {
    const a = FORM[i], b = FORM[i + 1];
    if (y <= b[0]) {
      const h = b[0] - a[0];
      const t = (y - a[0]) / h, t2 = t * t, t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      const f = (k: number) => h00 * a[k] + h10 * h * tangent(i, k) + h01 * b[k] + h11 * h * tangent(i + 1, k);
      return [f(1), f(2), f(3)];
    }
  }
  const l = FORM[FORM.length - 1];
  return [l[1], l[2], l[3]];
}

export const CUTS = {
  mini: { hemY: 0.6, hemR: 0.27, p: 1.1 },
  knee: { hemY: 0.46, hemR: 0.31, p: 1.15 },
  midi: { hemY: 0.3, hemR: 0.37, p: 1.25 },
  maxi: { hemY: 0.03, hemR: 0.47, p: 1.5 },
  column: { hemY: 0.03, hemR: 0.235, p: 1.2 },
  ball: { hemY: 0.03, hemR: 0.64, p: 0.62 },
  mermaid: { hemY: 0.03, hemR: 0.5, p: 3.6 },
} as const;

const FABRICS = {
  satin: { rough: 0.3, sheen: 0.5, sheenRough: 0.3, metal: 0.05, clear: 0.15, fold: 0.018, n: 9, n2: 14 },
  crepe: { rough: 0.78, sheen: 0.6, sheenRough: 0.6, metal: 0, clear: 0, fold: 0.012, n: 8, n2: 13 },
  cotton: { rough: 0.86, sheen: 0.3, sheenRough: 0.7, metal: 0, clear: 0, fold: 0.02, n: 7, n2: 12 },
  chiffon: { rough: 0.6, sheen: 1, sheenRough: 0.4, metal: 0, clear: 0, fold: 0.03, n: 11, n2: 17 },
  sequin: { rough: 0.32, sheen: 0.2, sheenRough: 0.4, metal: 0.78, clear: 0.3, fold: 0.01, n: 8, n2: 13 },
  lace: { rough: 0.8, sheen: 0.4, sheenRough: 0.6, metal: 0, clear: 0, fold: 0.015, n: 8, n2: 13 },
  jersey: { rough: 0.62, sheen: 0.45, sheenRough: 0.5, metal: 0, clear: 0, fold: 0.016, n: 8, n2: 12 },
} as const;
type Fabric = (typeof FABRICS)[keyof typeof FABRICS];

export type Dyn = { flare: number; phase: number };

function topY(theta: number, neck: Model['neck']) {
  const c = Math.cos(theta);
  if (neck === 'strapless') {
    // sweetheart: two gentle peaks over the bust, a dip at centre front
    const front = Math.max(0, c);
    return 1.33 + 0.022 * front * Math.sin(Math.abs(theta) * 4.2 + 0.2) - 0.018 * Math.exp(-(theta * theta) / 0.004) - (c < 0 ? 0.02 * -c : 0);
  }
  if (neck === 'tank') {
    const a = Math.abs(theta);
    return 1.47 - 0.1 * Math.exp(-(theta * theta) / 0.06) - 0.11 * Math.exp(-((a - Math.PI / 2) ** 2) / 0.15) - (c < 0 ? 0.03 * -c : 0);
  }
  return c >= 0 ? 1.345 + 0.04 * (1 - c) : 1.385 - 0.05 * -c;
}

function dressPoint(theta: number, y: number, model: Model, fab: Fabric, dyn: Dyn, out: THREE.Vector3) {
  const cut = CUTS[model.cut];
  const c = Math.cos(theta), s = Math.sin(theta);
  let rx: number, rz: number;
  if (y >= HIP) {
    const f = formAt(y);
    rx = f[0] + MARGIN;
    rz = (c >= 0 ? f[1] : f[2]) + MARGIN;
  } else {
    const f = formAt(HIP);
    const t = clamp((HIP - y) / (HIP - cut.hemY), 0, 1);
    const e = Math.pow(t, cut.p);
    const hx = f[0] + MARGIN, hz = (c >= 0 ? f[1] : f[2]) + MARGIN;
    const R = cut.hemR + dyn.flare * t * t;
    rx = hx + (R - hx) * e;
    rz = hz + (R - hz) * e;
    if (model.cut === 'mermaid') {
      const k = 0.045 * Math.sin(Math.PI * clamp((t - 0.14) / 0.64, 0, 1));
      rx -= k; rz -= k;
    }
    const fold = fab.fold * Math.pow(t, 1.3) * (0.65 * Math.sin(fab.n * theta + dyn.phase * t) + 0.35 * Math.sin(fab.n2 * theta + 1.7 - dyn.phase * 0.6 * t));
    rx += fold;
    rz += fold;
    if (model.tiers) {
      const tt = t * model.tiers;
      const step = 0.045 * (tt - Math.floor(tt)) * (0.4 + 0.6 * t);
      rx += step; rz += step;
    }
  }
  return out.set(rx * s, y, rz * c);
}

function circAt(y: number, model: Model) {
  const p = new THREE.Vector3(), q = new THREE.Vector3(), r = new THREE.Vector3();
  const fab = FABRICS[model.fabric];
  const d = { flare: 0, phase: 0 };
  dressPoint(Math.PI / 2, y, model, fab, d, p);
  dressPoint(0, y, model, fab, d, q);
  dressPoint(Math.PI, y, model, fab, d, r);
  return Math.PI * (Math.abs(p.x) + (q.z - r.z) / 2);
}

/* ---------------- textures ---------------- */
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, tile: number, srgb = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / tile, 1 / tile);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const weave = () => canvasTex(256, (g, s) => {
  const r = rng(7);
  g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < s; i += 2) {
    g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.12})`; g.fillRect(0, i, s, 1);
    g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.12})`; g.fillRect(i, 0, 1, s);
  }
}, 0.025, false);

function patternTex(model: Model) {
  const base = model.color;
  const pat = model.pattern;
  if (model.fabric === 'sequin') {
    return canvasTex(256, (g, s) => {
      const r = rng(3);
      g.fillStyle = base; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 900; i++) {
        const cx = r() * s, cy = r() * s, rad = 3 + r() * 4;
        const v = r();
        g.fillStyle = v > 0.86 ? 'rgba(255,255,255,0.9)' : v > 0.45 ? `rgba(255,255,255,${v * 0.3})` : `rgba(0,0,0,${0.32 - v * 0.6})`;
        for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.beginPath(); g.arc(cx + dx, cy + dy, rad, 0, Math.PI * 2); g.fill(); }
      }
    }, 0.09);
  }
  if (model.fabric === 'lace') {
    return canvasTex(512, (g, s) => {
      g.fillStyle = base; g.fillRect(0, 0, s, s);
      g.strokeStyle = 'rgba(80,60,50,0.16)'; g.lineWidth = 3;
      const motif = (cx: number, cy: number, rad: number) => {
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          g.beginPath(); g.ellipse(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, rad * 0.7, rad * 0.35, a, 0, Math.PI * 2); g.stroke();
        }
        g.beginPath(); g.arc(cx, cy, rad * 0.35, 0, Math.PI * 2); g.stroke();
      };
      for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s], [s / 2, s / 2]]) motif(x, y, s * 0.12);
      for (let x = 0; x < s; x += s / 16) { g.beginPath(); g.arc(x, s / 4, s / 32, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(x + s / 32, (3 * s) / 4, s / 32, Math.PI, 0); g.stroke(); }
    }, 0.2);
  }
  if (!pat) return null;
  if (pat.type === 'dots') {
    return canvasTex(256, (g, s) => {
      g.fillStyle = base; g.fillRect(0, 0, s, s);
      g.fillStyle = pat.ink;
      for (const [x, y] of [[s / 4, s / 4], [(3 * s) / 4, (3 * s) / 4]]) { g.beginPath(); g.arc(x, y, s * 0.11, 0, Math.PI * 2); g.fill(); }
    }, 0.09);
  }
  if (pat.type === 'check') {
    return canvasTex(256, (g, s) => {
      g.fillStyle = base; g.fillRect(0, 0, s, s);
      g.fillStyle = pat.ink; g.globalAlpha = 0.5; g.fillRect(0, 0, s / 2, s); g.fillRect(0, 0, s, s / 2); g.globalAlpha = 1;
    }, 0.08);
  }
  // floral
  return canvasTex(1024, (g, s) => {
    const r = rng(11);
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    const motifs: [number, number, number, string, number][] = [];
    for (let k = 0; k < 22; k++) motifs.push([r() * s, r() * s, 26 + r() * 34, r() > 0.45 ? pat.ink : pat.ink2 || pat.ink, r() * Math.PI]);
    const leaf = pat.leaf || '#6f8a5a';
    for (const [x0, y0, size, col, rot] of motifs) {
      for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) {
        const x = x0 + dx, y = y0 + dy;
        if (x < -100 || y < -100 || x > s + 100 || y > s + 100) continue;
        g.fillStyle = leaf;
        for (const a of [rot + 0.6, rot + 3.6]) { g.beginPath(); g.ellipse(x + Math.cos(a) * size * 1.25, y + Math.sin(a) * size * 1.25, size * 0.55, size * 0.2, a, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = col;
        for (let p = 0; p < 5; p++) { const a = rot + (p / 5) * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * size * 0.5, y + Math.sin(a) * size * 0.5, size * 0.48, size * 0.3, a, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = '#f2c66d'; g.beginPath(); g.arc(x, y, size * 0.22, 0, Math.PI * 2); g.fill();
      }
    }
  }, 0.34);
}

/* ---------------- materials ---------------- */
export type Built = {
  group: THREE.Group;
  update: (dyn: Dyn) => void;
  hemR: number;
  dispose: () => void;
};

export type BuildOpts = { form?: boolean; res?: number; hanger?: boolean };

export function buildDress(model: Model, opts: BuildOpts = {}): Built {
  const { form = true, res = 1, hanger = false } = opts;
  const COLS = Math.round(128 * res);
  const ROWS = Math.round(110 * res);
  const fab = FABRICS[model.fabric];
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T) => { disposables.push(x); return x; };

  const map = patternTex(model);
  if (map) track(map);
  const bump = track(weave());
  const color = new THREE.Color(model.pattern || model.fabric === 'sequin' || model.fabric === 'lace' ? '#ffffff' : model.color);
  const sheenColor = new THREE.Color(model.color).lerp(new THREE.Color('#ffffff'), 0.55);

  const outer = track(new THREE.MeshPhysicalMaterial({
    color, map: map || null, roughness: fab.rough, metalness: fab.metal,
    sheen: fab.sheen, sheenRoughness: fab.sheenRough, sheenColor,
    clearcoat: fab.clear, clearcoatRoughness: 0.4,
    bumpMap: bump, bumpScale: ({ satin: 0.015, chiffon: 0.03, sequin: 0.05, crepe: 0.08, cotton: 0.1, lace: 0.08, jersey: 0.05 } as const)[model.fabric],
    envMapIntensity: 0.9, side: THREE.FrontSide,
  }));
  const inner = track(outer.clone());
  inner.side = THREE.BackSide;
  inner.color = color.clone().multiplyScalar(0.5);
  inner.sheen = 0;
  inner.clearcoat = 0;

  const group = new THREE.Group();

  /* ---- dress surface ---- */
  const cut = CUTS[model.cut];
  const geo = track(new THREE.BufferGeometry());
  const count = (COLS + 1) * (ROWS + 1);
  const pos = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const idx: number[] = [];
  const thetas = new Float32Array(count);
  const ys = new Float32Array(count);
  const tmp = new THREE.Vector3();
  const rest: Dyn = { flare: 0, phase: 0 };
  for (let j = 0; j <= COLS; j++) {
    const th = -Math.PI + (2 * Math.PI * j) / COLS;
    const top = topY(th, model.neck);
    for (let i = 0; i <= ROWS; i++) {
      const k = j * (ROWS + 1) + i;
      const y = cut.hemY + (top - cut.hemY) * (i / ROWS);
      thetas[k] = th;
      ys[k] = y;
      uv[k * 2] = (j / COLS) * circAt(y, model);
      uv[k * 2 + 1] = y;
    }
  }
  for (let j = 0; j < COLS; j++) for (let i = 0; i < ROWS; i++) {
    const a = j * (ROWS + 1) + i, b = (j + 1) * (ROWS + 1) + i;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  geo.setIndex(idx);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));

  const update = (dyn: Dyn) => {
    for (let k = 0; k < count; k++) {
      dressPoint(thetas[k], ys[k], model, fab, dyn, tmp);
      pos[k * 3] = tmp.x; pos[k * 3 + 1] = tmp.y; pos[k * 3 + 2] = tmp.z;
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  };
  update(rest);
  // v = distance travelled up the surface (not just height), so prints keep their shape on full skirts
  for (let j = 0; j <= COLS; j++) {
    let acc = cut.hemY;
    for (let i = 0; i <= ROWS; i++) {
      const k = j * (ROWS + 1) + i;
      if (i > 0) {
        const q = k - 1;
        acc += Math.hypot(pos[k * 3] - pos[q * 3], pos[k * 3 + 1] - pos[q * 3 + 1], pos[k * 3 + 2] - pos[q * 3 + 2]);
      }
      uv[k * 2 + 1] = acc;
    }
  }
  geo.attributes.uv.needsUpdate = true;
  const front = new THREE.Mesh(geo, outer);
  const back = new THREE.Mesh(geo, inner);
  group.add(front, back);

  /* ---- straps ---- */
  const formZ = (x: number, y: number, frontSide: boolean) => {
    const f = formAt(y);
    const k = 1 - (x / f[0]) ** 2;
    return (frontSide ? f[1] : f[2]) * Math.sqrt(Math.max(k, 0));
  };
  const sx = model.neck === 'tank' ? 0.104 : 0.086;
  const sr = model.neck === 'tank' ? 0.016 : 0.0055;
  for (const side of model.neck === 'strapless' ? [] : [-1, 1]) {
    const x = sx * side;
    const pts: THREE.Vector3[] = [];
    const thF = Math.asin(clamp(sx / (formAt(1.4)[0] + MARGIN), -1, 1));
    const yF = topY(thF, model.neck) - 0.01;
    const thB = Math.PI - thF;
    const yB = topY(thB, model.neck) - 0.01;
    for (const [y, f] of [[yF, 1], [(yF + 1.5) / 2, 1], [1.53, 1], [1.565, 0], [1.53, -1], [(yB + 1.5) / 2, -1], [yB, -1]] as [number, number][]) {
      const z = f === 0 ? 0 : f * (formZ(Math.abs(x), y, f > 0) + MARGIN * 0.8);
      pts.push(new THREE.Vector3(x, f === 0 ? y + 0.004 : y, z));
    }
    const tg = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, sr, 8, false));
    if (model.neck === 'tank') tg.scale(1, 1, 1);
    group.add(new THREE.Mesh(tg, outer));
  }

  /* ---- belt + bow ---- */
  if (model.belt) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 72; i++) {
      const th = -Math.PI + (i / 72) * Math.PI * 2;
      dressPoint(th, WAIST, model, fab, rest, tmp);
      const r = Math.hypot(tmp.x, tmp.z);
      pts.push(new THREE.Vector3(tmp.x * (1 + 0.006 / r), WAIST, tmp.z * (1 + 0.006 / r)));
    }
    const bg = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, 0.012, 8, true));
    bg.scale(1, 1.6, 1);
    bg.translate(0, -WAIST * 0.6, 0);
    group.add(new THREE.Mesh(bg, outer));
    const bow = new THREE.Group();
    const th = 0.42;
    dressPoint(th, WAIST, model, fab, rest, tmp);
    bow.position.copy(tmp).multiplyScalar(1.03);
    bow.lookAt(tmp.clone().multiplyScalar(3).setY(WAIST));
    const loopG = track(new THREE.TorusGeometry(0.03, 0.009, 10, 28));
    for (const sgn of [-1, 1]) {
      const m = new THREE.Mesh(loopG, outer);
      m.position.set(sgn * 0.03, 0.004, 0.004);
      m.scale.set(1, 0.62, 1);
      m.rotation.z = sgn * 0.35;
      bow.add(m);
      const tail = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0.006), new THREE.Vector3(sgn * 0.02, -0.08, 0.02), new THREE.Vector3(sgn * 0.035, -0.2, 0.03),
      ]), 20, 0.008, 8, false));
      bow.add(new THREE.Mesh(tail, outer));
    }
    const knot = track(new THREE.SphereGeometry(0.015, 16, 12));
    bow.add(new THREE.Mesh(knot, outer));
    group.add(bow);
  }

  /* ---- buttons ---- */
  if (model.buttons) {
    const bmat = track(new THREE.MeshPhysicalMaterial({ color: '#efe8dc', roughness: 0.35, clearcoat: 0.6 }));
    const bgeo = track(new THREE.SphereGeometry(0.0085, 14, 10));
    for (let y = 0.96; y <= 1.39; y += 0.07) {
      dressPoint(0, y, model, fab, rest, tmp);
      const m = new THREE.Mesh(bgeo, bmat);
      m.position.set(0, y, tmp.z + 0.003);
      m.scale.set(1, 1, 0.45);
      group.add(m);
    }
  }

  /* ---- wooden hanger (for dresses on a rail) ---- */
  if (hanger) {
    const wd = track(new THREE.MeshStandardMaterial({ color: '#8a5a3a', roughness: 0.5 }));
    const bar = new THREE.Mesh(track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.2, 1.5, 0), new THREE.Vector3(-0.1, 1.56, 0), new THREE.Vector3(0, 1.6, 0), new THREE.Vector3(0.1, 1.56, 0), new THREE.Vector3(0.2, 1.5, 0),
    ]), 24, 0.012, 8, false)), wd);
    const steel = track(new THREE.MeshStandardMaterial({ color: '#c9c2bb', metalness: 0.9, roughness: 0.25 }));
    const hook = new THREE.Mesh(track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.6, 0), new THREE.Vector3(0, 1.68, 0), new THREE.Vector3(0, 1.74, 0.03), new THREE.Vector3(0, 1.76, 0), new THREE.Vector3(0, 1.73, -0.035),
    ]), 20, 0.004, 6, false)), steel);
    group.add(bar, hook);
  }

  if (!form) {
    return { group, update, hemR: cut.hemR, dispose: () => disposables.forEach((d) => d.dispose()) };
  }

  /* ---- dress form, pole, base ---- */
  const linenMap = track(canvasTex(256, (g, s) => {
    const r = rng(5);
    g.fillStyle = '#e8dfd0'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(120,100,80,${r() * 0.06})`; g.fillRect(r() * s, r() * s, 2, 1); }
  }, 0.08));
  const linen = track(new THREE.MeshStandardMaterial({ map: linenMap, roughness: 0.95, bumpMap: bump, bumpScale: 0.12 }));
  const fGeo = track(new THREE.BufferGeometry());
  const FC = 64, FR = 60, y0 = 0.78, y1 = 1.69;
  const fp: number[] = [], fu: number[] = [], fi: number[] = [];
  for (let j = 0; j <= FC; j++) {
    const th = -Math.PI + (2 * Math.PI * j) / FC;
    const c = Math.cos(th), s = Math.sin(th);
    for (let i = 0; i <= FR; i++) {
      const y = y0 + (y1 - y0) * (i / FR);
      const f = formAt(y);
      fp.push(f[0] * s, y, (c >= 0 ? f[1] : f[2]) * c);
      fu.push((j / FC) * 0.9, y);
    }
  }
  for (let j = 0; j < FC; j++) for (let i = 0; i < FR; i++) {
    const a = j * (FR + 1) + i, b = (j + 1) * (FR + 1) + i;
    fi.push(a, b, a + 1, b, b + 1, a + 1);
  }
  fGeo.setIndex(fi);
  fGeo.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
  fGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2));
  fGeo.computeVertexNormals();
  group.add(new THREE.Mesh(fGeo, linen));

  const wood = track(new THREE.MeshStandardMaterial({ color: '#5b3a24', roughness: 0.45 }));
  const capG = track(new THREE.CylinderGeometry(0.03, 0.044, 0.035, 32));
  const cap = new THREE.Mesh(capG, wood);
  cap.position.y = 1.705;
  const knobG = track(new THREE.SphereGeometry(0.022, 20, 16));
  const knob = new THREE.Mesh(knobG, wood);
  knob.position.y = 1.735;
  const plate = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.12, 0.012, 48)), wood);
  plate.position.y = 0.78;
  plate.scale.set(1.1, 1, 0.85);
  group.add(cap, knob, plate);

  const metal = track(new THREE.MeshStandardMaterial({ color: '#2b2a2a', metalness: 0.85, roughness: 0.28 }));
  const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.011, 0.011, 0.78, 16)), metal);
  pole.position.y = 0.39;
  const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.21, 0.025, 48)), metal);
  base.position.y = 0.0125;
  group.add(pole, base);

  return {
    group,
    update,
    hemR: cut.hemR,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export function contactShadow() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(20,12,14,0.55)');
  grd.addColorStop(0.45, 'rgba(20,12,14,0.22)');
  grd.addColorStop(1, 'rgba(20,12,14,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.001;
  return { mesh, dispose: () => { tex.dispose(); mat.dispose(); mesh.geometry.dispose(); } };
}

/* ================================================================
 *  Outerwear: open-front coat / trench / blazer that layers over
 *  the dress on the form. It never sits inside the dress skirt:
 *  below the hip it is pushed out to clear the dress underneath.
 * ================================================================ */
export function buildOuter(o: OuterModel, under: Model | null): Built {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T) => { disposables.push(x); return x; };
  const group = new THREE.Group();
  const bump = track(weave());
  bump.repeat.set(1 / 0.018, 1 / 0.018);
  const fab = { wool: { rough: 0.92, sheen: 0.6, sr: 0.7 }, gabardine: { rough: 0.7, sheen: 0.35, sr: 0.5 }, crepe: { rough: 0.8, sheen: 0.4, sr: 0.6 } }[o.fabric];
  const shell = track(new THREE.MeshPhysicalMaterial({
    color: o.color, roughness: fab.rough, sheen: fab.sheen, sheenRoughness: fab.sr,
    sheenColor: new THREE.Color(o.color).lerp(new THREE.Color('#ffffff'), 0.5), bumpMap: bump, bumpScale: 0.12, envMapIntensity: 0.8,
  }));
  const lining = track(new THREE.MeshPhysicalMaterial({ color: o.lining, roughness: 0.35, sheen: 0.4, side: THREE.BackSide }));
  const trim = track(new THREE.MeshPhysicalMaterial({ color: o.color, roughness: fab.rough, sheen: fab.sheen, bumpMap: bump, bumpScale: 0.12, side: THREE.DoubleSide }));

  const M = o.style === 'blazer' ? 0.026 : 0.034;
  const hemY = o.length;
  const yBreak = o.style === 'blazer' ? 1.13 : 1.24;
  const gap0 = o.style === 'blazer' ? 0.09 : 0.06;
  const TOP = 1.585;
  const gap = (y: number) => {
    if (y <= yBreak) return gap0 + (o.style === 'blazer' ? 0.0 : 0.05 * clamp((HIP - y) / (HIP - hemY), 0, 1));
    const t = clamp((y - yBreak) / (TOP - yBreak), 0, 1);
    return gap0 + 0.55 * Math.pow(t, 1.15);
  };
  const fabD = under ? FABRICS[under.fabric] : null;
  const rest: Dyn = { flare: 0, phase: 0 };
  const dTmp = new THREE.Vector3();
  const point = (phi: number, y: number, out: THREE.Vector3, extra = 0) => {
    const c = Math.cos(phi), s = Math.sin(phi);
    let rx: number, rz: number;
    if (y >= HIP) {
      const f = formAt(y);
      rx = f[0] + M + extra; rz = (c >= 0 ? f[1] : f[2]) + M + extra;
    } else {
      const f = formAt(HIP);
      const k = (HIP - y) * (o.style === 'trench' ? 0.2 : 0.14);
      rx = f[0] + M + k + extra; rz = (c >= 0 ? f[1] : f[2]) + M + k + extra;
    }
    out.set(rx * s, y, rz * c);
    if (under && fabD && y < HIP + 0.02 && y > CUTS[under.cut].hemY - 0.02) {
      dressPoint(phi, clamp(y, CUTS[under.cut].hemY, 2), under, fabD, rest, dTmp);
      const need = Math.hypot(dTmp.x, dTmp.z) + 0.022 + extra;
      const have = Math.hypot(out.x, out.z);
      if (have < need) out.multiplyScalar(need / have).setY(y);
    }
    return out;
  };

  // body: grid in (t around, v up); phi runs from +gap round the back to -gap
  const C = 110, R = 90;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const v = new THREE.Vector3();
  for (let j = 0; j <= C; j++) {
    const t = j / C;
    for (let i = 0; i <= R; i++) {
      const y = hemY + (TOP - hemY) * (i / R);
      const g = gap(y);
      let phi = g + t * (2 * Math.PI - 2 * g);
      if (phi > Math.PI) phi -= 2 * Math.PI;
      point(phi, y, v);
      pos.push(v.x, v.y, v.z);
      uv.push(t * 2.4, y);
    }
  }
  for (let j = 0; j < C; j++) for (let i = 0; i < R; i++) {
    const a = j * (R + 1) + i, b = (j + 1) * (R + 1) + i;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const body = track(new THREE.BufferGeometry());
  body.setIndex(idx);
  body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  body.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  body.computeVertexNormals();
  group.add(new THREE.Mesh(body, shell), new THREE.Mesh(body, lining));

  // lapels: strips folded back over the front, widest mid-way up
  for (const side of [1, -1]) {
    const lp: number[] = [], li: number[] = [];
    const N = 30;
    for (let i = 0; i <= N; i++) {
      const y = yBreak - 0.02 + (TOP - 0.03 - yBreak) * (i / N);
      const g = gap(y);
      const w = 0.3 * Math.pow(Math.sin(Math.PI * clamp((y - yBreak + 0.02) / (TOP - yBreak), 0, 1)), 0.7);
      point(side * g, y, v, 0.005); lp.push(v.x, v.y, v.z);
      point(side * (g + w), y, v, 0.012); lp.push(v.x, v.y, v.z);
    }
    for (let i = 0; i < N; i++) { const a = i * 2; li.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = track(new THREE.BufferGeometry());
    g.setIndex(li);
    g.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    g.computeVertexNormals();
    group.add(new THREE.Mesh(g, trim));
  }

  // collar band around the back of the neck
  {
    const cp: number[] = [], ci: number[] = [];
    const N = 40, g = gap(TOP - 0.01);
    for (let j = 0; j <= N; j++) {
      let phi = g + (j / N) * (2 * Math.PI - 2 * g);
      if (phi > Math.PI) phi -= 2 * Math.PI;
      const f0 = formAt(1.57), f1 = formAt(1.64);
      const c = Math.cos(phi), s = Math.sin(phi);
      const r0x = f0[0] + 0.03, r0z = (c >= 0 ? f0[1] : f0[2]) + 0.03;
      const r1x = f1[0] + 0.045, r1z = (c >= 0 ? f1[1] : f1[2]) + 0.045;
      cp.push(r0x * s, 1.565, r0z * c, r1x * s, 1.65, r1z * c);
    }
    for (let j = 0; j < N; j++) { const a = j * 2; ci.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g2 = track(new THREE.BufferGeometry());
    g2.setIndex(ci);
    g2.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
    g2.computeVertexNormals();
    group.add(new THREE.Mesh(g2, trim));
  }

  // sleeves: tapered tubes hanging from the shoulders
  const cuffY = o.style === 'blazer' ? 0.86 : 0.8;
  for (const side of [-1, 1]) {
    const sx = formAt(1.46)[0] + M;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * (sx - 0.02), 1.49, 0),
      new THREE.Vector3(side * (sx + 0.035), 1.3, 0.005),
      new THREE.Vector3(side * (sx + 0.05), 1.05, 0.025),
      new THREE.Vector3(side * (sx + 0.045), cuffY, 0.045),
    ]);
    const tg = track(new THREE.TubeGeometry(curve, 40, 1, 20, false));
    const tp = tg.attributes.position, tuv = tg.attributes.uv;
    const c = new THREE.Vector3();
    for (let i = 0; i < tp.count; i++) {
      const u = tuv.getX(i);
      curve.getPointAt(u, c);
      const r = 0.07 - 0.022 * u;
      tp.setXYZ(i, c.x + (tp.getX(i) - c.x) * r, c.y + (tp.getY(i) - c.y) * r, c.z + (tp.getZ(i) - c.z) * r);
    }
    tg.computeVertexNormals();
    group.add(new THREE.Mesh(tg, shell));
    const cuff = new THREE.Mesh(track(new THREE.CircleGeometry(0.047, 20)), lining.clone());
    (cuff.material as THREE.Material).side = THREE.DoubleSide;
    track(cuff.material as THREE.Material);
    const end = curve.getPointAt(1), dir = curve.getTangentAt(1);
    cuff.position.copy(end);
    cuff.lookAt(end.clone().add(dir));
    group.add(cuff);
  }

  // belt (trench)
  if (o.belt) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 72; i++) {
      const phi = -Math.PI + (i / 72) * Math.PI * 2;
      point(phi, WAIST, v, 0.01);
      pts.push(v.clone());
    }
    const bg = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 150, 0.012, 8, true));
    bg.scale(1, 2.1, 1); bg.translate(0, -WAIST * 1.1, 0);
    group.add(new THREE.Mesh(bg, shell));
    point(0.05, WAIST, v, 0.02);
    const buckle = new THREE.Mesh(track(new THREE.TorusGeometry(0.03, 0.006, 8, 4)), track(new THREE.MeshStandardMaterial({ color: '#b89a62', metalness: 0.9, roughness: 0.3 })));
    buckle.position.copy(v);
    buckle.lookAt(v.clone().multiplyScalar(2).setY(WAIST));
    buckle.rotateZ(Math.PI / 4);
    buckle.scale.set(1, 0.8, 1);
    group.add(buckle);
  }

  // buttons
  const btnMat = track(new THREE.MeshPhysicalMaterial({ color: o.buttonColor, roughness: 0.3, clearcoat: 0.8 }));
  const btnGeo = track(new THREE.SphereGeometry(0.013, 14, 10));
  const rows = o.style === 'blazer' ? [1.04] : o.breasted === 'double' ? [1.2, 1.05, 0.9] : [1.18, 1.02, 0.86, 0.7];
  const cols = o.breasted === 'double' ? [gap0 + 0.06, -(gap0 + 0.1)] : [-(gap0 + 0.04)];
  for (const y of rows) for (const phi of cols) {
    if (o.belt && Math.abs(y - WAIST) < 0.05) continue;
    point(phi, y, v, 0.008);
    const b = new THREE.Mesh(btnGeo, btnMat);
    b.position.copy(v);
    b.scale.set(1, 1, 0.45);
    b.lookAt(v.clone().multiplyScalar(2).setY(y));
    group.add(b);
  }

  // pocket flaps
  for (const side of [-1, 1]) {
    const y = o.style === 'blazer' ? Math.max(hemY + 0.12, 0.86) : 0.82;
    point(side * 1.05, y, v, 0.01);
    const flap = new THREE.Mesh(track(new THREE.BoxGeometry(0.15, 0.04, 0.008)), shell);
    flap.position.copy(v);
    flap.lookAt(v.clone().multiplyScalar(2).setY(y));
    group.add(flap);
  }

  return { group, update: () => {}, hemR: 0.3, dispose: () => disposables.forEach((d) => d.dispose()) };
}
