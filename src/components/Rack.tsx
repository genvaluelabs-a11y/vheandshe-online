'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Img from './Img';
import QuickView from './QuickView';
import { Product, money } from '@/data/products';
import { useCatalog } from '@/lib/catalog';

/** The signature piece: a real clothing rack. Drag or swipe to flip through,
 *  the hangers swing with your speed; click a dress to lift it off. */
export default function Rack() {
  const scroller = useRef<HTMLDivElement>(null);
  const hangs = useRef<(HTMLDivElement | null)[]>([]);
  const { products } = useCatalog();
  const count = useRef(products.length);
  count.current = products.length;
  const sway = useRef(Array.from({ length: 300 }, (_, i) => ({ a: 0, v: 0, k: 0.034 + (i % 4) * 0.005 })));
  const raf = useRef(0);
  const drag = useRef<{ x: number; s: number; moved: boolean } | null>(null);
  const [active, setActive] = useState<{ p: Product; i: number; rect: DOMRect | null } | null>(null);
  const [closing, setClosing] = useState(false);

  const step = useCallback(() => {
    let live = false;
    sway.current.slice(0, count.current).forEach((s, i) => {
      s.v += -s.k * s.a;
      s.v *= 0.94;
      s.a = Math.max(-14, Math.min(14, s.a + s.v));
      if (Math.abs(s.a) > 0.03 || Math.abs(s.v) > 0.03) live = true;
      const el = hangs.current[i];
      if (el) el.style.transform = `rotate(${s.a.toFixed(2)}deg)`;
    });
    raf.current = live ? requestAnimationFrame(step) : 0;
  }, []);

  const kick = useCallback(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!raf.current) raf.current = requestAnimationFrame(step);
  }, [step]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let lastX = el.scrollLeft;
    let lastT = performance.now();
    const onScroll = () => {
      const now = performance.now();
      const dt = now - lastT;
      const vel = (el.scrollLeft - lastX) / Math.max(8, dt);
      lastX = el.scrollLeft;
      lastT = now;
      if (dt > 250) return;
      sway.current.slice(0, count.current).forEach((s) => { s.v = Math.max(-3, Math.min(3, s.v - vel * 0.5)); });
      kick();
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { sway.current.slice(0, count.current).forEach((s, i) => { s.v += (i % 2 ? 1 : -1) * 1.6; }); kick(); io.disconnect(); }
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { el.removeEventListener('scroll', onScroll); io.disconnect(); cancelAnimationFrame(raf.current); };
  }, [kick]);

  // Mouse drag to flip through (touch uses native swipe)
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d || !scroller.current) return;
      const dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) > 6) { d.moved = true; scroller.current.classList.add('cursor-grabbing'); scroller.current.style.scrollSnapType = 'none'; }
      if (d.moved) scroller.current.scrollLeft = d.s - dx;
    };
    const up = () => {
      if (scroller.current) { scroller.current.classList.remove('cursor-grabbing'); scroller.current.style.scrollSnapType = ''; }
      setTimeout(() => { drag.current = null; }, 0);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }, []);

  const flip = (dir: number) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * Math.max(260, el.clientWidth * 0.6), behavior: 'smooth' });
  };

  const open = (p: Product, i: number, card: HTMLElement) => {
    if (drag.current?.moved) return;
    setClosing(false);
    setActive({ p, i, rect: card.getBoundingClientRect() });
  };

  return (
    <section id="rack" className="relative overflow-hidden bg-[#f6f2ee] py-20 md:py-28">
      <div className="wrap flex flex-wrap items-end justify-between gap-8">
        <div data-reveal>
          <p className="eyebrow text-wine">The rack</p>
          <h2 className="h-display mt-4 text-[clamp(48px,7vw,104px)]">Flip through. <em className="text-wine">Lift one off.</em></h2>
        </div>
        <div className="flex items-center gap-3" data-reveal>
          <p className="mr-3 hidden max-w-[22ch] text-sm text-mute md:block">Drag the rail, or tap a dress to bring it closer.</p>
          <button onClick={() => flip(-1)} className="grid h-14 w-14 place-items-center rounded-full border border-ink/25 transition-colors hover:bg-ink hover:text-white" aria-label="Flip left">&larr;</button>
          <button onClick={() => flip(1)} className="grid h-14 w-14 place-items-center rounded-full border border-ink/25 transition-colors hover:bg-ink hover:text-white" aria-label="Flip right">&rarr;</button>
        </div>
      </div>

      <div className="relative mt-14">
        <div className="pointer-events-none absolute inset-x-0 top-[22px] z-0 h-[14px] rounded-full bg-[linear-gradient(#fff6dc,#e5c57e_30%,#a67d35_62%,#d9b466)] shadow-[0_10px_18px_-6px_#0000004d]" />
        <div
          ref={scroller}
          tabIndex={0}
          aria-label="Clothing rack. Use the arrow keys to flip through."
          onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); flip(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); flip(-1); } }}
          onPointerDown={(e) => { if (e.pointerType === 'mouse' && e.button === 0 && scroller.current) drag.current = { x: e.clientX, s: scroller.current.scrollLeft, moved: false }; }}
          className="no-bar relative z-10 flex cursor-grab snap-x snap-proximity gap-2 overflow-x-auto px-5 pb-6 select-none sm:px-8 lg:px-12"
        >
          {products.map((p, i) => (
            <button
              key={p.slug}
              onClick={(e) => open(p, i, e.currentTarget.querySelector('.card') as HTMLElement)}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !drag.current) { sway.current[i].v += (i % 2 ? 1 : -1) * 1.2; kick(); } }}
              className="group w-[200px] shrink-0 snap-center text-left sm:w-[240px] lg:w-[270px]"
              aria-label={`${p.name}, ${money(p.price)}. Open quick view`}
              style={{ visibility: active?.i === i ? 'hidden' : 'visible' }}
            >
              <div ref={(el) => { hangs.current[i] = el; }} className="relative origin-[50%_10px] will-change-transform">
                <svg viewBox="0 0 200 60" className="mx-auto -mb-px block w-[56%]" aria-hidden="true">
                  <path d="M100 58 V40 C100 30 112 28 112 16 C112 4 92 2 90 15" fill="none" stroke="#9a9294" strokeWidth="3.5" strokeLinecap="round" />
                  <path d="M100 44 L8 60 H192 Z" fill="#6b1322" />
                </svg>
                <div className="card hanger-card relative overflow-hidden bg-sand shadow-[0_30px_40px_-24px_#1411125c] transition-transform duration-500 ease-lux group-hover:-translate-y-2">
                  <Img id={p.img} alt={p.alt} w={600} sizes="270px" className="aspect-[3/4] w-full object-cover transition-transform duration-[1.2s] ease-lux group-hover:scale-105" />
                  {p.isNew && <span className="absolute left-3 top-8 bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em]">New</span>}
                </div>
                <div className="absolute right-[14%] top-[34%] rotate-6 bg-white px-2.5 py-1 text-[12px] font-bold shadow-md before:absolute before:-top-3 before:left-1/2 before:h-3 before:w-px before:bg-ink/40">
                  {money(p.price)}
                </div>
              </div>
              <p className="mt-4 font-display text-[21px] leading-tight">{p.name}</p>
              <p className="mt-1 text-sm text-mute">{p.colour} · {p.category}</p>
            </button>
          ))}
        </div>
      </div>

      {active && (
        <QuickView
          key={active.p.slug}
          product={active.p}
          from={active.rect}
          closing={closing}
          onClose={(done) => {
            if (!closing) { setClosing(true); return; }
            done();
            const i = active.i;
            setActive(null);
            setClosing(false);
            sway.current[i].v += 2.6;
            kick();
          }}
        />
      )}
    </section>
  );
}
