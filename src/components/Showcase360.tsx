'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { findProduct, money, type Product } from '@/data/products';

const FittingRoom3D = dynamic(() => import('./FittingRoom3D'), { ssr: false, loading: () => <div className="h-full w-full" /> });

const FEATURED = ['bordeaux-tulle-gown', 'merlot-mermaid-gown', 'scarlet-chiffon-gown', 'lagoon-leaf-mini', 'rose-gold-sequin-gown']
  .map((s) => findProduct(s))
  .filter((p): p is Product => !!p);

const swatch = (p: Product) =>
  p.model.pattern
    ? `radial-gradient(circle at 35% 35%, ${p.model.pattern.ink} 0 22%, transparent 23%), radial-gradient(circle at 70% 68%, ${p.model.pattern.ink2 || p.model.pattern.ink} 0 18%, ${p.model.color} 19%)`
    : p.model.fabric === 'sequin'
      ? `conic-gradient(${p.model.color}, #fff, ${p.model.color}, #7b7d85, ${p.model.color})`
      : p.model.color;

/** Pinned section: scrolling tours the fitting room, turning each dress 360° and gliding to the next. */
export default function Showcase360() {
  const section = useRef<HTMLElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const progressRef = useRef(0);
  const [activeIdx, setActiveIdx] = useState(0);
  const [pct, setPct] = useState(0);
  const active = FEATURED[activeIdx] || FEATURED[0];

  // useLayoutEffect so the pin is undone before React removes the DOM on navigation
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const st = ScrollTrigger.create({
        trigger: section.current,
        start: 'top 72px',
        end: '+=320%',
        pin: true,
        scrub: 0.8,
        refreshPriority: 5,
        onUpdate: (self) => {
          progressRef.current = self.progress;
        },
      });
      stRef.current = st;
      return () => { stRef.current = null; st.kill(); };
    });
    return () => mm.revert();
  }, []);

  const selectDress = useCallback((idx: number) => {
    setActiveIdx(idx);
    const targetP = (idx + 0.25) / FEATURED.length;
    progressRef.current = targetP;
    const st = stRef.current;
    if (st) {
      window.scrollTo({ top: st.start + (st.end - st.start) * targetP, behavior: 'smooth' });
    }
  }, []);

  return (
    <div>{/* stable wrapper: GSAP's pin-spacer lives inside it, never around a React-owned parent */}
    <section ref={section} id="spin" className="relative h-[calc(100svh-72px)] w-full overflow-hidden bg-[#f3f1ed]">
      <div className="absolute inset-0">
        <FittingRoom3D
          items={FEATURED}
          progressRef={progressRef}
          activeIndex={activeIdx}
          onActiveChange={setActiveIdx}
          onDegChange={setPct}
        />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(243,241,237,0.88)_0%,rgba(243,241,237,0.55)_28%,transparent_55%),linear-gradient(to_top,rgba(243,241,237,0.8)_0%,transparent_28%)]" />
      <div className="pointer-events-none relative z-10 flex h-full items-end px-6 pb-8 sm:px-10 sm:pb-10 lg:items-center lg:px-14 lg:pb-0">
        <div className="pointer-events-auto max-w-[26rem]">
          <p className="eyebrow text-wine">360° fitting room · {activeIdx + 1} of {FEATURED.length}</p>
          <h2 className="h-display mt-2 text-[clamp(36px,4.8vw,78px)] leading-[0.95]">Turn it <em className="text-wine">around.</em></h2>
          <p className="mt-3 hidden max-w-[34ch] text-[15px] leading-relaxed text-mute sm:block">
            Keep scrolling to turn each dress 360° and glide to the next one in the fitting room.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 lg:mt-6" role="group" aria-label="Choose a dress">
            {FEATURED.map((p, i) => (
              <button key={p.slug} onClick={() => selectDress(i)} aria-pressed={activeIdx === i} aria-label={p.name} title={p.name}
                className={`grid h-11 w-11 place-items-center rounded-full border bg-white/70 backdrop-blur transition-all ${activeIdx === i ? 'scale-110 border-ink' : 'border-transparent hover:border-ink/30'}`}>
                <span className="h-8 w-8 rounded-full shadow-inner ring-1 ring-black/10" style={{ background: swatch(p) }} />
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 lg:mt-6">
            <div>
              <p className="font-display text-[24px] leading-tight lg:text-[28px]">{active.name}</p>
              <p className="text-sm text-mute">{money(active.price)} · {active.colour}</p>
            </div>
            <Link href={`/product/${active.slug}/`} className="btn-dark">View dress</Link>
          </div>
          <div className="mt-4 hidden max-w-[20rem] items-center gap-3 lg:flex" aria-hidden="true">
            <div className="h-px flex-1 bg-ink/15"><div className="h-px bg-wine" style={{ width: `${(pct / 360) * 100}%` }} /></div>
            <span className="w-10 text-right text-xs tabular-nums text-mute">{pct}°</span>
          </div>
        </div>
      </div>
    </section>
    </div>
  );
}
