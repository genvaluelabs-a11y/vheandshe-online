'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import Img from './Img';
import { useBag } from './BagProvider';
import { SIZES, money, productHref, type Product, type Tone, type Vibe } from '@/data/products';
import { useCatalog } from '@/lib/catalog';
import { site } from '@/data/site';

const Dress3D = dynamic(() => import('./dress/Dress3D'), { ssr: false, loading: () => <div className="h-full w-full" /> });

type Occ = 'everyday' | 'date' | 'wedding' | 'gala';
type Answers = { occ?: Occ; vibe?: Vibe; tone?: Tone };

const STEPS = [
  {
    key: 'occ' as const,
    q: 'Where are you going?',
    opts: [
      { v: 'everyday', t: 'Everyday', d: 'Brunch, errands, the farmers market', sw: ['#e9c9a8', '#f6ece2'] },
      { v: 'date', t: 'Date night', d: 'Dinner, drinks, first impressions', sw: ['#b3121f', '#5a0f1d'] },
      { v: 'wedding', t: 'Wedding guest', d: 'Ceremony to dance floor', sw: ['#b7a0d8', '#dfe8f3'] },
      { v: 'gala', t: 'The big night', d: 'Gala, prom, milestone birthday', sw: ['#a9abb3', '#141214'] },
    ],
  },
  {
    key: 'vibe' as const,
    q: 'Pick your vibe.',
    opts: [
      { v: 'romantic', t: 'Romantic', d: 'Soft, floaty, a little dreamy', sw: ['#f3c6cf', '#e7a9b8'] },
      { v: 'bold', t: 'Bold', d: 'Turn heads when you walk in', sw: ['#b3121f', '#141214'] },
      { v: 'easy', t: 'Effortless', d: 'Comfortable and still put together', sw: ['#eadcc4', '#9fb7c9'] },
      { v: 'classic', t: 'Classic', d: 'Clean lines that never date', sw: ['#141214', '#f3efe6'] },
    ],
  },
  {
    key: 'tone' as const,
    q: 'And the color?',
    opts: [
      { v: 'light', t: 'Light & airy', d: 'Pastels, ivory, silver', sw: ['#f4efe5', '#b7a0d8'] },
      { v: 'dark', t: 'Dark & dramatic', d: 'Black, navy, deep wine', sw: ['#121a33', '#5a0f1d'] },
      { v: 'red', t: 'Red hot', d: 'Scarlet, poppy, ember', sw: ['#c51f2c', '#a3341d'] },
      { v: 'print', t: 'Prints', d: 'Florals and polka dots', sw: ['#3d63a8', '#f3f1ed'] },
    ],
  },
];

function score(p: Product, a: Answers) {
  let s = 0;
  const white = p.tone.includes('white');
  if (a.occ === 'everyday') s += p.occasion === 'everyday' ? 4 : p.category === 'Evening' ? -3 : 0;
  if (a.occ === 'date') s += p.occasion === 'date-night' ? 4 : p.occasion === 'evening' ? 1 : 0;
  if (a.occ === 'wedding') s += (white ? -10 : 0) + (p.occasion !== 'everyday' ? 3 : 1) + (p.category === 'Maxi' || p.category === 'Midi' ? 1 : 0);
  if (a.occ === 'gala') s += p.category === 'Evening' ? 5 : p.category === 'Maxi' ? 2 : -2;
  if (a.vibe && p.vibe.includes(a.vibe)) s += p.vibe[0] === a.vibe ? 3 : 2;
  if (a.tone && p.tone.includes(a.tone)) s += 3;
  return s + p.price / 10000;
}

const reasonText = (p: Product, a: Answers) => {
  const occ = { everyday: 'every day', date: 'date night', wedding: 'wedding season', gala: 'the big night' }[a.occ || 'everyday'];
  const bits = [`Made for ${occ}`];
  if (a.vibe && p.vibe.includes(a.vibe)) bits.push(`${a.vibe === 'easy' ? 'effortless' : a.vibe} through and through`);
  if (a.tone && p.tone.includes(a.tone)) bits.push(a.tone === 'print' ? 'in the print you wanted' : `in the ${a.tone === 'red' ? 'red' : a.tone} tones you picked`);
  if (a.occ === 'wedding') bits.push('and never white, so the bride stays the bride');
  return bits.join(', ') + '.';
};

