'use client';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import Img from './Img';
import { useBag } from './BagProvider';
import { Product, SIZES, money, productHref } from '@/data/products';
import Viewer360 from './dress/Viewer360';

type Props = { product: Product; from: DOMRect | null; onClose: (done: () => void) => void; closing: boolean };

/** "Lift it off the rack": the photo flies from its hanger into this panel. */
export default function QuickView({ product, from, onClose, closing }: Props) {
  const { add, setOpen } = useBag();
  const [size, setSize] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [added, setAdded] = useState(false);
  const [mode, setMode] = useState<'photo' | '360'>('photo');
  const pic = useRef<HTMLDivElement>(null);
  const info = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const flipFrom = () => {
    if (!from || !pic.current) return { x: 0, y: 40, scale: 0.9 };
    const to = pic.current.getBoundingClientRect();
    return {
      x: from.left + from.width / 2 - (to.left + to.width / 2),
      y: from.top + from.height / 2 - (to.top + to.height / 2),
      scale: from.width / to.width,
    };
  };

  useLayoutEffect(() => {
    document.body.style.overflow = 'hidden';
    closeBtn.current?.focus({ preventScroll: true });
    if (reduce) return;
    const f = flipFrom();
    gsap.fromTo(pic.current, { ...f, rotate: -3 }, { x: 0, y: 0, scale: 1, rotate: 0, duration: 0.9, ease: 'expo.out' });
    gsap.fromTo(shade.current, { opacity: 0 }, { opacity: 1, duration: 0.5 });
    gsap.fromTo(info.current, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.2, ease: 'expo.out' });
    return () => { document.body.style.overflow = ''; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!closing) return;
    const done = () => { document.body.style.overflow = ''; };
    if (reduce) { onClose(done); return; }
    const f = flipFrom();
    gsap.to(info.current, { opacity: 0, duration: 0.2 });
    gsap.to(shade.current, { opacity: 0, duration: 0.5 });
    gsap.to(pic.current, { ...f, rotate: 2, duration: 0.6, ease: 'power3.inOut', onComplete: () => onClose(done) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing]);

  const requestClose = () => onClose(() => { document.body.style.overflow = ''; });
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') requestClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  const addToBag = () => {
    if (!size) { setMsg('Please choose a size'); gsap.fromTo('.qv-sizes', { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,0.3)' }); return; }
    if (added) { setOpen(true); return; }
    add(product.slug, size);
    setAdded(true);
    setMsg('');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="qv-name"
      onClick={(e) => { if ((e.target as HTMLElement).dataset.close !== undefined) requestClose(); }}>
      <div ref={shade} className="fixed inset-0 bg-sand/95 backdrop-blur-sm" data-close />
      <div className="relative mx-auto grid min-h-full max-w-[1180px] items-center gap-8 px-5 py-20 md:grid-cols-2 md:gap-14 md:px-10" data-close>
        <div ref={pic} className="relative mx-auto w-full max-w-[460px] will-change-transform">
          <svg viewBox="0 0 200 60" className={`mx-auto -mb-1 block w-[52%] transition-opacity ${mode === '360' ? 'opacity-0' : ''}`} aria-hidden="true">
            <path d="M100 58 V40 C100 30 112 28 112 16 C112 4 92 2 90 15" fill="none" stroke="#9a9294" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M100 46 L10 60 H190 Z" fill="#8a5a3a" />
          </svg>
          <div className={`overflow-hidden ${mode === 'photo' ? 'hanger-card shadow-[0_40px_80px_-30px_#14111266]' : 'bg-white/60'}`}>
            {mode === 'photo' ? (
              <Img id={product.img} alt={product.alt} w={1000} sizes="(min-width:768px) 40vw, 90vw" className="aspect-[3/4] w-full object-cover" priority />
            ) : (
              <Viewer360 p={product} className="aspect-[3/4] w-full" />
            )}
          </div>
          <div className="mt-4 flex justify-center gap-1 rounded-full" role="group" aria-label="View">
            {(['photo', '360'] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m}
                className={`h-10 rounded-full px-5 text-[13px] font-semibold transition-colors ${mode === m ? 'bg-ink text-white' : 'bg-white hover:bg-white/70'}`}>
                {m === 'photo' ? 'Photo' : 'Turn it around · 360°'}
              </button>
            ))}
          </div>
        </div>

        <div ref={info} className="relative">
          <button ref={closeBtn} onClick={requestClose} className="absolute -top-2 right-0 h-11 w-11 text-3xl leading-none" aria-label="Put it back on the rack">&times;</button>
          <p className="eyebrow text-wine">{product.category}{product.isNew ? ' · New in' : ''}</p>
          <h2 id="qv-name" className="h-display mt-4 pr-12 text-[clamp(40px,5vw,64px)]">{product.name}</h2>
          <p className="mt-4 text-xl font-medium">{money(product.price)}</p>
          <p className="mt-6 max-w-[46ch] leading-relaxed text-mute">{product.desc}</p>
          <p className="mb-3 mt-8 text-sm font-semibold">Size</p>
          <div className="qv-sizes flex flex-wrap gap-2">
            {SIZES.map((s) => (
              <button key={s} onClick={() => { setSize(s); setAdded(false); setMsg(''); }} aria-pressed={size === s} disabled={product.soldOut?.includes(s)}
                title={product.soldOut?.includes(s) ? 'Sold out' : undefined}
                className={`h-12 min-w-[56px] border px-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:border-ink/10 disabled:text-ink/30 disabled:line-through disabled:hover:bg-transparent disabled:hover:text-ink/30 ${size === s ? 'border-ink bg-ink text-white' : 'border-ink/20 hover:border-ink'}`}>{s}</button>
            ))}
          </div>
          <p className="mt-3 h-5 text-sm font-medium text-wine" aria-live="polite">{msg}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button onClick={addToBag} className="btn-dark flex-1">{added ? 'Added · View bag' : 'Add to bag'}</button>
            <Link href={productHref(product.slug)} className="btn-line">Full details</Link>
          </div>
          <p className="mt-6 text-sm text-mute">Reserve online, try it on at 6435 Quivira Rd.</p>
        </div>
      </div>
    </div>
  );
}
