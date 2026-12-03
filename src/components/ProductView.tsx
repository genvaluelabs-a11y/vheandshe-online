'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import Img from './Img';
import { useBag } from './BagProvider';
import { Product, SIZES, money } from '@/data/products';
import { site } from '@/data/site';
import Viewer360 from './dress/Viewer360';
import WishButton from './WishButton';
import { useAccount } from '@/lib/account';
import { useCatalog } from '@/lib/catalog';

const cropViews = [
  { label: 'Full look', opts: '' },
  { label: 'Neckline detail', opts: '&crop=focalpoint&fp-y=0.3&fp-z=1.9' },
  { label: 'Skirt and hem', opts: '&crop=focalpoint&fp-y=0.72&fp-z=1.7' },
];

export default function ProductView({ p: initial }: { p: Product }) {
  // the store's latest edits (price, photos, sold-out sizes…) win over the built-in copy
  const p = useCatalog().find(initial.slug) ?? initial;
  const views = [
    { label: '360° view', id: p.img, opts: '' },
    ...(p.gallery?.length
      ? [{ label: 'Full look', id: p.img, opts: '' }, ...p.gallery.slice(0, 5).map((g, i) => ({ label: `Photo ${i + 2}`, id: g, opts: '' }))]
      // the zoomed crops only work on Unsplash photos; uploaded photos show as they are
      : (/^(\/|https?:)/.test(p.img) ? cropViews.slice(0, 1) : cropViews).map((v) => ({ ...v, id: p.img }))),
  ];
  const soldOutAll = SIZES.every((s) => p.soldOut?.includes(s));
  const { add, setOpen } = useBag();
  const [view, setView] = useState(0);
  const [size, setSize] = useState<string | null>(null);
  const { data: acctData } = useAccount();
  useEffect(() => { if (!size && acctData.sizes.dress) setSize(acctData.sizes.dress); }, [acctData.sizes.dress, size]);
  const [msg, setMsg] = useState('');
  const [added, setAdded] = useState(false);
  const main = useRef<HTMLDivElement>(null);
  const info = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.fromTo(main.current, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.3, ease: 'expo.inOut' })
      .from(info.current ? info.current.children : [], { y: 30, opacity: 0, duration: 1, stagger: 0.06 }, '-=0.8');
  }, []);

  const pick = (i: number) => {
    setView(i);
    if (main.current) gsap.fromTo(main.current, { opacity: 0.4 }, { opacity: 1, duration: 0.6, ease: 'power3.out' });
  };

  const addToBag = () => {
    if (size && p.soldOut?.includes(size)) { setMsg('That size is sold out'); return; }
    if (!size) { setMsg('Please choose a size'); return; }
    if (added) { setOpen(true); return; }
    add(p.slug, size);
    setAdded(true);
    setMsg('');
  };

  return (
    <div className="wrap grid gap-10 py-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-12">
      <div className="grid gap-4 self-start md:grid-cols-[88px_1fr]">
        <div className="order-2 flex gap-2 sm:gap-3 md:order-1 md:flex-col" role="group" aria-label="Photos">
          {views.map((v, i) => (
            <button key={v.label} onClick={() => pick(i)} aria-label={v.label} aria-pressed={view === i}
              className={`min-w-0 max-w-20 flex-1 overflow-hidden border-2 transition-colors md:w-full md:max-w-none md:flex-none ${view === i ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100'}`}>
              <span className="relative block">
                <Img id={v.id} alt="" w={200} opts={v.opts} sizes="88px" className="aspect-[3/4] w-full object-cover" />
                {i === 0 && <span className="absolute inset-0 grid place-items-center bg-ink/55 text-[13px] font-bold tracking-wide text-white">360°</span>}
              </span>
            </button>
          ))}
        </div>
        <div ref={main} className="order-1 overflow-hidden bg-sand md:order-2">
          {view === 0 ? (
            <Viewer360 p={p} className="aspect-[3/4] w-full bg-gradient-to-b from-[#f6f1ec] to-sand" />
          ) : (
            <Img key={view} id={views[Math.min(view, views.length - 1)].id} alt={`${p.alt}, ${views[Math.min(view, views.length - 1)].label.toLowerCase()}`} w={1400} opts={views[Math.min(view, views.length - 1)].opts} sizes="(min-width:1024px) 50vw, 100vw" priority className="aspect-[3/4] w-full object-cover" />
          )}
        </div>
      </div>

      <div className="lg:sticky lg:top-28 lg:self-start">
        <div ref={info}>
          <p className="eyebrow text-wine">{p.category}{p.isNew ? ' · New in' : ''}</p>
          <h1 className="h-display mt-4 break-words text-[clamp(38px,5vw,76px)]">{p.name}</h1>
          <p className="mt-5 text-2xl font-medium">{money(p.price)}</p>
          {p.deal && <p className="mt-3 inline-block bg-wine px-3 py-1.5 text-[12px] font-bold uppercase tracking-[0.14em] text-white">{site.deals[p.deal].label} deal · {site.deals[p.deal].price}</p>}
          <p className="mt-6 max-w-[48ch] text-[17px] leading-relaxed text-mute">{p.desc}</p>
          <div className="mt-10 flex items-center justify-between">
            <p className="text-sm font-semibold">Size</p>
            <p className="text-sm text-mute">Color: {p.colour}</p>
          </div>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {SIZES.map((s) => (
              <button key={s} onClick={() => { setSize(s); setAdded(false); setMsg(''); }} aria-pressed={size === s} disabled={p.soldOut?.includes(s)}
                title={p.soldOut?.includes(s) ? 'Sold out' : undefined}
                className={`h-14 border text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:border-ink/10 disabled:text-ink/30 disabled:line-through disabled:hover:border-ink/10 ${size === s ? 'border-ink bg-ink text-white' : 'border-ink/20 hover:border-ink'}`}>{s}</button>
            ))}
          </div>
          <p className="mt-3 h-5 text-sm font-medium text-wine" aria-live="polite">{soldOutAll ? 'Sold out in every size. Message us and we will tell you when it is back.' : msg}</p>
          <div className="mt-3 flex gap-2">
            <button onClick={addToBag} disabled={soldOutAll} className="btn-dark flex-1 disabled:cursor-not-allowed disabled:opacity-40">{soldOutAll ? 'Sold out' : added ? 'Added · View bag' : `Add to bag · ${money(p.price)}`}</button>
            <WishButton slug={p.slug} name={p.name} className="h-[52px] w-[52px] shrink-0 border border-ink/20 transition-colors hover:border-ink" />
          </div>
          {acctData.sizes.dress && size === acctData.sizes.dress && <p className="mt-2 text-[13px] text-mute">Pre-selected from your size profile.</p>}
          <div className="mt-5 flex items-start gap-3 bg-sand p-4 text-sm">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mt-0.5 shrink-0" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
            <p>Reserve online and try it on at <strong>{site.street}, Shawnee</strong>. Pay only when you pick up.</p>
          </div>

          <a href={`/try-on/?item=${p.slug}`} className="mt-4 flex items-center justify-between bg-ink p-4 text-sm text-white transition-colors hover:bg-wine">
            <span><strong className="font-semibold">Try it on</strong> <span className="text-white/70">{p.outer ? 'Layer it over any dress.' : 'Add a coat and build the look.'}</span></span>
            <span aria-hidden="true">&rarr;</span>
          </a>
          <a href={`/studio/?from=${p.slug}`} className="mt-4 flex items-center justify-between border border-ink/15 p-4 text-sm transition-colors hover:border-ink">
            <span><strong className="font-semibold">Want it in another color?</strong> <span className="text-mute">Redesign this dress in the studio.</span></span>
            <span aria-hidden="true">&rarr;</span>
          </a>
          <div className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
            {[
              ['Details', <ul key="d" className="list-disc space-y-1 pl-5">{p.details.map((d) => <li key={d}>{d}</li>)}</ul>],
              ['Size and fit', <p key="s">True to size. Unsure between two? Reserve both and try them on in store.</p>],
              ['Pickup', <p key="p">Reserved pieces are held at {site.street}, {site.city}. We&apos;ll email you when yours is ready.</p>],
            ].map(([t, body], i) => (
              <details key={t as string} className="group py-5" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[20px] sm:text-[22px]">
                  <span className="min-w-0">{t}</span>
                  <span className="shrink-0 text-xl transition-transform duration-300 group-open:rotate-45">+</span>
                </summary>
                <div className="pt-4 text-mute">{body}</div>
              </details>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
