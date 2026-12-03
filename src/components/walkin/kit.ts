import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Reflector } from 'three/examples/jsm/objects/Reflector.js';

/* Shared modelling helpers for the boutique interiors. */

export type Track = <T extends { dispose: () => void }>(x: T) => T;
export type V3 = THREE.Vector3;

export const UP = new THREE.Vector3(0, 1, 0);
export const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function draw(w: number, h: number, fn: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  fn(c.getContext('2d')!);
  return c;
}

/** Per-pixel colour + height; returns a colour canvas and a tangent-space normal canvas. Heights must tile. */
export function paint(w: number, h: number, fn: (x: number, y: number, rgb: number[]) => number, strength: number) {
  const col = document.createElement('canvas'); col.width = w; col.height = h;
  const nrm = document.createElement('canvas'); nrm.width = w; nrm.height = h;
  const cg = col.getContext('2d')!, ng = nrm.getContext('2d')!;
  const ci = cg.createImageData(w, h), ni = ng.createImageData(w, h);
  const hm = new Float32Array(w * h);
  const rgb = [0, 0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    hm[i] = fn(x, y, rgb);
    ci.data[i * 4] = rgb[0]; ci.data[i * 4 + 1] = rgb[1]; ci.data[i * 4 + 2] = rgb[2]; ci.data[i * 4 + 3] = 255;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const l = hm[y * w + (x + w - 1) % w], r = hm[y * w + (x + 1) % w];
    const u = hm[((y + h - 1) % h) * w + x], d = hm[((y + 1) % h) * w + x];
    const nx = (l - r) * strength, ny = (d - u) * strength, len = Math.hypot(nx, ny, 1);
    ni.data[i * 4] = (nx / len * 0.5 + 0.5) * 255;
    ni.data[i * 4 + 1] = (ny / len * 0.5 + 0.5) * 255;
    ni.data[i * 4 + 2] = (1 / len * 0.5 + 0.5) * 255;
    ni.data[i * 4 + 3] = 255;
  }
  cg.putImageData(ci, 0, 0); ng.putImageData(ni, 0, 0);
  return [col, nrm] as const;
}

/* Each live mirror redraws the whole scene. Mirrors that can see each other would otherwise
 * trigger redraws inside redraws, so only one level is allowed (a mirror seen inside another
 * keeps its last image), and `every`/`phase` spread updates across frames. */
let reflecting = false;
let reflectFrame = 0;
export const nextReflectFrame = () => { reflectFrame++; };
export function gateReflector(r: Reflector, every = 1, phase = 0) {
  const render = r.onBeforeRender.bind(r);
  r.onBeforeRender = (...args: Parameters<typeof render>) => {
    if (reflecting || (reflectFrame + phase) % every) return;
    reflecting = true;
    try { render(...args); } finally { reflecting = false; }
  };
  return r;
}

/** Merges static meshes that share a material into one mesh per ~5 m cell, cutting thousands of
 *  draw calls to a few hundred while keeping per-area frustum culling. Only for parts that never move. */
export function bakeStatic(roots: THREE.Object3D[], track: Track) {
  const CELL = 5;
  const buckets = new Map<string, { mat: THREE.Material; order: number; geos: THREE.BufferGeometry[]; meshes: THREE.Mesh[] }>();
  const box = new THREE.Box3(), c = new THREE.Vector3();
  for (const root of roots) {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh) return;
      // ShaderMaterial also covers the live mirrors (Reflector)
      if (Array.isArray(m.material) || (m.material as THREE.Material).type === 'ShaderMaterial' || !m.visible) return;
      if (m.matrixWorld.determinant() < 0 || m.geometry.morphAttributes.position) return;
      box.setFromObject(m).getCenter(c);
      const g = m.geometry;
      const attrs = Object.keys(g.attributes).sort().join();
      const key = [m.material.uuid, attrs, !!g.index, m.renderOrder, Math.floor(c.x / CELL), Math.floor(c.z / CELL)].join('|');
      let b = buckets.get(key);
      if (!b) buckets.set(key, (b = { mat: m.material as THREE.Material, order: m.renderOrder, geos: [], meshes: [] }));
      b.geos.push(g.clone().applyMatrix4(m.matrixWorld));
      b.meshes.push(m);
    });
  }
  const scene = roots[0]?.parent;
  if (!scene) return;
  for (const b of buckets.values()) {
    if (b.meshes.length < 2) { b.geos.forEach((g) => g.dispose()); continue; }
    const geo = mergeGeometries(b.geos);
    b.geos.forEach((g) => g.dispose());
    if (!geo) continue;
    const mesh = new THREE.Mesh(track(geo), b.mat);
    mesh.renderOrder = b.order;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
    b.meshes.forEach((m) => m.removeFromParent());
  }
}

export function makeKit(scene: THREE.Scene, track: Track) {
  const toTex = (c: HTMLCanvasElement, srgb: boolean, rx = 1, ry = rx) => {
    const t = track(new THREE.CanvasTexture(c));
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    return t;
  };
  // an explicit envMap lets each material set its own reflection strength (scene.environmentIntensity is low)
  const env = scene.environment;
  const phys = (p: THREE.MeshPhysicalMaterialParameters) => track(new THREE.MeshPhysicalMaterial({ envMap: env, envMapIntensity: 0.55, ...p }));
  const rbox = (w: number, h: number, d: number, r = Math.min(w, h, d) * 0.25, seg = 2) => track(new RoundedBoxGeometry(w, h, d, seg, r));
  const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const orient = (mesh: THREE.Mesh, a: V3, b: V3) => {
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
    return mesh;
  };
  const rod = (parent: THREE.Object3D, a: V3, b: V3, r: number, m: THREE.Material, seg = 10) =>
    orient(add(parent, track(new THREE.CylinderGeometry(r, r, a.distanceTo(b), seg)), m), a, b);
  const sqbar = (parent: THREE.Object3D, a: V3, b: V3, t: number, m: THREE.Material) =>
    orient(add(parent, rbox(t, a.distanceTo(b), t, t * 0.3), m), a, b);
  const tube = (parent: THREE.Object3D, pts: V3[], r: number, m: THREE.Material, closed = false) =>
    add(parent, track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), pts.length * 4, r, 6, closed)), m);
  const lathe = (pts: [number, number][], seg = 40) => track(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg));
  const group = (x: number, y: number, z: number, ry = 0, parent: THREE.Object3D = scene) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    parent.add(g);
    return g;
  };

  const shadowTex = toTex(draw(256, 256, (g) => {
    g.shadowColor = 'rgba(12,6,8,1)'; g.shadowBlur = 36; g.shadowOffsetX = 1024;
    g.fillStyle = '#000'; g.fillRect(64 - 1024, 64, 128, 128);
  }), true);
  shadowTex.wrapS = shadowTex.wrapT = THREE.ClampToEdgeWrapping;
  const shadowGeo = track(new THREE.PlaneGeometry(1, 1));
  /** Soft blob shadow on the floor; w is the world-x size, d the world-z size. */
  const shadow = (x: number, z: number, w: number, d: number, ry = 0, opacity = 0.6, y = 0.014) => {
    const m = new THREE.Mesh(shadowGeo, track(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity, depthWrite: false })));
    m.rotation.set(-Math.PI / 2, 0, ry);
    m.scale.set(w * 2, d * 2, 1);
    m.position.set(x, y, z);
    scene.add(m);
  };

  return { toTex, phys, rbox, add, rod, sqbar, tube, lathe, group, shadow };
}