export default function StyleMe() {
  const { dresses } = useCatalog();
  // the quiz only suggests dresses that are in stock in at least one size
  const products = dresses.filter((p) => !SIZES.every((s) => p.soldOut?.includes(s)));
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [ans, setAns] = useState<Answers>({});
  const [phase, setPhase] = useState<'quiz' | 'shuffle' | 'result'>('quiz');
  const [result, setResult] = useState<Product[]>([]);
  const [size, setSize] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [copied, setCopied] = useState(false);
  const { add, setOpen: openBag } = useBag();
  const root = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const last = useRef<HTMLElement | null>(null);

  const reset = () => { setStep(0); setAns({}); setPhase('quiz'); setResult([]); setSize(null); setAdded(false); setCopied(false); };

  useEffect(() => {
    const on = () => { last.current = document.activeElement as HTMLElement; reset(); setOpen(true); };
    window.addEventListener('styleme:open', on);
    return () => window.removeEventListener('styleme:open', on);
  }, []);

  const close = useCallback(() => {
    if (!root.current) { setOpen(false); return; }
    gsap.to(root.current, { clipPath: 'circle(0% at 50% 50%)', duration: 0.6, ease: 'expo.inOut', onComplete: () => { setOpen(false); last.current?.focus?.(); } });
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    if (root.current) gsap.fromTo(root.current, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(150% at 50% 50%)', duration: 0.9, ease: 'expo.inOut' });
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', k); };
  }, [open, close]);

  useEffect(() => {
    if (!open || phase !== 'quiz') return;
    gsap.fromTo('.sm-anim', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.06, ease: 'expo.out' });
  }, [step, open, phase]);

  const choose = (key: keyof Answers, v: string) => {
    const next = { ...ans, [key]: v } as Answers;
    setAns(next);
    if (step < STEPS.length - 1) { setStep(step + 1); return; }
    const ranked = [...products].sort((a, b) => score(b, next) - score(a, next));
    setResult(ranked.slice(0, 3));
    setPhase('shuffle');
  };

  // the rack shuffles and lands on the winner
  useEffect(() => {
    if (phase !== 'shuffle' || !strip.current || !result[0]) return;
    const el = strip.current;
    const cardW = el.firstElementChild ? (el.firstElementChild as HTMLElement).offsetWidth + 16 : 216;
    const landIndex = 3 * products.length + products.findIndex((p) => p.slug === result[0].slug);
    const center = (el.parentElement?.clientWidth || 800) / 2 - cardW / 2 + 8;
    gsap.set(el, { x: 0 });
    gsap.to(el, {
      x: -(landIndex * cardW) + center,
      duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 3.2,
      ease: 'power4.out',
      onComplete: () => { setTimeout(() => setPhase('result'), 450); },
    });
  }, [phase, result]);

  useEffect(() => {
    if (phase === 'result') gsap.fromTo('.sm-res', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08, ease: 'expo.out' });
  }, [phase]);

  if (!open) return null;
  const win = result[0];
  const reel = [...products, ...products, ...products, ...products, ...products];

  const share = async () => {
    const url = `${window.location.origin}${productHref(win.slug)}`;
    const text = `My ${site.name} dress: ${win.name}`;
    try {
      if (navigator.share) { await navigator.share({ title: text, text, url }); return; }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
    } catch { /* user cancelled */ }
  };

  return (
    <div ref={root} className="fixed inset-0 z-[70] overflow-y-auto bg-wine text-white" role="dialog" aria-modal="true" aria-label="Style me">
      <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-[#8d2236] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-52 -left-40 h-[520px] w-[520px] rounded-full bg-[#3d0b15] blur-3xl" />
      <div className="relative flex min-h-full flex-col">
        <div className="wrap flex items-center justify-between py-5">
          <p className="font-display text-[26px]">Style me</p>
          <div className="flex items-center gap-2">
            {phase === 'quiz' && STEPS.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all duration-500 ${i <= step ? 'w-8 bg-white' : 'w-3 bg-white/30'}`} />
            ))}
            <button onClick={close} className="ml-4 h-11 w-11 text-3xl leading-none" aria-label="Close">&times;</button>
          </div>
        </div>

        {phase === 'quiz' && (
          <div className="wrap flex flex-1 flex-col justify-center pb-16">
            {step > 0 && (
              <button onClick={() => setStep(step - 1)} className="sm-anim mb-6 self-start text-sm text-white/70 underline underline-offset-4">&larr; Back</button>
            )}
            <p className="sm-anim eyebrow text-[#f6b8c4]">Question {step + 1} of 3</p>
            <h2 className="sm-anim h-display mt-4 text-[clamp(48px,8vw,120px)]">{STEPS[step].q}</h2>
            <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS[step].opts.map((o) => (
                <button key={o.v} onClick={() => choose(STEPS[step].key, o.v)}
                  className="sm-anim group relative overflow-hidden border border-white/25 p-6 text-left transition-colors duration-300 hover:border-white hover:bg-white hover:text-ink">
                  <span className="mb-8 flex">
                    {o.sw.map((c, i) => <span key={i} className="-mr-2 h-10 w-10 rounded-full ring-2 ring-wine transition-transform duration-500 group-hover:translate-x-1 group-hover:ring-white" style={{ background: c }} />)}
                  </span>
                  <span className="block font-display text-[32px] leading-none">{o.t}</span>
                  <span className="mt-2 block text-sm opacity-75">{o.d}</span>
                  <span className="absolute right-5 top-6 text-xl opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100">&rarr;</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {phase === 'shuffle' && (
          <div className="flex flex-1 flex-col justify-center overflow-hidden pb-16">
            <p className="wrap eyebrow text-center text-[#f6b8c4]">Flipping through the rack for you</p>
            <div className="relative mt-10 h-[256px] w-full overflow-hidden sm:h-[310px]">
              <div className="pointer-events-none absolute left-1/2 top-0 z-10 h-full w-[208px] -translate-x-1/2 border-2 border-[#f6b8c4] sm:w-[248px]" />
              <div ref={strip} className="flex gap-4 px-2 will-change-transform">
                {reel.map((p, i) => (
                  <div key={i} className="w-[192px] shrink-0 sm:w-[232px]">
                    <Img id={p.img} alt="" w={400} sizes="232px" className="aspect-[3/4] w-full object-cover" priority={i < 12} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {phase === 'result' && win && (
          <div className="wrap grid flex-1 items-center gap-8 pb-16 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
            <div className="sm-res relative h-[52svh] min-h-[360px] lg:h-[74svh]">
              <div className="absolute inset-0 rounded-[40%_40%_6px_6px] bg-gradient-to-b from-[#f7e8e4] to-[#ecd2cd]" />
              <Dress3D model={win.model} className="h-full w-full" autoRotate wheel={false} />
            </div>
            <div>
              <p className="sm-res eyebrow text-[#f6b8c4]">Your dress</p>
              <h2 className="sm-res h-display mt-4 break-words text-[clamp(38px,6.5vw,100px)]">{win.name}</h2>
              <p className="sm-res mt-4 text-2xl">{money(win.price)}</p>
              <p className="sm-res mt-5 max-w-[46ch] text-[17px] leading-relaxed text-white/85">{reasonText(win, ans)}</p>
              <div className="sm-res mt-8 flex flex-wrap gap-2">
                {SIZES.map((s) => (
                  <button key={s} onClick={() => { setSize(s); setAdded(false); }} aria-pressed={size === s}
                    className={`h-12 min-w-[52px] border px-3 text-sm font-semibold ${size === s ? 'border-white bg-white text-ink' : 'border-white/30 hover:border-white'}`}>{s}</button>
                ))}
              </div>
              <div className="sm-res mt-5 flex flex-wrap gap-3">
                <button
                  onClick={() => { if (!size) return; if (added) { close(); setTimeout(() => openBag(true), 650); return; } add(win.slug, size); setAdded(true); }}
                  disabled={!size}
                  className="btn bg-white text-ink hover:bg-[#f6b8c4] disabled:cursor-not-allowed disabled:opacity-50"
                >{added ? 'Added · View bag' : size ? 'Reserve in my size' : 'Pick a size'}</button>
                <Link href={productHref(win.slug)} onClick={close} className="btn border border-white/60 hover:bg-white hover:text-ink">See details</Link>
                <button onClick={share} className="btn border border-white/60 hover:bg-white hover:text-ink">{copied ? 'Link copied' : 'Share my dress'}</button>
              </div>
              <div className="sm-res mt-10 border-t border-white/20 pt-6">
                <p className="mb-4 text-sm text-white/70">Also on your rack</p>
                <div className="flex gap-4">
                  {result.slice(1).map((p) => (
                    <Link key={p.slug} href={productHref(p.slug)} onClick={close} className="group flex items-center gap-3">
                      <Img id={p.img} alt={p.alt} w={160} sizes="64px" className="aspect-[3/4] w-16 object-cover" />
                      <span><span className="block font-display text-lg leading-tight group-hover:underline">{p.name}</span><span className="text-sm text-white/70">{money(p.price)}</span></span>
                    </Link>
                  ))}
                </div>
              </div>
              <button onClick={reset} className="sm-res mt-8 text-sm text-white/70 underline underline-offset-4">Start over</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
