/** Storefront sky for the homepage walk-in — Shawnee boutique clock, smooth 24h blend. */

import { site } from '@/data/site';

export type DayPhase = 'night' | 'dawn' | 'day' | 'dusk';

/** Hour of day (0–24, fractional) in the given IANA timezone. */
export function hourInTimeZone(now: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  }).formatToParts(now);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  return hour + minute / 60;
}

const smooth = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

const parseHex = (hex: string) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
};

export function lerpHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  const u = 1 - t;
  const r = Math.round(ar * u + br * t);
  const g = Math.round(ag * u + bg * t);
  const bl = Math.round(ab * u + bb * t);
  return `#${((r << 16) | (g << 8) | bl).toString(16).padStart(6, '0')}`;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type ExteriorLook = {
  sky: [string, string, string, string];
  fog: string;
  fogNear: number;
  fogFar: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  exposure: number;
  stars: number;
  streetLights: number;
  signEmissive: number;
  signSpot: number;
  sectionBg: string;
  vignette: string;
};

export function cloneExterior(l: ExteriorLook): ExteriorLook {
  return { ...l, sky: [...l.sky] as ExteriorLook['sky'], sunPosition: [...l.sunPosition] as ExteriorLook['sunPosition'] };
}

export function blendExterior(a: ExteriorLook, b: ExteriorLook, t: number): ExteriorLook {
  const u = 1 - t;
  return {
    sky: a.sky.map((c, i) => lerpHex(c, b.sky[i], t)) as ExteriorLook['sky'],
    fog: lerpHex(a.fog, b.fog, t),
    fogNear: lerp(a.fogNear, b.fogNear, t),
    fogFar: lerp(a.fogFar, b.fogFar, t),
    hemiSky: lerpHex(a.hemiSky, b.hemiSky, t),
    hemiGround: lerpHex(a.hemiGround, b.hemiGround, t),
    hemiIntensity: lerp(a.hemiIntensity, b.hemiIntensity, t),
    sunColor: lerpHex(a.sunColor, b.sunColor, t),
    sunIntensity: lerp(a.sunIntensity, b.sunIntensity, t),
    sunPosition: [
      lerp(a.sunPosition[0], b.sunPosition[0], t),
      lerp(a.sunPosition[1], b.sunPosition[1], t),
      lerp(a.sunPosition[2], b.sunPosition[2], t),
    ],
    exposure: lerp(a.exposure, b.exposure, t),
    stars: lerp(a.stars, b.stars, t),
    streetLights: lerp(a.streetLights, b.streetLights, t),
    signEmissive: lerp(a.signEmissive, b.signEmissive, t),
    signSpot: lerp(a.signSpot, b.signSpot, t),
    sectionBg: lerpHex(a.sectionBg, b.sectionBg, t),
    vignette: t < 0.5 ? a.vignette : b.vignette,
  };
}

/** Nudge `cur` toward `goal`; mutates `cur`. Returns whether anything moved meaningfully. */
export function nudgeExterior(cur: ExteriorLook, goal: ExteriorLook, k: number): boolean {
  if (k <= 0) return false;
  const next = blendExterior(cur, goal, Math.min(1, k));
  const moved =
    Math.abs(next.exposure - cur.exposure) > 0.0005
    || Math.abs(next.sunIntensity - cur.sunIntensity) > 0.0005
    || next.sky[0] !== cur.sky[0];
  Object.assign(cur, next);
  cur.sky = next.sky;
  cur.sunPosition = next.sunPosition;
  return moved;
}

export function paintSkyGradient(
  g: CanvasRenderingContext2D,
  height: number,
  [top, mid, low, horizon]: ExteriorLook['sky'],
) {
  const gr = g.createLinearGradient(0, 0, 0, height);
  gr.addColorStop(0, top);
  gr.addColorStop(0.45, mid);
  gr.addColorStop(0.72, low);
  gr.addColorStop(1, horizon);
  g.fillStyle = gr;
  g.fillRect(0, 0, g.canvas.width, height);
}

