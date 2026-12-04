'use client';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { exteriorForStoreTime } from '@/lib/localTimeOfDay';
import {
  WALKIN_COMPLETE_PROGRESS,
  isWalkInTourDone,
  markWalkInTourDone,
  prefersReducedMotion,
} from '@/lib/walkinTour';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createBoutique } from './scene';
import { findProduct, money, products, type Model, type Product } from '@/data/products';
import { site } from '@/data/site';
import Hero from '../Hero';

const m = (slug: string): Model => (findProduct(slug) ?? products[0]).model;

const FITTING = ['bordeaux-tulle-gown', 'merlot-mermaid-gown', 'scarlet-chiffon-gown', 'lagoon-leaf-mini', 'rose-gold-sequin-gown']
  .map((s) => findProduct(s))
  .filter((p): p is Product => !!p);

const swatch = (p: Product) =>
  p.model.pattern
    ? `radial-gradient(circle at 35% 35%, ${p.model.pattern.ink} 0 22%, transparent 23%), radial-gradient(circle at 70% 68%, ${p.model.pattern.ink2 || p.model.pattern.ink} 0 18%, ${p.model.color} 19%)`
    : p.model.fabric === 'sequin'
      ? `conic-gradient(${p.model.color}, #fff, ${p.model.color}, #7b7d85, ${p.model.color})`
      : p.model.color;

/** Stages of the walk-through: [fade-in start, fully shown, start fading, gone] in scroll progress */
const STAGES: [number, number, number, number][] = [
  [-1, 0, 0.05, 0.1],
  [0.18, 0.23, 0.3, 0.35],
  [0.36, 0.4, 0.43, 0.465],
  [0.49, 0.515, 0.555, 0.59],
  [0.62, 0.66, 2, 3],
];

