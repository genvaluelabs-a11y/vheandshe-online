/** Storefront sky mood for the homepage walk-in — clock is the boutique’s timezone. */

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

export function storeDayPhase(now = new Date(), timeZone = site.timeZone): DayPhase {
  const h = hourInTimeZone(now, timeZone);
  if (h >= 6 && h < 7.5) return 'dawn';
  if (h >= 7.5 && h < 18) return 'day';
  if (h >= 18 && h < 20) return 'dusk';
  return 'night';
}

/** @deprecated Use `storeDayPhase` — lighting follows the shop clock, not the visitor’s. */
export const localDayPhase = storeDayPhase;

export type ExteriorLook = {
  /** Four sky gradient stops, top → bottom. */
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
    sky: ['#1e1a36', '#5b3f6e', '#d9898a', '#f6c7a4'],
    fog: '#c98a8f',
    fogNear: 18,
    fogFar: 46,
    hemiSky: '#a99ccc',
    hemiGround: '#3a2626',
    hemiIntensity: 0.6,
    sunColor: '#ffd9c4',
    sunIntensity: 0.9,
    sunPosition: [-6, 8, 10],
    exposure: 1.0,
    stars: 0.85,
    streetLights: 1,
    signEmissive: 0.25,
    signSpot: 30,
    sectionBg: '#2a2036',
    vignette: 'linear-gradient(to top,rgba(0,0,0,.55),transparent 40%),linear-gradient(to right,rgba(20,10,25,.55),transparent 45%)',
  },
  dusk: {
    sky: ['#2a2848', '#6d4f72', '#e8a090', '#fcd4b0'],
    fog: '#d4a098',
    fogNear: 20,
    fogFar: 50,
    hemiSky: '#c4a8d8',
    hemiGround: '#4a3230',
    hemiIntensity: 0.72,
    sunColor: '#ffe8cc',
    sunIntensity: 1.15,
    sunPosition: [-8, 6, 12],
    exposure: 1.05,
    stars: 0.35,
    streetLights: 0.85,
    signEmissive: 0.22,
    signSpot: 26,
    sectionBg: '#322838',
    vignette: 'linear-gradient(to top,rgba(0,0,0,.45),transparent 42%),linear-gradient(to right,rgba(28,14,32,.48),transparent 46%)',
  },
  dawn: {
    sky: ['#5a6a8a', '#c8a8b8', '#f5c4a8', '#fff0d8'],
    fog: '#e8d4c8',
    fogNear: 24,
    fogFar: 58,
    hemiSky: '#ffd8f0',
    hemiGround: '#6b5a4a',
    hemiIntensity: 0.85,
    sunColor: '#fff4e0',
    sunIntensity: 1.25,
    sunPosition: [6, 7, 11],
    exposure: 1.08,
    stars: 0.08,
    streetLights: 0.35,
    signEmissive: 0.18,
    signSpot: 18,
    sectionBg: '#4a4458',
    vignette: 'linear-gradient(to top,rgba(0,0,0,.32),transparent 45%),linear-gradient(to right,rgba(40,28,48,.35),transparent 48%)',
  },
  day: {
    sky: ['#3d7fd4', '#7eb8e8', '#d4e8f8', '#fff8ee'],
    fog: '#c5d8e8',
    fogNear: 28,
    fogFar: 62,
    hemiSky: '#c8e4ff',
    hemiGround: '#8a7358',
    hemiIntensity: 1.0,
    sunColor: '#fff9ef',
    sunIntensity: 1.45,
    sunPosition: [4, 14, 8],
    exposure: 1.12,
    stars: 0,
    streetLights: 0.15,
    signEmissive: 0.12,
    signSpot: 12,
    sectionBg: '#6a8aa8',
    vignette: 'linear-gradient(to top,rgba(0,0,0,.18),transparent 50%),linear-gradient(to right,rgba(30,40,55,.22),transparent 50%)',
  },
};