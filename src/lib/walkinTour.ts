/** Homepage walk-in scroll tour helpers (per page load only — no persistence). */

/** Scroll progress past this marks the tour complete for this visit (fitting-room / 360 segment). */
export const WALKIN_COMPLETE_PROGRESS = 0.9;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}