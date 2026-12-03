import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { draw, gateReflector, makeKit, paint, rng, v, type Track } from './kit';

/* ================================================================
 *  Fitting room behind the velvet arch (z = -12.4 to -32, x = ±3.6):
 *  oak plank floor with a runner, panelled cream walls with a warm
 *  ceiling cove, curtained changing booths along both walls (mirror,
 *  pouf, hooks and a waiting outfit in the open ones), velvet benches
 *  under framed prints between them, and a three-way vanity mirror on
 *  a raised dais at the back. The five rotating dresses on their
 *  pedestals stay in scene.ts, down the middle aisle.
 *  Booth/bay groups face the aisle: local +z points into the room,
 *  local -z towards the side wall.
 * ================================================================ */

const W = 3.6, Z0 = -12.4, Z1 = -32, H = 4.6;
const LEN = Z0 - Z1, ZC = (Z0 + Z1) / 2;

export function buildFittingRoom(scene: THREE.Scene, track: Track, mobile: boolean) {
  const rand = rng(4120);
  const { toTex, phys, rbox, add, rod, lathe, group, shadow } = makeKit(scene, track);

  /* ---------- textures ---------- */
  // light oak planks running down the room, with grooves between boards
  const [oakCol, oakNrm] = paint(512, 512, (x, y, rgb) => {
    const col = Math.floor(x / 64), lx = x % 64;
    const off = ((col * 197) % 512) + ((col * 53) % 7) * 31;
    const yy = (y + off) % 512;
    const plank = Math.floor(yy / 256) + col * 2;
    const ly = yy % 256;
    const seed = Math.sin(plank * 12.9898) * 43758.5453;
    const tone = 0.86 + 0.18 * (seed - Math.floor(seed));
    const grain = 0.06 * Math.sin((lx + Math.sin(yy * 0.018 + plank) * 9) * 0.55) + 0.03 * Math.sin(yy * 0.31 + lx * 0.07);
    const groove = lx < 1 || ly < 1 ? 1 : 0;
    const s = groove ? 0.55 : tone + grain;
    rgb[0] = 206 * s; rgb[1] = 168 * s; rgb[2] = 124 * s;
    return groove ? 0 : 1 + grain;
  }, 2.2);

  // one 1.2 m wide wall bay: wainscot panel, chair rail, tall upper panel
  const PX = 1024 / H;
  const [wallCol, wallNrm] = paint(256, 1024, (x, y, rgb) => {
    const hM = H - y / PX;
    const frame = (x0: number, x1: number, h0: number, h1: number) => {
      const y0 = (H - h1) * PX, y1 = (H - h0) * PX;
      if (x < x0 - 9 || x > x1 + 9 || y < y0 - 9 || y > y1 + 9) return 0;
      const d = Math.min(Math.abs(x - x0), Math.abs(x - x1), Math.abs(y - y0), Math.abs(y - y1));
      const inside = x > x0 && x < x1 && y > y0 && y < y1;
      if (d > 9 && inside) return -0.05;
      return d <= 9 ? Math.sin((1 - d / 9) * Math.PI * 0.5 + (inside ? 0 : Math.PI * 0.5)) * 0.9 : 0;
    };
    let h = Math.max(frame(22, 234, 0.24, 0.92), frame(22, 234, 1.24, 4.0));
    const rail = hM > 1.0 && hM < 1.08 ? Math.sin(((hM - 1.0) / 0.08) * Math.PI) : 0;
    h = Math.max(h, rail);
    const lower = hM < 1.04;
    const base = lower ? [232, 216, 202] : [240, 229, 218];
    const s = 0.9 + 0.1 * h + 0.015 * Math.sin(x * 0.7) * Math.sin(y * 0.4);
    rgb[0] = base[0] * s; rgb[1] = base[1] * s; rgb[2] = base[2] * s;
    return h;
  }, 3);

  const rugCanvas = draw(256, 1024, (g) => {
    g.fillStyle = '#efe5d8'; g.fillRect(0, 0, 256, 1024);
    g.strokeStyle = 'rgba(201,148,151,0.35)'; g.lineWidth = 1.5;
    for (let y = 40; y < 1024; y += 28) for (let x = 36; x < 230; x += 28) {
      g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 9, y); g.lineTo(x, y + 9); g.lineTo(x - 9, y); g.closePath(); g.stroke();
    }
    g.strokeStyle = '#c4898e'; g.lineWidth = 16; g.strokeRect(14, 14, 228, 996);
    g.strokeStyle = '#c9a46b'; g.lineWidth = 2; g.strokeRect(28, 28, 200, 968);
    const img = g.getImageData(0, 0, 256, 1024);
    for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 14; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
    g.putImageData(img, 0, 0);
  });

  const glowTex = toTex(draw(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,236,205,1)'); gr.addColorStop(0.25, 'rgba(255,214,160,0.45)'); gr.addColorStop(1, 'rgba(255,200,140,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  }), true);

  const artCanvas = (seed: number) => draw(400, 500, (g) => {
    const r = rng(seed);
    g.fillStyle = '#f7f1ea'; g.fillRect(0, 0, 400, 500);
    g.fillStyle = '#efe4d6'; g.fillRect(34, 34, 332, 432);
    const tones = ['#d8a7a2', '#b8665f', '#e7c9a9', '#8f3b45', '#c9a46b'];
    for (let i = 0; i < 4; i++) {
      g.fillStyle = tones[(seed + i) % tones.length]; g.globalAlpha = 0.55 + r() * 0.3;
      g.beginPath(); g.ellipse(80 + r() * 240, 90 + r() * 320, 50 + r() * 70, 70 + r() * 90, r() * 3, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    // single-line fashion sketch: a figure in a gown
    g.strokeStyle = '#2b2224'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.arc(200, 128, 16, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(200, 144); g.lineTo(200, 160);
    g.moveTo(178, 168); g.quadraticCurveTo(200, 158, 222, 168);
    g.quadraticCurveTo(214, 205, 210, 232); g.quadraticCurveTo(250, 330, 268, 420);
    g.quadraticCurveTo(200, 432, 132, 420); g.quadraticCurveTo(150, 330, 190, 232);
    g.quadraticCurveTo(186, 205, 178, 168); g.stroke();
  });

  /* ---------- materials ---------- */
  const gold = phys({ color: '#d6ab5f', metalness: 1, roughness: 0.25, envMapIntensity: 1.2 });
  const cream = phys({ color: '#f1e7dc', roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.3 });
  const trimCream = phys({ color: '#e7d8c9', roughness: 0.55 });
  const velvet = (color: string, sheen: string) => phys({ color, roughness: 0.9, sheen: 1, sheenColor: sheen, sheenRoughness: 0.4, side: THREE.DoubleSide, envMapIntensity: 0.25 });
  const curtainVelvet = phys({ color: '#5c0f1e', roughness: 0.92, sheen: 0.7, sheenColor: '#e0707f', sheenRoughness: 0.8, side: THREE.DoubleSide, envMapIntensity: 0.2 });
  const blushVelvet = velvet('#c78d90', '#ffd9dc');
  const roseVelvet = velvet('#9c4a55', '#ffb3bd');
  const mirror = phys({ color: '#eef1f2', metalness: 1, roughness: 0.03, envMapIntensity: 1.25 });
  const opal = track(new THREE.MeshBasicMaterial({ color: '#fff2de', toneMapped: false }));
  const ceramic = phys({ color: '#f4f0ea', roughness: 0.3, clearcoat: 0.8 });
  const soil = phys({ color: '#3a2a20', roughness: 1 });

  /* ---------- shell: floor, runner, walls, ceiling, mouldings ---------- */
  const floor = add(scene, track(new THREE.PlaneGeometry(W * 2, LEN)), phys({
    map: toTex(oakCol, true, (W * 2) / 1.2, LEN / 1.2), normalMap: toTex(oakNrm, false, (W * 2) / 1.2, LEN / 1.2),
    roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.25, envMapIntensity: 0.45,
  }), 0, 0.015, ZC);
  floor.rotation.x = -Math.PI / 2;
  const runnerLen = 16.6;
  const runner = add(scene, track(new THREE.PlaneGeometry(2.9, runnerLen)), phys({ map: toTex(rugCanvas, true), roughness: 1, sheen: 0.6, sheenColor: '#ffffff', sheenRoughness: 0.8, envMapIntensity: 0.15 }), 0, 0.019, -13.0 - runnerLen / 2);
  runner.rotation.x = -Math.PI / 2;

  const wallMat = (len: number) => phys({
    map: toTex(wallCol, true, len / 1.2, 1), normalMap: toTex(wallNrm, false, len / 1.2, 1),
    roughness: 0.85, envMapIntensity: 0.3,
  });
  for (const s of [-1, 1]) {
    const wall = add(scene, track(new THREE.PlaneGeometry(LEN, H)), wallMat(LEN), s * W, H / 2, ZC);
    wall.rotation.y = -s * Math.PI / 2;
    add(scene, rbox(0.03, 0.14, LEN, 0.008), trimCream, s * (W - 0.015), 0.07, ZC);
    add(scene, rbox(0.12, 0.14, LEN, 0.03), trimCream, s * (W - 0.06), H - 0.07, ZC);
    // warm LED cove washing the ceiling edge
    add(scene, track(new THREE.PlaneGeometry(0.06, LEN)), track(new THREE.MeshBasicMaterial({ color: '#ffd9ab', toneMapped: false })), s * (W - 0.13), H - 0.145, ZC).rotation.x = Math.PI / 2;
  }
  add(scene, track(new THREE.PlaneGeometry(W * 2, H)), wallMat(W * 2), 0, H / 2, Z1);
  add(scene, rbox(W * 2, 0.14, 0.03, 0.008), trimCream, 0, 0.07, Z1 + 0.015);
  add(scene, rbox(W * 2, 0.14, 0.12, 0.03), trimCream, 0, H - 0.07, Z1 + 0.06);
  const ceil = add(scene, track(new THREE.PlaneGeometry(W * 2, LEN)), phys({ color: '#f6eee6', roughness: 1, envMapIntensity: 0.2 }), 0, H - 0.05, ZC);
  ceil.rotation.x = Math.PI / 2;

  /* ---------- shared bits ---------- */
  const glowPts: number[] = [];
  const glow = (p: THREE.Vector3) => glowPts.push(p.x, p.y, p.z);
  const ringMats: THREE.Matrix4[] = [];
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(1, 1, 1);

  const curtainGeo = (w: number, folds: number, amp: number, h = 2.56) => {
    const g = track(new THREE.PlaneGeometry(w, h, folds * 16, 10));
    const p = g.attributes.position;
    const ph = rand() * 6;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const t = (h / 2 - y) / h;
      const wave = Math.sin((x / w) * folds * Math.PI * 2 + ph + t * 0.6);
      p.setXYZ(i, x * (1 + 0.05 * t * t), y, wave * amp * (0.8 + 0.5 * t));
    }
    g.computeVertexNormals();
    return g;
  };

  const sconce = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    const s = group(x, y, z, 0, parent);
    add(s, track(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 24)), gold, 0, 0, 0).rotation.x = Math.PI / 2;
    rod(s, v(0, 0, 0.005), v(0, 0.04, 0.11), 0.007, gold);
    add(s, track(new THREE.CylinderGeometry(0.02, 0.026, 0.03, 16)), gold, 0, 0.05, 0.11);
    add(s, track(new THREE.SphereGeometry(0.065, 20, 16)), opal, 0, 0.12, 0.11);
    const wp = new THREE.Vector3(0, 0.12, 0.11);
    s.updateWorldMatrix(true, false);
    glow(wp.applyMatrix4(s.matrixWorld));
  };

  const hangerGarment = (parent: THREE.Object3D, x: number, y: number, z: number, ry: number, color: string, long: boolean) => {
    const gg = group(x, y, z, ry, parent);
    const hook = add(gg, track(new THREE.TorusGeometry(0.022, 0.003, 8, 18, Math.PI * 1.4)), gold, 0, 0.03, 0);
    hook.rotation.z = -0.3;
    for (const s of [-1, 1]) add(gg, rbox(0.21, 0.02, 0.014, 0.005), phys({ color: '#d9c3a5', roughness: 0.5, clearcoat: 0.5 }), s * 0.095, -0.05, 0).rotation.z = -s * 0.3;
    const mat = phys({ color, roughness: 0.75, sheen: 1, sheenColor: '#ffffff', sheenRoughness: 0.5, side: THREE.DoubleSide, envMapIntensity: 0.3 });
    const prof: [number, number][] = long
      ? [[0.3, -1.25], [0.22, -0.9], [0.14, -0.45], [0.15, -0.25], [0.155, -0.12], [0.12, -0.06], [0.05, -0.05]]
      : [[0.17, -0.62], [0.15, -0.42], [0.145, -0.3], [0.16, -0.16], [0.16, -0.09], [0.12, -0.055], [0.05, -0.045]];
    add(gg, lathe(prof, 36), mat).scale.z = 0.38;
  };

  const plant = (x: number, z: number, scale = 1) => {
    const p = group(x, 0, z);
    p.scale.setScalar(scale);
    add(p, lathe([[0, 0], [0.17, 0], [0.2, 0.05], [0.23, 0.38], [0.245, 0.42], [0.225, 0.43], [0.2, 0.4], [0, 0.4]], 40), ceramic);
    add(p, track(new THREE.CircleGeometry(0.2, 24)), soil, 0, 0.395, 0).rotation.x = -Math.PI / 2;
    const stemMat = phys({ color: '#5a4430', roughness: 0.9 });
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.bezierCurveTo(0.09, 0.04, 0.11, 0.2, 0.0, 0.27);
    leafShape.bezierCurveTo(-0.11, 0.2, -0.09, 0.04, 0, 0);
    const leafGeo = track(new THREE.ShapeGeometry(leafShape, 10));
    const lp = leafGeo.attributes.position;
    for (let i = 0; i < lp.count; i++) lp.setZ(i, -Math.abs(lp.getX(i)) * 0.5 + lp.getY(i) * lp.getY(i) * 0.6);
    leafGeo.computeVertexNormals();
    const n = mobile ? 28 : 44;
    const leaves = track(new THREE.InstancedMesh(leafGeo, phys({ color: '#ffffff', roughness: 0.55, clearcoat: 0.4, side: THREE.DoubleSide }), n));
    const stems = [[0.02, 0.0, 1.55], [-0.12, 0.05, 1.3], [0.11, -0.06, 1.15]];
    stems.forEach(([sx, sz, sh]) => {
      const pts = [v(0, 0.4, 0), v(sx * 0.5, 0.4 + sh * 0.45, sz * 0.5), v(sx, 0.4 + sh, sz)];
      add(p, track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.012, 6)), stemMat);
    });
    const e = new THREE.Euler();
    for (let i = 0; i < n; i++) {
      const [sx, sz, sh] = stems[i % 3];
      const t = 0.35 + rand() * 0.65;
      const a = rand() * Math.PI * 2;
      const pos = v(sx * t + Math.cos(a) * 0.05, 0.4 + sh * t, sz * t + Math.sin(a) * 0.05);
      e.set(-0.5 - rand() * 0.8, a, 0, 'YXZ');
      tmpQ.setFromEuler(e);
      const sc = 0.75 + rand() * 0.5;
      tmpM.compose(pos, tmpQ, new THREE.Vector3(sc, sc, sc));
      leaves.setMatrixAt(i, tmpM);
      leaves.setColorAt(i, new THREE.Color().setHSL(0.3 + rand() * 0.04, 0.5, 0.09 + rand() * 0.07));
    }
    p.add(leaves);
    shadow(x, z, 0.6 * scale, 0.6 * scale, 0, 0.5, 0.02);
  };

  /* ---------- changing booths ---------- */
  const BW = 1.5, BD = 1.3, PH = 2.75;
  const pairs = [[-14.4, -15.9], [-20.2, -21.7], [-26.0, -27.5]];
  const palette = ['#f3ece2', '#c9a46b', '#1f1c1e', '#d8a7a2', '#7a1a2a', '#9fb3c8', '#e9d7c0'];
  let num = 0;
  for (const s of [-1, 1]) {
    const ry = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    pairs.forEach((pair, pi) => {
      const mid = (pair[0] + pair[1]) / 2;
      // fascia over the pair, carrying the curtain rails
      const fascia = group(s * (W - BD), 0, mid, ry);
      add(fascia, rbox(BW * 2 + 0.08, 0.36, 0.07, 0.015), cream, 0, PH + 0.17, 0.035);
      add(fascia, rbox(BW * 2 + 0.1, 0.03, 0.09, 0.01), gold, 0, PH, 0.04);
      pair.forEach((bz, bi) => {
        num++;
        const open = (pi + bi + (s > 0 ? 1 : 0)) % 3 !== 1;
        const b = group(s * (W - BD), 0, bz, ry);
        for (const px of [-BW / 2 + 0.018, BW / 2 - 0.018]) {
          add(b, rbox(0.035, PH, BD, 0.01), cream, px, PH / 2, -BD / 2);
          add(b, rbox(0.045, PH, 0.025, 0.008), gold, px, PH / 2, 0.005);
        }
        // brass number plaque
        const plaque = toTex(draw(128, 96, (g) => {
          g.fillStyle = '#1b1718'; g.fillRect(0, 0, 128, 96);
          g.fillStyle = '#e8c98c'; g.font = 'italic 600 60px "Bodoni Moda", Georgia, serif';
          g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(num), 64, 52);
        }), true);
        add(b, rbox(0.19, 0.14, 0.012, 0.004), gold, 0, PH + 0.17, 0.076);
        add(b, track(new THREE.PlaneGeometry(0.16, 0.11)), track(new THREE.MeshStandardMaterial({ map: plaque, roughness: 0.4, metalness: 0.2 })), 0, PH + 0.17, 0.083);
        // rail + rings + velvet curtains
        const railY = PH - 0.12;
        rod(b, v(-BW / 2 + 0.04, railY, 0.06), v(BW / 2 - 0.04, railY, 0.06), 0.011, gold);
        const panels: [number, number, number, number][] = open
          ? [[-BW / 2 + 0.2, 0.36, 6, 0.05], [BW / 2 - 0.13, 0.2, 4, 0.045]]
          : [[-BW / 4 - 0.01, BW / 2 - 0.02, 5, 0.04], [BW / 4 + 0.01, BW / 2 - 0.02, 5, 0.04]];
        panels.forEach(([cx, w, folds, amp]) => {
          const full = open ? 0.75 : w * 1.6;
          const c = add(b, curtainGeo(full, folds, amp), curtainVelvet, cx, railY - 1.3, 0.06);
          c.scale.x = w / full;
          const rings = Math.max(3, Math.round(w / 0.07));
          for (let k = 0; k < rings; k++) {
            const lx = cx - w / 2 + (k + 0.5) * (w / rings);
            const wp = new THREE.Vector3(lx, railY, 0.06);
            b.updateWorldMatrix(true, false);
            wp.applyMatrix4(b.matrixWorld);
            tmpQ.setFromEuler(new THREE.Euler(0, ry, 0));
            ringMats.push(new THREE.Matrix4().compose(wp, tmpQ, tmpS));
          }
        });
        if (!open) return;
        // inside: full-length mirror, sconce, pouf, outfits on hooks
        const back = -BD + 0.02;
        add(b, track(new THREE.PlaneGeometry(0.78, 1.9)), mirror, 0.06, 1.15, back + 0.012);
        for (const [fw, fh, fx, fy] of [[0.86, 0.04, 0.06, 2.12], [0.86, 0.04, 0.06, 0.18], [0.04, 1.94, -0.35, 1.15], [0.04, 1.94, 0.47, 1.15]] as const) {
          add(b, rbox(fw, fh, 0.025, 0.008), gold, fx, fy, back + 0.012);
        }
        sconce(b, 0.06, 2.32, back);
        const pouf = group(0.38, 0, -0.72, 0, b);
        add(pouf, track(new THREE.CylinderGeometry(0.2, 0.2, 0.36, 40)), [blushVelvet, roseVelvet][num % 2], 0, 0.22, 0);
        add(pouf, track(new THREE.TorusGeometry(0.2, 0.028, 12, 40)), [blushVelvet, roseVelvet][num % 2], 0, 0.4, 0).rotation.x = Math.PI / 2;
        add(pouf, track(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 32)), gold, 0, 0.02, 0);
        const hookX = -BW / 2 + 0.05;
        for (const [hz, long] of [[-0.42, true], [-0.86, false]] as const) {
          add(b, track(new THREE.SphereGeometry(0.014, 12, 10)), gold, hookX, 1.86, hz);
          hangerGarment(b, hookX + 0.08, 1.82, hz, Math.PI / 2, palette[(num * 3 + (long ? 0 : 1)) % palette.length], long);
        }
        b.updateWorldMatrix(true, false);
        const sp = new THREE.Vector3(0.38, 0, -0.72).applyMatrix4(b.matrixWorld);
        shadow(sp.x, sp.z, 0.45, 0.45, 0, 0.55, 0.02);
      });
    });
  }
  const ringGeo = track(new THREE.TorusGeometry(0.02, 0.004, 8, 20));
  const ringMesh = track(new THREE.InstancedMesh(ringGeo, gold, ringMats.length));
  ringMats.forEach((m, i) => ringMesh.setMatrixAt(i, m));
  scene.add(ringMesh);

  /* ---------- lounge bays between the booths: bench, framed print, sconces ---------- */
  [-18.05, -23.85].forEach((mz, bi) => {
    for (const s of [-1, 1]) {
      const ry = s > 0 ? -Math.PI / 2 : Math.PI / 2;
      const bay = group(s * W, 0, mz, ry);
      const vel = (bi + (s > 0 ? 1 : 0)) % 2 ? blushVelvet : roseVelvet;
      // channel-tufted velvet bench on brass legs
      add(bay, rbox(1.6, 0.14, 0.5, 0.05, 3), vel, 0, 0.42, 0.3);
      add(bay, rbox(1.56, 0.05, 0.46, 0.02), gold, 0, 0.335, 0.3);
      for (const lx of [-0.72, 0.72]) for (const lz of [0.12, 0.48]) {
        add(bay, track(new THREE.CylinderGeometry(0.018, 0.012, 0.32, 12)), gold, lx, 0.16, lz);
      }
      const channel = track(new THREE.CapsuleGeometry(0.068, 0.36, 6, 16));
      for (let k = 0; k < 11; k++) add(bay, channel, vel, -0.7 + k * 0.14, 0.78, 0.1).scale.z = 0.55;
      // gold-framed print above
      const art = toTex(artCanvas(17 + bi * 2 + (s > 0 ? 1 : 0)), true);
      art.wrapS = art.wrapT = THREE.ClampToEdgeWrapping;
      add(bay, rbox(1.04, 1.28, 0.04, 0.012), gold, 0, 2.05, 0.02);
      add(bay, track(new THREE.PlaneGeometry(0.96, 1.2)), track(new THREE.MeshStandardMaterial({ map: art, roughness: 0.9 })), 0, 2.05, 0.042);
      sconce(bay, -0.85, 2.0, 0.008);
      sconce(bay, 0.85, 2.0, 0.008);
      shadow(s * (W - 0.3), mz, 0.55, 1.7, 0, 0.55, 0.02);
    }
  });
  for (const s of [-1, 1]) plant(s * 3.15, -13.1, 0.9);

  /* ---------- back: three-way vanity mirror on a round dais ---------- */
  {
    const dz = -30.75;
    add(scene, track(new THREE.CylinderGeometry(1.3, 1.32, 0.13, 72)), gold, 0, 0.065, dz);
    add(scene, track(new THREE.CylinderGeometry(1.26, 1.26, 0.012, 72)), phys({ color: '#d9b3b0', roughness: 1, sheen: 1, sheenColor: '#ffffff', sheenRoughness: 0.6, envMapIntensity: 0.15 }), 0, 0.136, dz);
    shadow(0, dz, 2.8, 2.8, 0, 0.45, 0.016);
    const tri = group(0, 0.14, Z1 + 0.32);
    const bevel = phys({ color: '#eef3f1', metalness: 1, roughness: 0.12, transparent: true, opacity: 0.5, envMapIntensity: 1.4 });
    // live reflections; texture size follows the panel's aspect, kept small on phones
    const panel = (parent: THREE.Object3D, w: number, h: number, every: number, phase: number) => {
      const px = (mobile ? 260 : 620) * w;
      const glass = gateReflector(track(new Reflector(track(new THREE.PlaneGeometry(w, h)), {
        clipBias: 0.003,
        textureWidth: Math.round(px),
        textureHeight: Math.round(px * (h / w)),
        // Reflector overlays this colour: ~0xbcbcbc is neutral, so this dims slightly with a faint green cast
        color: 0xb0b6b2,
      })), every, phase);
      glass.position.set(0, h / 2, 0.018);
      parent.add(glass);
      // bevelled glass edge catching the light just inside the frame
      const b = 0.018;
      for (const [bw, bh, x, y] of [[w, b, 0, h - b / 2], [w, b, 0, b / 2], [b, h - 2 * b, -w / 2 + b / 2, h / 2], [b, h - 2 * b, w / 2 - b / 2, h / 2]] as const)
        add(parent, track(new THREE.PlaneGeometry(bw, bh)), bevel, x, y, 0.019);
      add(parent, rbox(w + 0.08, h + 0.08, 0.03, 0.012), gold, 0, h / 2, 0);
    };
    // at most two mirror redraws per frame on desktop (centre + one wing), one on phones
    panel(tri, 1.1, 2.3, mobile ? 2 : 1, 0);
    for (const sd of [-1, 1]) {
      const hinge = group(sd * 0.59, 0, 0, -sd * 0.55, tri);
      const side = group(sd * 0.34, 0, 0, 0, hinge);
      panel(side, 0.6, 2.1, mobile ? 4 : 2, mobile ? (sd < 0 ? 1 : 3) : (sd < 0 ? 0 : 1));
    }
    // vanity bulbs framing the centre glass
    const bulbGeo = track(new THREE.SphereGeometry(0.034, 16, 12));
    const bulbs: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) bulbs.push(v(-0.52, 0.2 + i * 0.25, 0.05), v(0.52, 0.2 + i * 0.25, 0.05));
    for (let i = 1; i < 5; i++) bulbs.push(v(-0.52 + i * 0.208, 2.27, 0.05));
    const bm = track(new THREE.InstancedMesh(bulbGeo, opal, bulbs.length));
    bulbs.forEach((p, i) => {
      bm.setMatrixAt(i, tmpM.makeTranslation(p.x, p.y, p.z));
      glow(p.clone().add(tri.position));
    });
    tri.add(bm);
    for (const s of [-1, 1]) {
      plant(s * 2.7, -31.1, 1.15);
      const sc = group(s * 1.75, 0, Z1, 0);
      sconce(sc, 0, 2.3, 0.008);
    }
  }

  /* ---------- brass chandeliers with opal globes over the aisle ---------- */
  for (const cz of [-18.05, -23.85]) {
    const ch = group(0, 0, cz);
    add(ch, track(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 24)), gold, 0, H - 0.065, 0);
    rod(ch, v(0, H - 0.08, 0), v(0, 3.62, 0), 0.008, gold);
    add(ch, track(new THREE.TorusGeometry(0.46, 0.012, 10, 64)), gold, 0, 3.5, 0).rotation.x = Math.PI / 2;
    add(ch, track(new THREE.SphereGeometry(0.035, 16, 12)), gold, 0, 3.62, 0);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const p = v(Math.cos(a) * 0.46, 3.5, Math.sin(a) * 0.46);
      rod(ch, v(0, 3.62, 0), p, 0.006, gold);
      add(ch, track(new THREE.CylinderGeometry(0.018, 0.022, 0.03, 12)), gold, p.x, 3.525, p.z);
      add(ch, track(new THREE.SphereGeometry(0.075, 20, 16)), opal, p.x, 3.6, p.z);
      glow(v(p.x, 3.6, cz + p.z));
    }
  }

  /* ---------- soft glow halos on every bulb ---------- */
  const gg = track(new THREE.BufferGeometry());
  gg.setAttribute('position', new THREE.Float32BufferAttribute(glowPts, 3));
  const halos = new THREE.Points(gg, track(new THREE.PointsMaterial({
    map: glowTex, size: 0.55, sizeAttenuation: true, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.55,
  })));
  scene.add(halos);
}
