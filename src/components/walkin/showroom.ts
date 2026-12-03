import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { draw, gateReflector, makeKit, paint, rng, UP, v, type Track, type V3 } from './kit';

/* ================================================================
 *  Right-hand showroom corner by the entrance, modelled on the shop
 *  photo: dark shoe shelf, gold glass étagère with the red vest,
 *  black & gold desk under the "FASHION STUDIO" mirror, tufted red
 *  ottomans with flip-sequin pillows, candy table, tall director's
 *  chair and a round rack of jeans.
 *  The right wall's inner face is x = 5.1. Groups turned by FACE_ROOM
 *  face the room: local +z points to -x, local +x to the shop front.
 * ================================================================ */

const FACE_ROOM = -Math.PI / 2;

export function buildShowroom(scene: THREE.Scene, track: Track, mobile: boolean) {
  const rand = rng(20261203);
  const { toTex, phys, rbox, add, rod, sqbar, tube, lathe, group, shadow } = makeKit(scene, track);

  /* ---------- textures ---------- */

  // diamond button-tufted leather: puffs between diagonal creases, a button at every crossing
  const [tuftCol, tuftNrm] = paint(512, 512, (x, y, rgb) => {
    const s = 128, half = s / (2 * Math.SQRT2);
    const mu = (((x - y) % s) + s) % s, mv = (((x + y) % s) + s) % s;
    const du = Math.min(mu, s - mu) / Math.SQRT2, dv = Math.min(mv, s - mv) / Math.SQRT2;
    const t = Math.min(1, Math.min(du, dv) / half);
    const puff = 1 - Math.pow(1 - t, 2.4);
    const bd = Math.hypot(du, dv);
    const button = bd < 7 ? 0.3 * Math.sqrt(1 - (bd / 7) ** 2) : 0;
    const grain = 0.012 * Math.sin(x * 1.9 + Math.sin(y * 0.7) * 3) * Math.sin(y * 2.3 - x * 0.4);
    const shade = button ? 0.55 + button : 0.42 + 0.58 * puff;
    rgb[0] = 160 * shade; rgb[1] = 20 * shade; rgb[2] = 34 * shade;
    return puff + button + grain;
  }, 9);

  // flip-sequin fabric: overlapping scale rows, gold and silver swirls
  const [seqCol, seqNrm] = paint(512, 512, (x, y, rgb) => {
    const sx = 16, sy = 8, R = 9.5;
    const row0 = Math.floor(y / sy);
    let best = -1, bdx = 0, bdy = 0, bcx = 0, bcy = 0;
    for (let r = row0 - 2; r <= row0 + 1; r++) {
      const cy = r * sy + sy / 2, off = ((r % 2) + 2) % 2 ? sx / 2 : 0;
      const c0 = Math.round((x - off) / sx);
      for (let c = c0 - 1; c <= c0 + 1; c++) {
        const cx = c * sx + off;
        const dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy < R * R && r > best) { best = r; bdx = dx; bdy = dy; bcx = cx; bcy = cy; }
      }
    }
    if (best < 0) { rgb[0] = 38; rgb[1] = 30; rgb[2] = 22; return 0; }
    const k = (2 * Math.PI) / 512;
    const n = Math.sin(bcx * k * 2 + 1.7 * Math.sin(bcy * k * 3)) + 0.7 * Math.sin((bcy * 2 - bcx) * k);
    const goldS = n > -0.1;
    const jitter = 0.85 + 0.3 * (((Math.sin(bcx * 12.9898 + bcy * 78.233) * 43758.5453) % 1 + 1) % 1);
    const d = Math.hypot(bdx, bdy) / R;
    const hi = Math.max(0, 1 - Math.hypot(bdx + 3, bdy + 3) / (R * 1.2));
    const sh = (0.55 + 0.35 * hi + 0.25 * hi * hi) * jitter * (d > 0.85 ? 0.6 : 1);
    if (goldS) { rgb[0] = 222 * sh; rgb[1] = 172 * sh; rgb[2] = 88 * sh; } else { rgb[0] = 206 * sh; rgb[1] = 209 * sh; rgb[2] = 216 * sh; }
    return 0.4 + 0.6 * Math.sqrt(Math.max(0, 1 - d * d));
  }, 4);

  const [weaveCol, weaveNrm] = paint(64, 64, (x, y, rgb) => {
    const h = 0.5 + 0.25 * (Math.sin((x * 2 * Math.PI) / 4) + Math.sin((y * 2 * Math.PI) / 4));
    rgb[0] = rgb[1] = rgb[2] = 200 + 55 * h;
    return h;
  }, 1.6);

  const [denimCol, denimNrm] = paint(256, 256, (x, y, rgb) => {
    const twill = ((x + y) % 6) < 3 ? 1 : 0;
    const fade = 0.85 + 0.15 * Math.sin((x * 2 * Math.PI) / 256) * Math.sin((y * 4 * Math.PI) / 256);
    const sp = 0.92 + 0.08 * Math.sin(x * 3.1 + y * 7.7) * Math.sin(y * 1.3);
    const s = fade * sp * (0.86 + 0.14 * twill);
    rgb[0] = 62 * s; rgb[1] = 88 * s; rgb[2] = 128 * s;
    return twill * 0.5;
  }, 1.2);

  const [wickerCol, wickerNrm] = paint(256, 256, (x, y, rgb) => {
    const c = 32, cell = (Math.floor(x / c) + Math.floor(y / c)) % 2;
    const f = cell ? (y % c) / c : (x % c) / c;
    const strand = Math.sin(((f * 4) % 1) * Math.PI);
    const s = 0.55 + 0.45 * strand;
    rgb[0] = 226 * s; rgb[1] = 210 * s; rgb[2] = 178 * s;
    return strand;
  }, 3);

  const sunflowerCanvas = draw(512, 512, (g) => {
    g.fillStyle = '#121012'; g.fillRect(0, 0, 512, 512);
    const flower = (cx: number, cy: number, r: number, rot: number) => {
      for (let i = 0; i < 18; i++) {
        g.save(); g.translate(cx, cy); g.rotate(rot + (i / 18) * Math.PI * 2);
        const gr = g.createLinearGradient(0, 0, 0, -r);
        gr.addColorStop(0, '#d9840a'); gr.addColorStop(0.5, '#f7b916'); gr.addColorStop(1, '#ffd84a');
        g.fillStyle = gr;
        g.beginPath(); g.ellipse(0, -r * 0.62, r * 0.17, r * 0.42, 0, 0, Math.PI * 2); g.fill();
        g.restore();
      }
      const cgr = g.createRadialGradient(cx - r * 0.1, cy - r * 0.1, 0, cx, cy, r * 0.38);
      cgr.addColorStop(0, '#6b3f1c'); cgr.addColorStop(1, '#2a160a');
      g.fillStyle = cgr; g.beginPath(); g.arc(cx, cy, r * 0.36, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,200,120,0.25)';
      for (let i = 0; i < 24; i++) { const a = i * 2.4, rr = Math.sqrt(i / 24) * r * 0.3; g.beginPath(); g.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 1.6, 0, Math.PI * 2); g.fill(); }
    };
    for (const [x, y, r] of [[90, 80, 70], [300, 60, 58], [460, 170, 66], [180, 230, 74], [60, 380, 62], [330, 330, 78], [480, 470, 52], [200, 470, 56]] as const) {
      g.fillStyle = '#2f5a24';
      g.beginPath(); g.ellipse(x + r * 0.7, y + r * 0.6, r * 0.18, r * 0.45, -0.8, 0, Math.PI * 2); g.fill();
      flower(x, y, r, x * 0.01);
    }
  });

  /* ---------- materials ---------- */
  const gold = phys({ color: '#d6ab5f', metalness: 1, roughness: 0.24, envMapIntensity: 1.3 });
  const goldSatin = phys({ color: '#c09250', metalness: 1, roughness: 0.42, envMapIntensity: 0.8 });
  const silver = phys({ color: '#dcdfe4', metalness: 1, roughness: 0.2, envMapIntensity: 1.3 });
  const lacquer = phys({ color: '#100e0f', roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.9 });
  const satinBlack = phys({ color: '#181516', roughness: 0.55 });
  const patent = phys({ color: '#0a090a', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1 });
  const velvetBlack = phys({ color: '#0d0b0d', roughness: 1, sheen: 1, sheenColor: '#6a5a66', sheenRoughness: 0.38, envMapIntensity: 0.25 });
  const velvetRed = phys({ color: '#7a0d1b', roughness: 0.95, sheen: 1, sheenColor: '#ff6478', sheenRoughness: 0.35, envMapIntensity: 0.3 });
  const glass = phys({ color: '#f3fbf8', roughness: 0.03, transparent: true, opacity: 0.16, ior: 1.5, specularIntensity: 1, envMapIntensity: 1.8, depthWrite: false, side: THREE.DoubleSide });
  const glassEdge = phys({ color: '#a8d3c4', roughness: 0.08, transparent: true, opacity: 0.5, envMapIntensity: 1.4 });
  const pearl = phys({ color: '#f4ede2', roughness: 0.22, clearcoat: 1, iridescence: 0.5, envMapIntensity: 1 });
  const leatherPlain = phys({ color: '#8f1221', roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35 });
  const leatherTufted = phys({
    map: toTex(tuftCol, true), normalMap: toTex(tuftNrm, false), normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3,
  });
  const sequin = phys({
    map: toTex(seqCol, true, 1.6), normalMap: toTex(seqNrm, false, 1.6), normalScale: new THREE.Vector2(0.9, 0.9),
    metalness: 0.95, roughness: 0.28, envMapIntensity: 1.5,
  });
  const weaveN = toTex(weaveNrm, false, 40);
  const fabric = (color: string, sheen = '#ffffff', side: THREE.Side = THREE.DoubleSide) => phys({
    color, roughness: 0.85, sheen: 0.8, sheenColor: sheen, sheenRoughness: 0.5,
    normalMap: weaveN, normalScale: new THREE.Vector2(0.35, 0.35), side, envMapIntensity: 0.3,
  });
  const canvasBlack = phys({ map: toTex(weaveCol, true, 40), color: '#1a1819', roughness: 0.9, normalMap: weaveN, normalScale: new THREE.Vector2(0.6, 0.6), side: THREE.DoubleSide });
  const denim = phys({ map: toTex(denimCol, true, 2, 4), normalMap: toTex(denimNrm, false, 2, 4), normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.92, sheen: 0.3, sheenColor: '#9fb4d6' });
  const wicker = phys({ map: toTex(wickerCol, true, 2, 1), normalMap: toTex(wickerNrm, false, 2, 1), roughness: 0.85 });
  const maroonWood = phys({ color: '#5a1820', roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const aluminium = phys({ color: '#c4c7cc', metalness: 0.9, roughness: 0.32, envMapIntensity: 1.1 });
  const cardboard = (color: string) => phys({ color, roughness: 0.85 });

  /* ---------- geometry helpers ---------- */
  /** Points along a necklace that drapes from the back of the neck to `drop` below it at the front. */
  const drape = (rx: number, rz: number, yTop: number, drop: number, from = -Math.PI / 2, to = Math.PI / 2, n = 24) => {
    const pts: V3[] = [];
    for (let i = 0; i <= n; i++) {
      const a = from + (i / n) * (to - from), c = Math.cos(a);
      pts.push(v(Math.sin(a) * rx, yTop - drop * c * c, c * rz));
    }
    return pts;
  };
  /** Open cone whose hem ripples outwards, for ruffles and flounces. */
  const ruffle = (rTop: number, rBot: number, h: number, waves: number, amp: number) => {
    const g = track(new THREE.CylinderGeometry(rTop, rBot, h, 72, 6, true));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const t = (h / 2 - y) / h, a = Math.atan2(z, x);
      const k = 1 + amp * Math.sin(a * waves) * t * t;
      p.setXYZ(i, x * k, y + Math.cos(a * waves) * amp * 0.08 * t, z * k);
    }
    g.computeVertexNormals();
    return g;
  };
  /** Maroon wooden hanger with a brass hook; garment hangs below y = -0.04. */
  const hanger = (parent: THREE.Object3D) => {
    const hook = add(parent, track(new THREE.TorusGeometry(0.022, 0.003, 8, 18, Math.PI * 1.4)), gold, 0, 0.03, 0);
    hook.rotation.z = -0.3;
    rod(parent, v(0, 0.012, 0), v(0, -0.03, 0), 0.003, gold);
    for (const s of [-1, 1]) {
      const arm = add(parent, rbox(0.22, 0.022, 0.016, 0.006), maroonWood, s * 0.1, -0.06, 0);
      arm.rotation.z = -s * 0.3;
    }
  };

  const bustBody = lathe([[0.017, 0.03], [0.018, 0.07], [0.045, 0.085], [0.075, 0.105], [0.09, 0.13], [0.092, 0.16], [0.085, 0.19], [0.06, 0.215], [0.036, 0.235], [0.03, 0.26], [0.03, 0.3], [0.033, 0.312], [0.02, 0.318], [0, 0.32]]);
  const bustBase = track(new THREE.CylinderGeometry(0.06, 0.068, 0.03, 32));
  const flowerGeo = (() => {
    const petals: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 5; k++) {
      const p = new THREE.SphereGeometry(0.0075, 8, 6);
      p.scale(1, 1.5, 0.45); p.translate(0, 0.009, 0); p.rotateZ((k / 5) * Math.PI * 2);
      petals.push(p);
    }
    const merged = mergeGeometries(petals)!;
    petals.forEach((p) => p.dispose());
    return track(merged);
  })();
  const makeBust = (parent: THREE.Object3D, x: number, y: number, z: number, kind: 'gold' | 'flowers') => {
    const b = group(x, y, z, 0, parent);
    add(b, bustBase, velvetBlack, 0, 0.015, 0);
    add(b, bustBody, velvetBlack).scale.set(1.3, 1, 0.62);
    if (kind === 'gold') {
      tube(b, drape(0.042, 0.062, 0.245, 0.075), 0.0026, gold);
      tube(b, drape(0.043, 0.052, 0.24, 0.042), 0.0022, gold);
      const coin = add(b, track(new THREE.CylinderGeometry(0.013, 0.013, 0.003, 24)), gold, 0, 0.158, 0.066);
      coin.rotation.x = Math.PI / 2 - 0.25;
      add(b, track(new THREE.OctahedronGeometry(0.008, 0)), gold, 0, 0.19, 0.056).scale.set(1, 1.3, 0.5);
    } else {
      const pts = drape(0.044, 0.066, 0.245, 0.07, -1.25, 1.25, 12);
      const fl = track(new THREE.InstancedMesh(flowerGeo, phys({ color: '#f58fae', roughness: 0.45, clearcoat: 0.6 }), pts.length));
      const ctr = track(new THREE.InstancedMesh(track(new THREE.SphereGeometry(0.004, 8, 6)), phys({ color: '#f7e6b0', roughness: 0.3 }), pts.length));
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
      pts.forEach((p, i) => {
        q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v(p.x * 0.8, 0.35, p.z).normalize());
        q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), i * 0.9));
        m.compose(p, q, s); fl.setMatrixAt(i, m);
        m.compose(p.clone().add(v(p.x * 0.05, 0.002, 0.004)), q, s); ctr.setMatrixAt(i, m);
      });
      b.add(fl, ctr);
    }
    return b;
  };

  const shoeGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0.0, 0.085);
    s.quadraticCurveTo(-0.008, 0.07, 0.004, 0.06);
    s.lineTo(0.012, 0.0); s.lineTo(0.022, 0.0); s.lineTo(0.03, 0.055);
    s.quadraticCurveTo(0.09, 0.04, 0.14, 0.004);
    s.quadraticCurveTo(0.2, 0.0, 0.225, 0.012);
    s.quadraticCurveTo(0.235, 0.032, 0.2, 0.04);
    s.quadraticCurveTo(0.15, 0.05, 0.1, 0.064);
    s.quadraticCurveTo(0.05, 0.074, 0.0, 0.085);
    const g = track(new THREE.ExtrudeGeometry(s, { depth: 0.058, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.004, bevelSegments: 3, curveSegments: 12 }));
    g.translate(-0.11, 0.004, -0.029);
    g.rotateY(-Math.PI / 2);
    return g;
  })();
  const shoePair = (parent: THREE.Object3D, x: number, y: number, z: number, ry = 0) => {
    const p = group(x, y, z, ry, parent);
    add(p, shoeGeo, patent, -0.042, 0, 0);
    add(p, shoeGeo, patent, 0.042, 0, 0.012);
    for (const sx of [-0.042, 0.042]) {
      const strap = add(p, track(new THREE.TorusGeometry(0.035, 0.0035, 6, 20, Math.PI)), patent, sx, 0.072, -0.07 + (sx > 0 ? 0.012 : 0));
      strap.rotation.y = Math.PI / 2;
    }
  };

  const garmentTop = (profile: [number, number][], m: THREE.Material, depth = 0.42) => {
    const mesh = new THREE.Mesh(lathe(profile, 36), m);
    mesh.scale.z = depth;
    return mesh;
  };

  /* ---------- 1) dark shelving unit at the front right ---------- */
  {
    const sh = group(4.78, 0, -2.05, FACE_ROOM);
    for (const dx of [-0.37, 0.37]) add(sh, rbox(0.03, 2.12, 0.38, 0.006), satinBlack, dx, 1.06, 0);
    for (const sy of [0.06, 0.56, 1.06, 1.56, 2.06]) add(sh, rbox(0.74, 0.03, 0.37, 0.006), satinBlack, 0, sy, 0);
    add(sh, rbox(0.74, 2.1, 0.012, 0.004), satinBlack, 0, 1.05, -0.185);
    // bottom: lidded shoe boxes and a white gift box
    for (const [bx, by, col, lid] of [
      [-0.18, 0.075, '#e3d6c3', '#d4c4ad'], [-0.18, 0.19, '#efe9df', '#e2dacb'],
      [0.16, 0.075, '#f2efea', '#e7e2da'], [0.16, 0.18, '#d9c9b3', '#cbb89f'],
    ] as const) {
      add(sh, rbox(0.27, 0.1, 0.2, 0.004), cardboard(col), bx, by + 0.05, 0.04);
      add(sh, rbox(0.282, 0.03, 0.212, 0.004), cardboard(lid), bx, by + 0.1, 0.04);
    }
    // 2nd shelf: two pairs of black patent heels
    shoePair(sh, -0.17, 0.575, 0.02, 0.15);
    shoePair(sh, 0.17, 0.575, 0.02, -0.1);
    // 3rd shelf: two black velvet busts with layered gold chains
    makeBust(sh, -0.17, 1.075, 0.02, 'gold');
    makeBust(sh, 0.17, 1.075, 0.02, 'gold');
    // 4th shelf: lipstick tray + red lidded box
    add(sh, rbox(0.3, 0.035, 0.12, 0.008), phys({ color: '#e7a7b4', roughness: 0.35, clearcoat: 0.6 }), -0.14, 1.593, 0.06);
    const lipShades = ['#a3152a', '#c25b62', '#8c1f33', '#d47c78', '#b03045', '#7a1a2a'];
    lipShades.forEach((c, i) => {
      const lx = -0.26 + i * 0.048;
      add(sh, track(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 16)), gold, lx, 1.635, 0.06);
      const bullet = add(sh, track(new THREE.CylinderGeometry(0.0075, 0.009, 0.026, 16)), phys({ color: c, roughness: 0.3, clearcoat: 0.8 }), lx, 1.672, 0.06);
      bullet.rotation.x = 0.12;
    });
    add(sh, rbox(0.24, 0.07, 0.18, 0.006), phys({ color: '#8d1420', roughness: 0.4, clearcoat: 0.5 }), 0.17, 1.61, 0.03);
    add(sh, rbox(0.25, 0.022, 0.19, 0.006), phys({ color: '#7d101b', roughness: 0.4, clearcoat: 0.5 }), 0.17, 1.65, 0.03);
    // top: two pairs of sunglasses on a black riser
    add(sh, rbox(0.34, 0.06, 0.16, 0.01), satinBlack, 0, 2.105, 0.02);
    const lens = phys({ color: '#2a1c16', roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.82, envMapIntensity: 1.5 });
    for (const [gx, gy, tilt] of [[-0.08, 2.17, -0.25], [0.09, 2.16, -0.2]] as const) {
      const sg = group(gx, gy, 0.05, 0, sh);
      sg.rotation.x = tilt;
      for (const lx of [-0.034, 0.034]) {
        add(sg, track(new THREE.TorusGeometry(0.026, 0.0032, 8, 28)), gold, lx, 0, 0);
        add(sg, track(new THREE.CircleGeometry(0.026, 28)), lens, lx, 0, -0.001);
      }
      const bridge = add(sg, track(new THREE.TorusGeometry(0.009, 0.0025, 6, 12, Math.PI)), gold, 0, 0.008, 0);
      bridge.rotation.z = 0;
      for (const s of [-1, 1]) rod(sg, v(s * 0.06, 0.004, -0.002), v(s * 0.052, 0.0, -0.1), 0.0022, gold);
    }
    shadow(4.78, -2.05, 0.42, 0.8);
  }

  /* ---------- 2) gold étagère with glass shelves ---------- */
  {
    const gs = group(4.58, 0, -3.15, FACE_ROOM);
    const W = 0.72, D = 0.38, H = 2.16;
    for (const dx of [-W / 2, W / 2]) for (const dz of [-D / 2, D / 2]) add(gs, rbox(0.022, H, 0.022, 0.006), gold, dx, H / 2, dz);
    for (const sy of [0.08, 0.62, 1.15, 1.66, 2.14]) {
      add(gs, rbox(W - 0.01, 0.012, D - 0.01, 0.004), glass, 0, sy, 0);
      add(gs, rbox(W - 0.012, 0.004, 0.006, 0.002), glassEdge, 0, sy, D / 2 - 0.008);
      for (const dz of [-D / 2, D / 2]) add(gs, rbox(W, 0.016, 0.014, 0.004), gold, 0, sy - 0.012, dz);
      for (const dx of [-W / 2, W / 2]) add(gs, rbox(0.014, 0.016, D, 0.004), gold, dx, sy - 0.012, 0);
    }
    // top shelf: red velvet T-bar with silver, gold and pearl bracelets
    const tb = 1.666;
    add(gs, track(new THREE.CylinderGeometry(0.07, 0.076, 0.022, 40)), velvetRed, 0, tb + 0.011, 0).scale.set(1.9, 1, 1);
    add(gs, track(new THREE.CylinderGeometry(0.011, 0.014, 0.17, 16)), velvetRed, 0, tb + 0.1, 0);
    const bar = add(gs, track(new THREE.CapsuleGeometry(0.034, 0.3, 8, 24)), velvetRed, 0, tb + 0.22, 0);
    bar.rotation.z = Math.PI / 2;
    for (let i = 0; i < 7; i++) {
      const bx = -0.15 + i * 0.05, by = tb + 0.212;
      if (i % 3 === 1) {
        const n = 22;
        const beads = track(new THREE.InstancedMesh(track(new THREE.SphereGeometry(0.0068, 10, 8)), pearl, n));
        const m = new THREE.Matrix4();
        for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; m.makeTranslation(bx, by + Math.sin(a) * 0.043, Math.cos(a) * 0.043); beads.setMatrixAt(k, m); }
        gs.add(beads);
      } else {
        const br = add(gs, track(new THREE.TorusGeometry(0.043, i % 3 ? 0.0045 : 0.0065, 10, 40)), i % 3 ? silver : gold, bx, by, 0);
        br.rotation.y = Math.PI / 2;
      }
    }
    // 2nd shelf: velvet bust with pink floral necklace + "$5" chalk easel
    makeBust(gs, 0.08, 1.156, 0, 'flowers');
    const priceTex = toTex(draw(160, 200, (g) => {
      g.fillStyle = '#1c1b1d'; g.fillRect(0, 0, 160, 200);
      g.strokeStyle = '#c9a46b'; g.lineWidth = 8; g.strokeRect(6, 6, 148, 188);
      g.fillStyle = '#f6ecdd'; g.font = '700 78px "Bodoni Moda", Georgia, serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$5', 80, 104);
    }), true);
    const easel = group(-0.2, 1.156, 0.04, 0.3, gs);
    const sign = add(easel, track(new THREE.PlaneGeometry(0.12, 0.15)), track(new THREE.MeshStandardMaterial({ map: priceTex, roughness: 0.8 })), 0, 0.085, 0.004);
    sign.rotation.x = -0.2;
    add(easel, rbox(0.13, 0.16, 0.008, 0.003), gold, 0, 0.085, -0.002).rotation.x = -0.2;
    rod(easel, v(0, 0.15, -0.02), v(0, 0, -0.07), 0.003, gold);
    // 3rd shelf: open black jewellery box, glass lid, velvet tray and chains
    const jb = group(0, 0.628, 0.02, 0, gs);
    add(jb, rbox(0.32, 0.09, 0.22, 0.01), patent, 0, 0.045, 0);
    add(jb, rbox(0.3, 0.012, 0.2, 0.004), phys({ color: '#d8cfc6', roughness: 1, sheen: 1, sheenColor: '#ffffff', sheenRoughness: 0.5 }), 0, 0.086, 0);
    const lid = group(0, 0.09, -0.11, 0, jb);
    lid.rotation.x = -(Math.PI / 2 + 0.25);
    add(lid, rbox(0.32, 0.016, 0.22, 0.006), patent, 0, 0, 0.11);
    add(lid, track(new THREE.PlaneGeometry(0.27, 0.17)), glass, 0, 0.009, 0.11).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const cx = -0.1 + i * 0.065;
      tube(jb, [v(cx - 0.02, 0.094, -0.08), v(cx - 0.024, 0.094, 0.0), v(cx, 0.094, 0.06), v(cx + 0.024, 0.094, 0.0), v(cx + 0.02, 0.094, -0.08)], 0.0018, i % 2 ? silver : gold);
      add(jb, track(new THREE.SphereGeometry(0.008, 12, 10)), i % 2 ? pearl : phys({ color: '#d62f58', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.8 }), cx, 0.098, 0.064);
    }
    // bottom: pink cosmetics tray with nail polish + brush set
    add(gs, rbox(0.2, 0.035, 0.18, 0.008), phys({ color: '#ea86a4', roughness: 0.35, clearcoat: 0.7 }), -0.1, 0.104, 0.05);
    const polish = ['#9d1328', '#e7a3b0', '#c23b56', '#f1c6cc', '#7d1a2e', '#d46479'];
    polish.forEach((c, i) => {
      const px = -0.16 + (i % 3) * 0.06, pz = 0.01 + Math.floor(i / 3) * 0.07;
      add(gs, rbox(0.032, 0.045, 0.032, 0.008), phys({ color: c, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.9 }), px, 0.147, pz);
      add(gs, track(new THREE.CylinderGeometry(0.008, 0.009, 0.04, 14)), patent, px, 0.19, pz);
    });
    add(gs, rbox(0.24, 0.03, 0.17, 0.006), phys({ color: '#f5e9ee', roughness: 0.5 }), 0.15, 0.103, 0.05);
    for (let i = 0; i < 5; i++) {
      const brush = group(0.07 + i * 0.04, 0.125, 0.05, (i - 2) * 0.06, gs);
      add(brush, track(new THREE.CylinderGeometry(0.0055, 0.0045, 0.11, 10)), patent, 0, 0, -0.02).rotation.x = Math.PI / 2;
      add(brush, track(new THREE.CylinderGeometry(0.0065, 0.0055, 0.03, 10)), gold, 0, 0, 0.05).rotation.x = Math.PI / 2;
      add(brush, track(new THREE.SphereGeometry(0.009, 10, 8)), phys({ color: '#3a2a22', roughness: 1 }), 0, 0, 0.074).scale.set(1, 0.7, 1.4);
    }
    // black strappy gladiator sandal stood on the bottom shelf
    const glad = group(-0.29, 0.086, 0.05, 0.2, gs);
    add(glad, rbox(0.075, 0.012, 0.23, 0.005), phys({ color: '#d1ab84', roughness: 0.7 }), 0, 0.006, 0);
    for (let k = 0; k < 7; k++) {
      const strap = add(glad, track(new THREE.TorusGeometry(0.04 - k * 0.002, 0.0035, 6, 20)), patent, 0, 0.06 + k * 0.05, -0.07);
      strap.rotation.x = Math.PI / 2;
      strap.scale.set(1, 0.8, 1);
    }
    for (const s of [-1, 1]) rod(glad, v(s * 0.03, 0.01, 0.06), v(s * 0.035, 0.37, -0.07), 0.003, patent);
    shadow(4.58, -3.15, 0.42, 0.8);
  }

  /* ---------- red vest over a white tiered-ruffle blouse, hung off the étagère ---------- */
  {
    const outfit = group(4.3, 1.68, -2.66, FACE_ROOM + 0.25);
    hanger(outfit);
    const white = fabric('#f7f4ef');
    const red = phys({ color: '#b0182a', roughness: 0.62, sheen: 1, sheenColor: '#ff7a88', sheenRoughness: 0.45, normalMap: weaveN, normalScale: new THREE.Vector2(0.3, 0.3), side: THREE.DoubleSide });
    const blouse = garmentTop([[0.19, -0.74], [0.172, -0.6], [0.16, -0.44], [0.168, -0.22], [0.165, -0.1], [0.13, -0.05], [0.055, -0.04]], white, 0.45);
    outfit.add(blouse);
    const vest = garmentTop([[0.178, -0.6], [0.16, -0.46], [0.152, -0.34], [0.168, -0.2], [0.17, -0.1], [0.14, -0.055], [0.07, -0.045]], red, 0.47);
    outfit.add(vest);
    for (const s of [-1, 1]) {
      // V-neck lapel edges and button placket
      rod(outfit, v(s * 0.05, -0.06, 0.085), v(s * 0.008, -0.3, 0.083), 0.006, red);
    }
    for (let k = 0; k < 3; k++) add(outfit, track(new THREE.SphereGeometry(0.007, 10, 8)), gold, 0, -0.34 - k * 0.07, 0.074);
    for (const s of [-1, 1]) {
      const sl = group(s * 0.175, -0.1, 0, 0, outfit);
      sl.rotation.z = s * 0.14;
      add(sl, track(new THREE.CylinderGeometry(0.034, 0.042, 0.3, 18, 1, true)), white, 0, -0.15, 0).scale.z = 0.8;
      for (let r = 0; r < 4; r++) {
        const tier = add(sl, ruffle(0.038 + r * 0.004, 0.066 + r * 0.008, 0.11, 8 + r, 0.18), white, s * r * 0.003, -0.2 - r * 0.1, 0);
        tier.scale.z = 0.75;
      }
    }
  }

  /* ---------- sunflower print tote hanging behind the étagère ---------- */
  {
    const bag = group(5.03, 1.66, -2.66, FACE_ROOM);
    const g = track(new THREE.BoxGeometry(0.44, 0.38, 0.09, 12, 12, 3));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const fx = 1 - (x / 0.22) ** 2, fy = 1 - ((y + 0.19) / 0.38) ** 2 * 0.2;
      p.setXYZ(i, x * (1 + 0.06 * (0.19 - y) / 0.38), y, z * (0.35 + 0.65 * Math.sqrt(Math.max(0, fx * fy))));
    }
    g.computeVertexNormals();
    const bagMat = phys({ map: toTex(sunflowerCanvas, true), roughness: 0.75, sheen: 0.4, sheenColor: '#ffffff', normalMap: weaveN, normalScale: new THREE.Vector2(0.4, 0.4) });
    add(bag, g, bagMat, 0, 0, 0.02);
    for (const s of [-1, 1]) {
      const handle = add(bag, track(new THREE.TorusGeometry(0.08, 0.009, 8, 24, Math.PI)), satinBlack, s * 0.1, 0.19, 0.02);
      handle.scale.y = 1.5;
    }
    add(bag, track(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 10)), gold, 0, 0.42, -0.02).rotation.x = Math.PI / 2;
  }

  /* ---------- 3) black lacquer & gold reception desk ---------- */
  {
    const dk = group(4.55, 0, -4.95, FACE_ROOM);
    const L = 1.86, D = 0.66, top = 0.955;
    add(dk, rbox(L, 0.035, D + 0.02, 0.01), lacquer, 0, top - 0.017, 0);
    add(dk, rbox(L + 0.012, 0.014, D + 0.032, 0.005), gold, 0, top - 0.04, 0);
    for (const dx of [-L / 2 + 0.03, L / 2 - 0.03]) for (const dz of [-D / 2 + 0.03, D / 2 - 0.03]) {
      sqbar(dk, v(dx, 0, dz), v(dx, top - 0.045, dz), 0.032, gold);
    }
    for (const dz of [-D / 2 + 0.03, D / 2 - 0.03]) sqbar(dk, v(-L / 2 + 0.03, 0.05, dz), v(L / 2 - 0.03, 0.05, dz), 0.024, gold);
    // front: three black lacquer panels with inset gold frames
    add(dk, rbox(L - 0.08, 0.8, 0.02, 0.005), lacquer, 0, 0.5, D / 2 - 0.02);
    for (const px of [-0.6, 0, 0.6]) {
      const pw = 0.5, ph = 0.62, py = 0.5, pz = D / 2 - 0.006;
      sqbar(dk, v(px - pw / 2, py - ph / 2, pz), v(px - pw / 2, py + ph / 2, pz), 0.012, goldSatin);
      sqbar(dk, v(px + pw / 2, py - ph / 2, pz), v(px + pw / 2, py + ph / 2, pz), 0.012, goldSatin);
      sqbar(dk, v(px - pw / 2, py + ph / 2, pz), v(px + pw / 2, py + ph / 2, pz), 0.012, goldSatin);
      sqbar(dk, v(px - pw / 2, py - ph / 2, pz), v(px + pw / 2, py - ph / 2, pz), 0.012, goldSatin);
    }
    for (const dx of [-L / 2 + 0.03, L / 2 - 0.03]) {
      add(dk, rbox(0.02, 0.8, D - 0.08, 0.005), lacquer, dx, 0.5, 0);
      const ox = dx + Math.sign(dx) * 0.016;
      sqbar(dk, v(ox, 0.08, D / 2 - 0.05), v(ox, top - 0.06, -D / 2 + 0.05), 0.014, gold);
    }
    // closed silver laptop
    const lap = group(-0.42, top + 0.001, 0.02, 0.12, dk);
    add(lap, rbox(0.34, 0.016, 0.235, 0.006), aluminium, 0, 0.008, 0);
    add(lap, track(new THREE.CircleGeometry(0.016, 24)), phys({ color: '#eceef1', metalness: 1, roughness: 0.08, envMapIntensity: 1.6 }), 0, 0.0165, 0).rotation.x = -Math.PI / 2;
    // black velvet necklace easel with gold chains
    const easel = group(0.15, top, -0.12, -0.1, dk);
    const board = add(easel, rbox(0.2, 0.3, 0.025, 0.01), velvetBlack, 0, 0.15, 0);
    board.rotation.x = -0.22;
    for (let i = 0; i < 3; i++) {
      const chain = group(0, 0.15, 0.02, 0, easel);
      chain.rotation.x = -0.22;
      tube(chain, drape(0.05 + i * 0.012, 0.004, 0.1, 0.09 + i * 0.03, -Math.PI / 2, Math.PI / 2, 16).map((p) => v(p.x, p.y, 0.003)), 0.0022, i === 1 ? silver : gold);
      add(chain, track(new THREE.OctahedronGeometry(0.009 + i * 0.002, 0)), i === 1 ? pearl : gold, 0, 0.1 - (0.09 + i * 0.03) - 0.008, 0.006);
    }
    // black wire earring tower with carded earrings
    const tower = group(0.62, top, -0.05, 0, dk);
    rod(tower, v(0, 0, 0), v(0, 0.42, 0), 0.006, patent);
    add(tower, track(new THREE.CylinderGeometry(0.07, 0.08, 0.015, 32)), patent, 0, 0.008, 0);
    const cardMat = track(new THREE.MeshStandardMaterial({ color: '#f4efe8', roughness: 0.8, side: THREE.DoubleSide }));
    const cardGeo = track(new THREE.PlaneGeometry(0.03, 0.042));
    const ringYs = [0.14, 0.26, 0.38];
    const cards = track(new THREE.InstancedMesh(cardGeo, cardMat, ringYs.length * 9));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
    let ci = 0;
    ringYs.forEach((ry, k) => {
      const rr = 0.085 - k * 0.012;
      add(tower, track(new THREE.TorusGeometry(rr, 0.0025, 6, 40)), patent, 0, ry, 0).rotation.x = Math.PI / 2;
      for (let j = 0; j < 9; j++) {
        const a = (j / 9) * Math.PI * 2 + k * 0.3;
        q.setFromAxisAngle(UP, -a + Math.PI / 2);
        m.compose(v(Math.cos(a) * rr, ry - 0.024, Math.sin(a) * rr), q, s);
        cards.setMatrixAt(ci, m);
        cards.setColorAt(ci++, new THREE.Color(['#f4efe8', '#f2c6cf', '#1c1a1b', '#e9dfc9'][(j + k) % 4]));
      }
    });
    tower.add(cards);
    // perfume bottles and a ring tray
    for (const [px, pz, h, liquid] of [[0.38, 0.12, 0.11, '#f2c1b5'], [0.45, 0.16, 0.085, '#e8d6a8']] as const) {
      add(dk, rbox(0.06, h, 0.045, 0.01), phys({ color: liquid, roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.7, envMapIntensity: 1.4 }), px, top + h / 2, pz);
      add(dk, track(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 20)), gold, px, top + h + 0.015, pz);
    }
    add(dk, rbox(0.2, 0.028, 0.12, 0.008), velvetBlack, -0.02, top + 0.014, 0.18);
    for (let i = 0; i < 6; i++) {
      const ring = add(dk, track(new THREE.TorusGeometry(0.009, 0.0028, 8, 20)), i % 2 ? silver : gold, -0.09 + (i % 3) * 0.07, top + 0.032, 0.155 + Math.floor(i / 3) * 0.05);
      ring.rotation.x = Math.PI / 2 - 0.5;
    }
    shadow(4.55, -4.95, 0.8, 2.0);
  }

  /* ---------- 4) gold-framed "FASHION STUDIO" mirror above the desk ---------- */
  {
    const mw = 1.84, mh = 0.94, mx = 5.065, my = 2.35, mz = -4.95;
    const mirror = gateReflector(track(new Reflector(track(new THREE.PlaneGeometry(mw, mh)), {
      clipBias: 0.003,
      textureWidth: mobile ? 256 : 1024,
      textureHeight: mobile ? 128 : 512,
      color: 0xd9d5d0,
    })), mobile ? 2 : 1);
    mirror.rotation.y = FACE_ROOM;
    mirror.position.set(mx, my, mz);
    scene.add(mirror);
    const fr = group(mx, my, mz, FACE_ROOM);
    const t = 0.045;
    add(fr, rbox(mw + 2 * t, t, 0.03, 0.01), gold, 0, mh / 2 + t / 2, 0.005);
    add(fr, rbox(mw + 2 * t, t, 0.03, 0.01), gold, 0, -mh / 2 - t / 2, 0.005);
    add(fr, rbox(t, mh, 0.03, 0.01), gold, -mw / 2 - t / 2, 0, 0.005);
    add(fr, rbox(t, mh, 0.03, 0.01), gold, mw / 2 + t / 2, 0, 0.005);
    const label = toTex(draw(2048, 1024, (g) => {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 108px Manrope, "Helvetica Neue", Arial, sans-serif';
      const text = 'FASHION STUDIO', spacing = 16;
      const widths = [...text].map((ch) => g.measureText(ch).width);
      let x = 1024 - (widths.reduce((a, b) => a + b, 0) + spacing * (text.length - 1)) / 2;
      const gr = g.createLinearGradient(0, 700, 0, 840);
      gr.addColorStop(0, '#fbe6ad'); gr.addColorStop(0.45, '#d2a253'); gr.addColorStop(0.55, '#b38338'); gr.addColorStop(1, '#efcf83');
      g.shadowColor = 'rgba(30,18,4,0.5)'; g.shadowBlur = 6; g.shadowOffsetY = 5;
      g.fillStyle = gr;
      [...text].forEach((ch, i) => { g.fillText(ch, x + widths[i] / 2, 770); x += widths[i] + spacing; });
    }), true);
    label.wrapS = label.wrapT = THREE.ClampToEdgeWrapping;
    add(fr, track(new THREE.PlaneGeometry(mw, mh)), phys({ map: label, transparent: true, depthWrite: false, metalness: 0.7, roughness: 0.3, envMapIntensity: 1.4, emissive: '#ffffff', emissiveMap: label, emissiveIntensity: 0.25 }), 0, 0, 0.004);
  }

  /* ---------- 5) tufted red leather ottomans with flip-sequin pillows ---------- */
  {
    const pillowGeo = (() => {
      const g = track(new THREE.BoxGeometry(1, 1, 1, 24, 24, 4));
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const fx = 1 - (2 * x) ** 2, fy = 1 - (2 * y) ** 2;
        const puff = Math.pow(Math.max(0, fx * fy), 0.45);
        const pinch = 1 - 0.08 * (2 * y) ** 2 * (2 * x) ** 2;
        p.setXYZ(i, x * 0.42 * pinch, y * 0.42 * (1 - 0.08 * (2 * x) ** 2), z * 0.15 * (0.1 + 0.9 * puff));
      }
      g.computeVertexNormals();
      return g;
    })();
    const legGeo = track(new THREE.CylinderGeometry(0.016, 0.012, 0.04, 12));
    const piping = phys({ color: '#6e0c18', roughness: 0.4, clearcoat: 0.5 });
    [-4.55, -5.35].forEach((oz, i) => {
      const ot = group(3.75, 0, oz, FACE_ROOM + (i ? 0.04 : -0.03));
      for (const lx of [-0.24, 0.24]) for (const lz of [-0.24, 0.24]) add(ot, legGeo, satinBlack, lx, 0.02, lz);
      add(ot, rbox(0.56, 0.3, 0.56, 0.05, 4), leatherPlain, 0, 0.19, 0);
      add(ot, rbox(0.574, 0.02, 0.574, 0.01, 2), piping, 0, 0.34, 0);
      add(ot, rbox(0.57, 0.08, 0.57, 0.035, 4), leatherTufted, 0, 0.375, 0);
      const pil = group(0.02 * (i ? 1 : -1), 0.6, -0.13, i ? -0.12 : 0.1, ot);
      const pm = add(pil, pillowGeo, sequin);
      pm.rotation.x = -0.32;
      pm.rotation.z = i ? 0.05 : -0.04;
      shadow(3.75, oz, 0.6, 0.6, 0, 0.7);
    });
  }

  /* ---------- 6) round gold side table with a glass bowl of wrapped candies ---------- */
  {
    const tb = group(3.65, 0, -3.85);
    add(tb, lathe([[0, 0], [0.17, 0], [0.175, 0.008], [0.165, 0.018], [0.06, 0.03], [0.024, 0.06], [0.02, 0.2], [0.026, 0.32], [0.02, 0.42], [0.05, 0.445], [0.24, 0.452], [0.248, 0.462], [0.244, 0.475], [0, 0.475]], 64), goldSatin);
    const bowl = group(0, 0.476, 0, 0, tb);
    add(bowl, lathe([[0, 0], [0.07, 0], [0.076, 0.006], [0.1, 0.03], [0.14, 0.07], [0.175, 0.11], [0.19, 0.135], [0.186, 0.139], [0.17, 0.113], [0.135, 0.075], [0.095, 0.037], [0.07, 0.021], [0, 0.021]], 64), glass);
    add(bowl, track(new THREE.TorusGeometry(0.188, 0.003, 8, 64)), glassEdge, 0, 0.137, 0).rotation.x = Math.PI / 2;
    const parts = [new THREE.CapsuleGeometry(0.014, 0.022, 4, 12), new THREE.ConeGeometry(0.014, 0.018, 12), new THREE.ConeGeometry(0.014, 0.018, 12)];
    parts[0].rotateZ(Math.PI / 2);
    parts[1].rotateZ(Math.PI / 2); parts[1].translate(0.031, 0, 0);
    parts[2].rotateZ(-Math.PI / 2); parts[2].translate(-0.031, 0, 0);
    const candyGeo = track(mergeGeometries(parts)!);
    parts.forEach((p) => p.dispose());
    const n = mobile ? 32 : 52;
    const candies = track(new THREE.InstancedMesh(candyGeo, phys({ color: '#ffffff', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1 }), n));
    const palette = ['#ff7a1a', '#ffd23f', '#ffffff', '#ff5c8a', '#9be15d', '#e8202f', '#ffb3c7', '#f7f1d8'];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < n; i++) {
      const y = 0.035 + rand() * 0.11;
      const inner = 0.07 + Math.max(0, y - 0.021) * 0.98 - 0.03;
      const r = Math.sqrt(rand()) * Math.min(inner, 0.15 - (y - 0.035) * 0.6);
      const a = rand() * Math.PI * 2;
      e.set((rand() - 0.5) * 1.2, rand() * Math.PI * 2, (rand() - 0.5) * 0.8);
      q.setFromEuler(e);
      m.compose(v(Math.cos(a) * r, y, Math.sin(a) * r), q, s);
      candies.setMatrixAt(i, m);
      candies.setColorAt(i, new THREE.Color(palette[i % palette.length]));
    }
    bowl.add(candies);
    shadow(3.65, -3.85, 0.42, 0.42, 0, 0.55);
  }

  /* ---------- 7) tall black director's chair with a woven basket ---------- */
  {
    const ch = group(3.65, 0, -6.15, -Math.PI / 2.5);
    const frame = satinBlack;
    for (const s of [-1, 1]) {
      const x = s * 0.25;
      sqbar(ch, v(x, 0, 0.27), v(x, 1.0, 0.21), 0.032, frame);
      sqbar(ch, v(x, 0, -0.27), v(x, 1.38, -0.21), 0.032, frame);
      sqbar(ch, v(x, 0.74, 0.23), v(x, 0.74, -0.23), 0.03, frame);
      add(ch, rbox(0.055, 0.03, 0.52, 0.01), frame, x, 1.0, 0.0);
      sqbar(ch, v(x, 0.3, 0.25), v(x, 0.3, -0.25), 0.022, frame);
    }
    for (const z of [0.25, -0.25]) {
      sqbar(ch, v(-0.25, 0.06, z + Math.sign(z) * 0.015), v(0.25, 0.72, z), 0.024, frame);
      sqbar(ch, v(0.25, 0.06, z + Math.sign(z) * 0.015), v(-0.25, 0.72, z), 0.024, frame);
    }
    sqbar(ch, v(-0.25, 0.34, 0.262), v(0.25, 0.34, 0.262), 0.03, frame);
    const seatG = track(new THREE.PlaneGeometry(0.5, 0.46, 16, 8));
    const sp = seatG.attributes.position;
    for (let i = 0; i < sp.count; i++) sp.setZ(i, -0.03 * (1 - (sp.getX(i) / 0.25) ** 2));
    seatG.computeVertexNormals();
    const seat = add(ch, seatG, canvasBlack, 0, 0.755, 0);
    seat.rotation.x = -Math.PI / 2;
    const backG = track(new THREE.PlaneGeometry(0.52, 0.26, 16, 4));
    const bp = backG.attributes.position;
    for (let i = 0; i < bp.count; i++) bp.setZ(i, -0.025 * (1 - (bp.getX(i) / 0.26) ** 2));
    backG.computeVertexNormals();
    add(ch, backG, canvasBlack, 0, 1.22, -0.215);
    const basket = group(0.02, 0.76, 0.02, 0.15, ch);
    add(basket, rbox(0.38, 0.15, 0.27, 0.02), wicker, 0, 0.075, 0);
    add(basket, rbox(0.35, 0.01, 0.24, 0.004), phys({ color: '#6b5a45', roughness: 1 }), 0, 0.146, 0);
    for (const s of [-1, 1]) add(basket, track(new THREE.TorusGeometry(0.035, 0.007, 8, 20, Math.PI)), wicker, s * 0.19, 0.15, 0).rotation.y = Math.PI / 2;
    shadow(3.65, -6.15, 0.6, 0.6, Math.PI / 2.5, 0.55);
  }

  /* ---------- 8) round gold rack of jeans and tops ---------- */
  {
    const rx = 4.0, rz = -7.15;
    const rack = group(rx, 0, rz);
    add(rack, track(new THREE.TorusGeometry(0.45, 0.014, 12, 64)), gold, 0, 1.45, 0).rotation.x = Math.PI / 2;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      rod(rack, v(0, 1.38, 0), v(Math.cos(a) * 0.45, 1.45, Math.sin(a) * 0.45), 0.008, gold);
    }
    rod(rack, v(0, 0.02, 0), v(0, 1.5, 0), 0.02, gold);
    add(rack, lathe([[0, 0], [0.34, 0], [0.35, 0.01], [0.33, 0.025], [0.05, 0.04], [0, 0.04]], 48), goldSatin);
    add(rack, rbox(0.4, 0.03, 0.26, 0.008), phys({ color: '#f4eee7', roughness: 0.5 }), 0, 1.53, 0).rotation.x = 0.2;
    const tops = ['#d14353', '#f0e8df', '#252324', '#b5a28c', '#e9a4b3'];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const item = group(rx + Math.cos(a) * 0.45, 1.46, rz + Math.sin(a) * 0.45, -a + Math.PI / 2);
      hanger(item);
      if (i % 3 === 0) {
        const c = tops[(i / 3) % tops.length];
        item.add(garmentTop([[0.16, -0.66], [0.148, -0.4], [0.155, -0.2], [0.16, -0.1], [0.12, -0.055], [0.05, -0.045]], fabric(c), 0.3));
        for (const s of [-1, 1]) {
          const slv = add(item, track(new THREE.CylinderGeometry(0.045, 0.055, 0.2, 14, 1, true)), fabric(c), s * 0.17, -0.18, 0);
          slv.rotation.z = s * 0.35;
          slv.scale.z = 0.6;
        }
      } else {
        const jm = track(denim.clone());
        jm.color.setScalar(0.62 + (i % 4) * 0.14);
        add(item, rbox(0.23, 0.05, 0.05, 0.012), jm, 0, -0.09, 0);
        add(item, rbox(0.24, 0.2, 0.06, 0.02), jm, 0, -0.21, 0);
        for (const lx of [-0.058, 0.058]) {
          const leg = add(item, track(new THREE.CylinderGeometry(0.058, 0.046, 0.78, 16)), jm, lx, -0.68, 0);
          leg.scale.z = 0.55;
        }
        add(item, rbox(0.03, 0.03, 0.054, 0.004), aluminium, 0, -0.06, 0);
      }
    }
    shadow(rx, rz, 1.0, 1.0, 0, 0.5);
  }

  /* ---------- brown jacket and red blouse hung on the right wall ---------- */
  for (const [wz, col, sheen] of [[-6.55, '#6e452b', '#b98560'], [-7.45, '#b82534', '#ff7d8c']] as const) {
    const w = group(4.96, 2.42, wz, FACE_ROOM);
    add(w, track(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 10)), gold, 0, 0.04, -0.03).rotation.x = Math.PI / 2;
    hanger(w);
    const mat = fabric(col, sheen);
    w.add(garmentTop([[0.185, -0.66], [0.17, -0.45], [0.165, -0.3], [0.175, -0.15], [0.17, -0.09], [0.13, -0.055], [0.05, -0.045]], mat, 0.32));
    for (const s of [-1, 1]) {
      const slv = add(w, track(new THREE.CylinderGeometry(0.048, 0.055, 0.52, 14)), mat, s * 0.205, -0.33, 0);
      slv.rotation.z = s * 0.12;
      slv.scale.z = 0.55;
    }
  }

  /* ---------- light: a warm track spot washing the corner ---------- */
  const spot = new THREE.SpotLight('#ffe1bd', 30, 9, 0.8, 0.85, 1.6);
  spot.position.set(2.5, 4.4, -4.2);
  spot.target.position.set(4.6, 0.8, -4.3);
  const fill = new THREE.PointLight('#ffd9b0', 3.5, 4.5, 1.8);
  fill.position.set(3.4, 2.4, -2.8);
  scene.add(spot, spot.target, fill);
}