export default function WalkIn() {
  const section = useRef<HTMLElement>(null);
  const wrapEl = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const bar = useRef<HTMLDivElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const tourDoneRef = useRef(false);
  const finishTourRef = useRef<(scrollPast?: boolean) => void>(() => {});
  const [fallback, setFallback] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [showSkipTour, setShowSkipTour] = useState(true);
  const [tourDone, setTourDone] = useState(false);
  const [fitIdx, setFitIdx] = useState(0);
  const [fitDeg, setFitDeg] = useState(0);
  const [shell, setShell] = useState(() => {
    const l = exteriorForStoreTime();
    return { sectionBg: l.sectionBg, vignette: l.vignette };
  });

  useEffect(() => {
    const sync = () => {
      const l = exteriorForStoreTime();
      setShell({ sectionBg: l.sectionBg, vignette: l.vignette });
    };
    sync();
    const id = setInterval(sync, 20_000);
    return () => clearInterval(id);
  }, []);

  useLayoutEffect(() => {
    if (!stage.current || !section.current) return;
    let alive = true;
    let boutique: ReturnType<typeof createBoutique> | null = null;
    let raf = 0;
    let visible = true;
    let st: ScrollTrigger | null = null;
    const host = stage.current;

    // Stage indices that contain buttons / links (fitting-room CTA + 360° card)
    const INTERACTIVE = new Set([3, 4]);
    const paint = (p: number) => {
      const opacity = panels.current.map((_, i) => {
        const [a, b, c, d] = STAGES[i];
        return p < a ? 0 : p < b ? (p - a) / (b - a) : p < c ? 1 : p < d ? 1 - (p - c) / (d - c) : 0;
      });
      const CLICK_ON = 0.45;
      const topInteractive = [...INTERACTIVE].reduce((best, i) =>
        (opacity[i] >= CLICK_ON && opacity[i] > (best < 0 ? -1 : opacity[best]) ? i : best), -1);

      panels.current.forEach((el, i) => {
        if (!el) return;
        const o = opacity[i];
        el.style.opacity = String(o);
        el.style.transform = `translateY(${(1 - o) * (p < STAGES[i][1] ? 24 : -24)}px)`;
        const active = INTERACTIVE.has(i) && i === topInteractive;
        el.style.pointerEvents = active ? 'auto' : 'none';
        el.style.visibility = o < 0.02 ? 'hidden' : 'visible';
        if (INTERACTIVE.has(i)) el.inert = !active;
        else el.removeAttribute('inert');
      });
      if (bar.current) bar.current.style.transform = `scaleY(${p})`;
    };
    const endProgress = 1;
    const initialDone = isWalkInTourDone();
    if (initialDone) {
      tourDoneRef.current = true;
      setTourDone(true);
      setShowSkipTour(false);
      if (prefersReducedMotion()) markWalkInTourDone();
      paint(endProgress);
    } else {
      paint(0);
    }

    const releaseScrollPin = (trigger: ScrollTrigger | null, revert: boolean) => {
      if (!trigger) return;
      trigger.kill(revert);
      if (stRef.current === trigger) stRef.current = null;
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    };

    const scrollPastTarget = (trigger: ScrollTrigger | null) => {
      const el = wrapEl.current;
      if (el) {
        const fromWrap = el.getBoundingClientRect().bottom + window.scrollY - 60;
        if (fromWrap > 80) return fromWrap;
      }
      if (trigger && trigger.end > 0) return trigger.end + 12;
      return undefined;
    };

    const finishTour = (scrollPast = false) => {
      const trigger = st ?? stRef.current;
      if (tourDoneRef.current) {
        if (scrollPast) {
          const target = scrollPastTarget(null);
          if (target !== undefined) ScrollTrigger.getScrollFunc(window)(target);
        }
        return;
      }
      const markComplete = () => {
        tourDoneRef.current = true;
        markWalkInTourDone();
        setTourDone(true);
        setShowSkipTour(false);
        boutique?.setProgress(endProgress);
        paint(endProgress);
      };

      if (scrollPast) {
        setShowSkipTour(false);
        const target = scrollPastTarget(trigger);
        markComplete();
        releaseScrollPin(trigger, false);
        st = null;
        if (target !== undefined) {
          const setScroll = ScrollTrigger.getScrollFunc(window);
          requestAnimationFrame(() => {
            ScrollTrigger.refresh();
            setScroll(target);
          });
        }
        return;
      }

      markComplete();
      releaseScrollPin(trigger, true);
      st = null;
    };
    finishTourRef.current = finishTour;

    gsap.registerPlugin(ScrollTrigger);
    if (!initialDone) {
      st = ScrollTrigger.create({
        trigger: section.current,
        start: 'top 72px',
        end: '+=520%',
        pin: true,
        scrub: true,
        refreshPriority: 10,
        onUpdate: (self) => {
          if (tourDoneRef.current) {
            boutique?.setProgress(endProgress);
            paint(endProgress);
            return;
          }
          boutique?.setProgress(self.progress);
          paint(self.progress);
          if (self.progress >= WALKIN_COMPLETE_PROGRESS) finishTour();
        },
        onLeave: () => {
          if (!tourDoneRef.current) finishTour();
        },
      });
      stRef.current = st;
      // This pin loads lazily, after pins further down the page already measured
      // themselves. Re-order and re-measure so they account for its scroll space.
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    }

    const start = async () => {
      try {
        const test = document.createElement('canvas');
        if (!(test.getContext('webgl2') || test.getContext('webgl'))) throw new Error('no webgl');
        await Promise.race([
          Promise.all([document.fonts.load('400 120px "Bodoni Moda"'), document.fonts.load('italic 400 120px "Bodoni Moda"'), document.fonts.load('600 40px Manrope')]),
          new Promise((r) => setTimeout(r, 1500)),
        ]);
        if (!alive) return;
        const mobile = window.matchMedia('(max-width: 768px), (pointer: coarse)').matches;
        boutique = createBoutique(host, {
          logo: site.logo,
          street: site.street,
          window: [m('merlot-mermaid-gown'), m('scarlet-chiffon-gown')],
          racks: mobile
            ? ['midnight-tide-maxi', 'poppy-dot-sundress', 'blush-button-midi', 'scarlet-chiffon-gown', 'ivory-lace-tulle-dress', 'rose-gold-sequin-gown'].map(m)
            : ['midnight-tide-maxi', 'poppy-dot-sundress', 'blush-button-midi', 'sage-lace-party-dress', 'ivory-lace-tulle-dress', 'rose-gold-sequin-gown', 'scarlet-chiffon-gown'].map(m),
          hero: m('bordeaux-tulle-gown'),
          fitting: FITTING.map((p) => p.model),
          mobile,
          onFitting: (idx, deg) => { setFitIdx(idx); setFitDeg(deg); },
        });
        boutique.setProgress(tourDoneRef.current ? endProgress : (st?.progress ?? 0));
        const loop = () => { boutique?.frame(); raf = visible ? requestAnimationFrame(loop) : 0; };
        loop();
        setLoaded(true);
      } catch {
        if (alive) setFallback(true);
      }
    };
    start();

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && boutique) { const loop = () => { boutique?.frame(); raf = visible ? requestAnimationFrame(loop) : 0; }; loop(); }
    });
    io.observe(host);
    const ro = new ResizeObserver(() => boutique?.resize());
    ro.observe(host);
    const onMove = (e: PointerEvent) => boutique?.setPointer(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
    window.addEventListener('pointermove', onMove);
    let dragging = false, lastX = 0;
    const onDown = (e: PointerEvent) => { if ((st?.progress ?? 0) > 0.54) { dragging = true; lastX = e.clientX; } };
    const onDrag = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX; lastX = e.clientX;
      boutique?.spinFitting(dx * 0.012);
    };
    const onUp = () => { dragging = false; };
    host.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onDrag);
    window.addEventListener('pointerup', onUp);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onDrag);
      window.removeEventListener('pointerup', onUp);
      stRef.current = null;
      st?.kill(true);
      boutique?.dispose();
    };
  }, []);

  if (fallback) return <Hero />;

  const skip = () => finishTourRef.current(true);

  return (
    <div ref={wrapEl}>{/* stable wrapper for GSAP's pin-spacer */}
      <section ref={section} className="relative h-[calc(100svh-72px)] overflow-hidden text-white transition-colors duration-[1.2s]" style={{ backgroundColor: shell.sectionBg }} aria-label={`Step inside ${site.name}`}>
        <div ref={stage} className="absolute inset-0 z-0 [&>canvas]:touch-none" />
        <div className={`pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-1000 ${loaded ? 'opacity-0' : 'opacity-100'}`} style={{ backgroundColor: shell.sectionBg }}>
          <img src="/Vshehelogo.svg" alt={site.name} className="logo-breathe h-40 w-40 sm:h-56 sm:w-56 md:h-72 md:w-72 short:h-28 short:w-28" />
        </div>
        <div className="pointer-events-none absolute inset-0 transition-[background-image] duration-[1.2s]" style={{ backgroundImage: shell.vignette }} />

        {/* stage 1: street. Desktop: title on the left over the street; phones: at the bottom */}
        <div className="absolute inset-x-0 bottom-[5%] px-5 text-center [text-shadow:0_2px_20px_rgba(0,0,0,.5)] md:inset-x-auto md:bottom-auto md:left-[5%] md:top-[20%] md:max-w-[28rem] md:px-0 md:text-left short:top-auto short:bottom-[6%] 2xl:max-w-[34rem]">
          <div ref={(el) => { panels.current[0] = el; }}>
            <p className="eyebrow text-[11px] text-[#f6b8c4] sm:text-[12px]">{site.street} · Shawnee, Kansas</p>
            <h1 className="h-display mt-3 text-[clamp(40px,min(7vw,13vh),136px)] short:mt-1">Come on <em className="text-[#f6b8c4]">in.</em></h1>
            <p className="mt-5 max-w-[36ch] rounded-lg border border-[#f6b8c4]/35 border-l-4 border-l-[#f6b8c4] bg-black/45 px-4 py-3 text-[15px] font-medium italic leading-relaxed text-[#fff5f7] shadow-[0_8px_24px_rgba(0,0,0,0.35)] backdrop-blur-sm max-md:mx-auto sm:text-[17px] md:text-[18px] short:hidden">&ldquo;Fashion is what you buy, style is what you do with it.&rdquo;</p>
            {!tourDone && (
              <div className="mt-6 flex items-center gap-3 max-md:justify-center short:mt-3">
                <span className="grid h-10 w-7 place-items-start justify-center rounded-full border border-white/60 pt-2"><span className="h-2.5 w-1 animate-bounce rounded-full bg-white" /></span>
                <span className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/70">Scroll</span>
              </div>
            )}
          </div>
        </div>

        {/* stage 2: the door */}
        <div ref={(el) => { panels.current[1] = el; }} className="absolute bottom-[10%] left-5 right-5 max-w-[30rem] [text-shadow:0_2px_18px_rgba(0,0,0,.55)] sm:bottom-[12%] sm:left-10 sm:right-auto lg:left-16 2xl:max-w-[38rem] short:bottom-[8%]">
          <p className="eyebrow text-[11px] text-[#f6b8c4] sm:text-[12px]">Inside</p>
          <h2 className="h-display mt-3 text-[clamp(32px,min(4.6vw,11vh),92px)] drop-shadow-[0_4px_24px_rgba(0,0,0,.4)] short:mt-1">Every dress, <em>picked by hand.</em></h2>
          <p className="mt-4 text-[15px] text-white/85 sm:text-base short:hidden">Ball gowns, mermaids, chiffon and sequins, and coats to wear over them.</p>
        </div>

        {/* stage 3: the racks */}
        <div ref={(el) => { panels.current[2] = el; }} className="absolute bottom-[10%] left-5 right-5 max-w-[30rem] text-right [text-shadow:0_2px_18px_rgba(0,0,0,.55)] sm:bottom-[12%] sm:left-auto sm:right-10 lg:right-16 2xl:max-w-[38rem] short:bottom-[8%] max-sm:ml-auto">
          <p className="eyebrow text-[11px] text-[#f6b8c4] sm:text-[12px]">The racks</p>
          <h2 className="h-display mt-3 text-[clamp(32px,min(4.6vw,11vh),92px)] drop-shadow-[0_4px_24px_rgba(0,0,0,.4)] short:mt-1">Pieces you won&apos;t see <em>on everyone else.</em></h2>
        </div>

        {/* stage 4: fitting room */}
        <div ref={(el) => { panels.current[3] = el; }} className="absolute inset-x-0 bottom-[7%] px-5 text-center [text-shadow:0_2px_20px_rgba(0,0,0,.6)] short:bottom-[5%]">
          <h2 className="h-display text-[clamp(34px,min(5.6vw,12vh),112px)] drop-shadow-[0_4px_24px_rgba(0,0,0,.45)]">Your fitting room <em className="text-[#f6b8c4]">is ready.</em></h2>
          <div className="mx-auto mt-6 flex max-w-xs flex-col gap-2 sm:mt-7 sm:max-w-none sm:flex-row sm:justify-center sm:gap-3 short:mt-3 short:max-w-none short:flex-row short:justify-center max-sm:[&>*]:min-h-[46px] max-sm:[&>*]:px-5 short:[&>*]:min-h-[42px] short:[&>*]:px-5">
            <button onClick={() => window.dispatchEvent(new Event('styleme:open'))} className="btn bg-[#f6b8c4] text-ink hover:bg-white">Style me</button>
            <Link href="/try-on/" className="btn-light">Try on</Link>
            <Link href="/studio/" className="btn border border-white/70 text-white hover:bg-white hover:text-ink">Design yours</Link>
          </div>
        </div>

        {/* stage 5: inside the 360° fitting room. Phones: a compact strip along the bottom */}
        <div ref={(el) => { panels.current[4] = el; }} className="absolute bottom-3 left-3 right-3 sm:bottom-5 sm:left-10 sm:right-auto 2xl:left-16 short:bottom-2 short:left-3">
          <div className="rounded-2xl bg-[#f3f1ed]/90 p-3 text-ink shadow-[0_16px_40px_rgba(20,14,18,0.12)] backdrop-blur-md sm:max-w-[23rem] sm:p-5 2xl:max-w-[26rem] short:max-w-[20rem] short:p-3">
            <p className="eyebrow text-[11px] text-wine sm:text-[12px]">360° fitting room · {fitIdx + 1} of {FITTING.length}</p>
            <h2 className="h-display mt-2 hidden text-[clamp(30px,3.6vw,56px)] leading-[0.95] sm:block short:hidden">Turn it <em className="text-wine">around.</em></h2>
            <p className="mt-2 hidden text-[14px] leading-relaxed text-mute sm:block short:hidden">Keep scrolling to turn each dress 360° and glide to the next one, or drag to spin.</p>
            <div className="mt-2 flex flex-wrap gap-1.5 sm:mt-4 sm:gap-2 short:mt-2" role="group" aria-label="Choose a dress">
              {FITTING.map((p, i) => (
                <button key={p.slug} onClick={() => {
                  const s = stRef.current;
                  if (s) window.scrollTo({ top: s.start + (s.end - s.start) * (0.54 + (0.15 + ((i + 0.25) / FITTING.length) * 0.85) * 0.46), behavior: 'smooth' });
                }} aria-pressed={fitIdx === i} aria-label={p.name} title={p.name}
                  className={`grid h-9 w-9 place-items-center rounded-full border bg-white/80 transition-all sm:h-10 sm:w-10 ${fitIdx === i ? 'scale-110 border-ink' : 'border-transparent hover:border-ink/30'}`}>
                  <span className="h-6 w-6 rounded-full shadow-inner ring-1 ring-black/10 sm:h-7 sm:w-7" style={{ background: swatch(p) }} />
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 sm:mt-4 sm:flex-wrap short:mt-2">
              <div className="min-w-0">
                <p className="truncate font-display text-[18px] leading-tight sm:text-[22px]">{(FITTING[fitIdx] ?? FITTING[0]).name}</p>
                <p className="text-xs text-mute">{money((FITTING[fitIdx] ?? FITTING[0]).price)} · {(FITTING[fitIdx] ?? FITTING[0]).colour}</p>
              </div>
              <Link href={`/product/${(FITTING[fitIdx] ?? FITTING[0]).slug}/`} className="btn-dark shrink-0 !min-h-[40px] !px-4 !py-2 !text-[11px] sm:!min-h-[52px] sm:!px-8 short:!min-h-[38px]">View dress</Link>
            </div>
            <div className="mt-2 flex items-center gap-3 sm:mt-3" aria-hidden="true">
              <div className="h-px flex-1 bg-ink/15"><div className="h-px bg-wine" style={{ width: `${(fitDeg / 360) * 100}%` }} /></div>
              <span className="w-9 text-right text-xs tabular-nums text-mute">{fitDeg}°</span>
            </div>
          </div>
        </div>

        <div className="absolute right-4 top-1/2 hidden h-40 w-px -translate-y-1/2 bg-white/25 md:block" aria-hidden="true">
          <div ref={bar} className="h-full w-px origin-top bg-[#f6b8c4]" style={{ transform: 'scaleY(0)' }} />
        </div>
        {showSkipTour && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              skip();
            }}
            className="pointer-events-auto absolute right-3 top-3 z-[60] min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-white/35 bg-[#1a1218] px-5 py-3 text-[13px] font-bold tracking-wide text-white shadow-[0_8px_24px_rgba(0,0,0,0.45)] hover:border-[#f6b8c4] hover:bg-wine sm:right-5 sm:top-5 sm:px-6 sm:text-[14px]"
          >
            Skip the tour ↓
          </button>
        )}
      </section>
    </div>
  );
}
