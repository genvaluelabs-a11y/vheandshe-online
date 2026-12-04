/** Homepage walk-in: show the full scroll tour once, then stay at the end frame. */

export const WALKIN_TOUR_STORAGE_KEY = 'vheandshe-walkin-done';

/** Scroll progress past this marks the tour complete (fitting-room / 360 segment). */
export const WALKIN_COMPLETE_PROGRESS = 0.9;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isWalkInTourDone(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (prefersReducedMotion()) return true;
    return localStorage.getItem(WALKIN_TOUR_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markWalkInTourDone(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(WALKIN_TOUR_STORAGE_KEY, '1');
  } catch {
    /* private mode */
  }
}