export const EXTERIOR_BY_PHASE: Record<DayPhase, ExteriorLook> = {
  night: {
    sky: ['#12131f', '#2d2848', '#6a4858', '#c9a088'],
    fog: '#9a7880',
    fogNear: 18,
    fogFar: 46,
    hemiSky: '#7888b8',
    hemiGround: '#2a2224',
    hemiIntensity: 0.55,
    sunColor: '#d0e0ff',
    sunIntensity: 0.55,
    sunPosition: [-6, 9, 10],
    exposure: 0.95,
    stars: 0.9,
    streetLights: 1,
    signEmissive: 0.28,
    signSpot: 32,
    sectionBg: '#252030',
    vignette: 'linear-gradient(to top,rgba(0,0,0,.55),transparent 40%),linear-gradient(to right,rgba(20,10,25,.55),transparent 45%)',
  },
  dusk: {
    sky: ['#283550', '#8a5a62', '#e8a878', '#ffd8b0'],
    fog: '#d4a090',
    fogNear: 20,
    fogFar: 52,
    hemiSky: '#c8a8d0',
    hemiGround: '#4a3830',
    hemiIntensity: 0.75,
    sunColor: '#ffe0b8',
    sunIntensity: 1.05,
    sunPosition: [9, 4, 11],
    exposure: 1.04,
    stars: 0.2,
    streetLights: 0.9,
    signEmissive: 0.24,
    signSpot: 28,
    sectionBg: '#3a3440',
    vignette: 'linear-gradient(to top,rgba(0,0,0,.42),transparent 42%),linear-gradient(to right,rgba(28,14,32,.46),transparent 46%)',
  },
  dawn: {
    sky: ['#4a5a78', '#b8a0b0', '#f0c0a0', '#fff4e8'],
    fog: '#e8d8d0',
    fogNear: 24,
    fogFar: 58,
    hemiSky: '#ffd8f0',
    hemiGround: '#6a5a48',
    hemiIntensity: 0.82,
    sunColor: '#fff0d8',
    sunIntensity: 1.1,
    sunPosition: [-9, 5, 11],
    exposure: 1.06,
    stars: 0.05,
    streetLights: 0.4,
    signEmissive: 0.16,
    signSpot: 16,
    sectionBg: '#5a5868',
    vignette: 'linear-gradient(to top,rgba(0,0,0,.28),transparent 45%),linear-gradient(to right,rgba(40,28,48,.32),transparent 48%)',
  },
  day: {
    sky: ['#2a6fad', '#6baee0', '#c5dff5', '#fffaf2'],
    fog: '#c8dce8',
    fogNear: 30,
    fogFar: 68,
    hemiSky: '#d0ecff',
    hemiGround: '#8a7a60',
    hemiIntensity: 1.05,
    sunColor: '#fffef8',
    sunIntensity: 1.5,
    sunPosition: [0, 14, 7],
    exposure: 1.14,
    stars: 0,
    streetLights: 0.12,
    signEmissive: 0.1,
    signSpot: 10,
    sectionBg: '#7a9ab8',
    vignette: 'linear-gradient(to top,rgba(0,0,0,.14),transparent 52%),linear-gradient(to right,rgba(30,40,55,.18),transparent 52%)',
  },
};

function phaseBlend(h: number, start: number, end: number, from: DayPhase, to: DayPhase): ExteriorLook | null {
  if (h < start || h >= end) return null;
  if (from === to) return cloneExterior(EXTERIOR_BY_PHASE[from]);
  const t = smooth((h - start) / (end - start));
  return blendExterior(EXTERIOR_BY_PHASE[from], EXTERIOR_BY_PHASE[to], t);
}

/** Sun / moon arc for Shawnee (approx. civil dawn ~7h, dusk ~19h). */
function withSunArc(look: ExteriorLook, h: number): ExteriorLook {
  const out = cloneExterior(look);
  if (h >= 7.1 && h <= 19.2) {
    const p = (h - 7.1) / (19.2 - 7.1);
    const elev = Math.sin(p * Math.PI);
    const az = -Math.cos(p * Math.PI);
    out.sunPosition = [az * 11, 0.6 + elev * 14.5, 4 + elev * 6];
    out.sunIntensity = lerp(0.5, 1.55, elev);
    out.sunColor = elev > 0.25 ? '#fffaf0' : lerpHex('#ffb080', '#fff6e8', elev / 0.25);
    out.exposure = lerp(out.exposure, 1.14, elev * 0.35);
    return out;
  }
  const nightH = h < 7.1 ? h + 24 : h;
  const moonAz = ((nightH - 20) / 9) * Math.PI;
  out.sunPosition = [Math.cos(moonAz) * 8, 8 + Math.sin(moonAz) * 2.5, 10];
  out.sunColor = '#b8ccf0';
  out.sunIntensity = Math.min(out.sunIntensity, 0.65);
  return out;
}

/** Full exterior preset for this moment in `site.timeZone` (blended, not stepped). */
export function exteriorForStoreTime(now = new Date(), timeZone = site.timeZone): ExteriorLook {
  const h = hourInTimeZone(now, timeZone);
  const base =
    phaseBlend(h, 5.5, 7, 'night', 'dawn')
    ?? phaseBlend(h, 7, 8.5, 'dawn', 'day')
    ?? phaseBlend(h, 8.5, 16.5, 'day', 'day')
    ?? phaseBlend(h, 16.5, 19, 'day', 'dusk')
    ?? phaseBlend(h, 19, 21, 'dusk', 'night')
    ?? cloneExterior(EXTERIOR_BY_PHASE.night);
  return withSunArc(base, h);
}

export function storeDayPhase(now = new Date(), timeZone = site.timeZone): DayPhase {
  const h = hourInTimeZone(now, timeZone);
  if (h >= 6.5 && h < 8) return 'dawn';
  if (h >= 8 && h < 16.5) return 'day';
  if (h >= 16.5 && h < 20) return 'dusk';
  return 'night';
}

/** @deprecated Use `storeDayPhase` / `exteriorForStoreTime`. */
export const localDayPhase = storeDayPhase;