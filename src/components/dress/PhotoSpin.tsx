'use client';
import { useEffect, useRef, useState } from 'react';
import { photo } from '@/data/site';
import { VIEWS } from './views';

/** 360° from real photos (front first, clockwise). Used automatically when a product has `views`. */
export default function PhotoSpin({ frames, alt, className = '' }: { frames: string[]; alt: string; className?: string }) {
  const [i, setI] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const n = frames.length;
  const quarter = Math.max(1, Math.round(n / 4));

  useEffect(() => {
    frames.forEach((f) => { const im = new Image(); im.onload = im.onerror = () => setLoaded((c) => c + 1); im.src = photo(f, 1400); });
  }, [frames]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let down: { x: number; i: number; moved: boolean } | null = null;
    let cur = 0;
    const set = (v: number) => { cur = ((v % n) + n) % n; setI(cur); };
    const onDown = (e: PointerEvent) => { if ((e.target as Element).closest('button')) return; down = { x: e.clientX, i: cur, moved: false }; el.setPointerCapture(e.pointerId); };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - down.x;
      if (Math.abs(dx) > 5) down.moved = true;
      if (down.moved) set(down.i + Math.round(dx / (n >= 12 ? 9 : 60)));
    };
    const onUp = () => { if (down && !down.moved) set((Math.round(cur / quarter) + 1) * quarter); down = null; };
    let acc = 0;
    const onWheel = (e: WheelEvent) => { e.preventDefault(); acc += e.deltaY + e.deltaX; const s = n >= 12 ? 30 : 120; while (Math.abs(acc) > s) { set(cur + Math.sign(acc)); acc -= Math.sign(acc) * s; } };
    el.addEventListener('pointerdown', onDown); el.addEventListener('pointermove', onMove); el.addEventListener('pointerup', onUp); el.addEventListener('wheel', onWheel, { passive: false });
    return () => { el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerup', onUp); el.removeEventListener('wheel', onWheel); };
  }, [n, quarter]);

  const view = Math.round(i / quarter) % 4;
  return (
    <div ref={wrap} className={`relative cursor-grab touch-pan-y select-none ${className}`} role="img" aria-label={`${alt}, ${VIEWS[view].toLowerCase()}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo(frames[i], 1400)} alt="" draggable={false} className="h-full w-full object-cover" />
      {loaded < n && <div className="absolute inset-x-0 top-0 h-0.5 bg-wine transition-all" style={{ width: `${(loaded / n) * 100}%` }} />}
      <div className="pointer-events-none absolute left-4 top-4 bg-white/85 px-3 py-2 text-[12px] font-semibold uppercase tracking-[0.14em]"><span className="text-wine">360°</span> {VIEWS[view]}</div>
      <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
        {VIEWS.map((v, k) => (
          <button key={v} onClick={() => setI((k * quarter) % n)} className={`h-9 rounded-full px-3.5 text-[12px] font-semibold ${view === k ? 'bg-ink text-white' : 'bg-white/80'}`}>{v}</button>
        ))}
      </div>
    </div>
  );
}
