'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import Img from './Img';
import { useBag } from './BagProvider';
import { useAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth/AuthProvider';
import { money, productHref, SIZES, type Product } from '@/data/products';
import { useCatalog } from '@/lib/catalog';

const Dress3D = dynamic(() => import('./dress/Dress3D'), { ssr: false, loading: () => <div className="h-full w-full" /> });

const TAB_KEYS = [
  { key: 'all', label: 'All' },
  { key: 'dresses', label: 'Dresses' },
  { key: 'outerwear', label: 'Outerwear' },
] as const;
type TabKey = (typeof TAB_KEYS)[number]['key'];

/** Virtual try-on: arrows swap the garment on the model, tabs filter, size + add to bag opens the cart here. */
export default function TryOn() {
  const { add, setOpen } = useBag();
  const [tab, setTab] = useState<TabKey>('all');
  const { products, dresses, outerwear, find: findProduct, live } = useCatalog();
  const TABS = useMemo(() => TAB_KEYS.map((t) => ({ ...t, list: t.key === 'all' ? products : t.key === 'dresses' ? dresses : outerwear })), [products, dresses, outerwear]);
  const start = findProduct('noir-satin-column') ?? dresses[0];
  const [dress, setDress] = useState<Product>(start);
  const [coat, setCoat] = useState<Product | null>(null);
  const [focus, setFocus] = useState<Product>(start);
  const [size, setSize] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const ext = useRef(0);
  const acct = useAccount();
  const { user } = useAuth();
  const [lookSaved, setLookSaved] = useState(false);
  useEffect(() => { if (!size && acct.data.sizes.dress) setSize(acct.data.sizes.dress); }, [acct.data.sizes.dress, size]);
  useEffect(() => { setLookSaved(false); }, [dress, coat]);
  const busy = useRef(false);
  const nameRef = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);

  const list = useMemo(() => TABS.find((t) => t.key === tab)!.list, [tab, TABS]);
  // a full ball-gown skirt can't sit under a coat, so show it as a slimmer A-line while a coat is on
  const slimmed = !!coat && dress.model.cut === 'ball';
  const dressModel = useMemo(() => (slimmed ? { ...dress.model, cut: 'maxi' as const } : dress.model), [dress, slimmed]);
  const index = Math.max(0, list.findIndex((p) => p.slug === focus.slug));

  // deep link: /try-on/?item=slug (waits for the live catalogue so newly added pieces work too)
  const linked = useRef(false);
  useEffect(() => {
    if (!live || linked.current) return;
    linked.current = true;
    const q = new URLSearchParams(window.location.search);
    const p = findProduct(q.get('item') || '');
    const o = findProduct(q.get('outer') || '');
    if (p) { if (p.outer) setCoat(p); else setDress(p); setFocus(p); if (p.outer) setTab('outerwear'); }
    if (o?.outer) setCoat(o);
  }, [live, findProduct]);

  /** put a garment on the model with a quick twirl */
  const wear = useCallback((p: Product, dir = 1) => {
    if (busy.current) return;
    const apply = () => { if (p.outer) setCoat(p); else setDress(p); setFocus(p); setMsg(''); };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { apply(); return; }
    busy.current = true;
    const proxy = { a: 0 };
    let swapped = false;
    gsap.to(proxy, {
      a: dir * Math.PI * 2, duration: 1.05, ease: 'power2.inOut',
      onUpdate: () => {
        ext.current = proxy.a;
        if (!swapped && Math.abs(proxy.a) > Math.PI * 0.85) { swapped = true; apply(); }
      },
      onComplete: () => { ext.current = 0; busy.current = false; },
    });
    if (nameRef.current) gsap.fromTo(nameRef.current, { y: 0, opacity: 1 }, { y: -16, opacity: 0, duration: 0.35, yoyo: true, repeat: 1, ease: 'power2.in' });
  }, []);

  const step = useCallback((d: number) => {
    const next = list[(index + d + list.length) % list.length];
    wear(next, d);
  }, [list, index, wear]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [role="img"]')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [step]);

  useEffect(() => {
    const el = strip.current?.querySelector<HTMLElement>(`[data-slug="${focus.slug}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [focus, tab]);

  const chooseTab = (k: TabKey) => {
    setTab(k);
    const l = TABS.find((t) => t.key === k)!.list;
    if (!l.some((p) => p.slug === focus.slug)) {
      const first = k === 'outerwear' ? (coat ?? l[0]) : k === 'dresses' ? dress : l[0];
      wear(first, 1);
    }
  };

  const addOne = (p: Product) => {
    if (!size) { setMsg('Choose a size first'); gsap.fromTo('.to-sizes', { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,0.3)' }); return; }
    if (p.soldOut?.includes(size)) { setMsg(`${p.name} is sold out in ${size}`); return; }
    add(p.slug, size);
    setOpen(true);
  };
  const addLook = () => {
    if (!size) { setMsg('Choose a size first'); gsap.fromTo('.to-sizes', { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,0.3)' }); return; }
    add(dress.slug, size);
    if (coat) add(coat.slug, size);
    setOpen(true);
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#f7f1ec] to-sand">
      <div className="wrap grid min-h-[calc(100svh-110px)] gap-6 py-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10 lg:py-8">
        {/* stage */}
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-wine">Virtual try-on</p>
              <h1 className="h-display mt-2 text-[clamp(36px,4.4vw,64px)]">Try it <em className="text-wine">on.</em></h1>
            </div>
            <div className="flex rounded-full bg-white p-1 shadow-sm" role="tablist" aria-label="Filter garments">
              {TABS.map((t) => (
                <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => chooseTab(t.key)}
                  className={`h-10 rounded-full px-5 text-[13px] font-semibold transition-colors ${tab === t.key ? 'bg-ink text-white' : 'hover:bg-sand'}`}>
                  {t.label} <span className={`ml-1 text-[11px] ${tab === t.key ? 'text-white/60' : 'text-mute'}`}>{t.list.length}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="relative mt-4 h-[56svh] min-h-[380px] lg:h-auto lg:flex-1">
            <div className="pointer-events-none absolute inset-x-[12%] bottom-[4%] top-[2%] rounded-t-full border border-white/70 bg-gradient-to-b from-white/70 to-white/10" />
            <Dress3D model={dressModel} outer={coat?.outer ?? null} external={ext} className="h-full w-full" autoRotate wheel />
            <button onClick={() => step(-1)} aria-label="Previous garment"
              className="absolute left-0 top-1/2 z-10 grid h-14 w-14 -translate-y-1/2 place-items-center rounded-full bg-white text-xl shadow-[0_10px_30px_-10px_#0004] transition-transform hover:scale-110 sm:h-16 sm:w-16">&larr;</button>
            <button onClick={() => step(1)} aria-label="Next garment"
              className="absolute right-0 top-1/2 z-10 grid h-14 w-14 -translate-y-1/2 place-items-center rounded-full bg-white text-xl shadow-[0_10px_30px_-10px_#0004] transition-transform hover:scale-110 sm:h-16 sm:w-16">&rarr;</button>
          </div>

          <div ref={nameRef} className="mt-2 text-center">
            <p className="text-sm text-mute">{index + 1} / {list.length} · {focus.category}</p>
            <p className="font-display text-[30px] leading-tight">{focus.name} <span className="font-sans text-lg text-mute">{money(focus.price)}</span></p>
          </div>

          <div ref={strip} className="no-bar mt-4 flex gap-2 overflow-x-auto pb-1" aria-label="All garments in this tab">
            {list.map((p) => {
              const on = p.slug === dress.slug || p.slug === coat?.slug;
              return (
                <button key={p.slug} data-slug={p.slug} onClick={() => wear(p, 1)} aria-label={`Try on ${p.name}`} aria-pressed={on}
                  className={`relative w-[64px] shrink-0 overflow-hidden border-2 transition-all ${p.slug === focus.slug ? 'border-ink' : on ? 'border-wine/60' : 'border-transparent opacity-75 hover:opacity-100'}`}>
                  <Img id={p.img} alt="" w={160} sizes="64px" className="aspect-[3/4] w-full object-cover" />
                  {on && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-wine" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* panel */}
        <aside className="self-start rounded-sm bg-white p-6 shadow-[0_30px_60px_-40px_#0005] lg:sticky lg:top-[96px] lg:p-8">
          <div className="flex gap-4">
            <Img id={focus.img} alt={focus.alt} w={240} sizes="88px" className="aspect-[3/4] w-[88px] shrink-0 object-cover" />
            <div className="min-w-0">
              <p className="eyebrow text-wine">Now trying{focus.isNew ? ' · New' : ''}</p>
              <h2 className="mt-2 font-display text-[28px] leading-tight">{focus.name}</h2>
              <p className="mt-1 text-mute">{focus.colour} · {money(focus.price)}</p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <p className="text-sm font-semibold">Size</p>
            <Link href={productHref(focus.slug)} className="text-sm text-mute underline underline-offset-4">Details</Link>
          </div>
          <div className="to-sizes mt-3 grid grid-cols-5 gap-2">
            {SIZES.map((s) => (
              <button key={s} onClick={() => { setSize(s); setMsg(''); }} aria-pressed={size === s}
                className={`h-12 border text-sm font-semibold transition-colors ${size === s ? 'border-ink bg-ink text-white' : 'border-ink/20 hover:border-ink'}`}>{s}</button>
            ))}
          </div>
          <p className="mt-2 h-5 text-sm font-medium text-wine" aria-live="polite">{msg}</p>
          <button onClick={() => addOne(focus)} className="btn-dark mt-2 w-full">Add to bag · {money(focus.price)}</button>

          <div className="mt-7 border-t border-ink/10 pt-6">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-mute">Your look</p>
            <ul className="mt-4 space-y-3">
              {[{ label: 'Dress', p: dress }, { label: 'Outerwear', p: coat }].map(({ label, p }) => (
                <li key={label} className="flex items-center gap-3">
                  {p ? <Img id={p.img} alt="" w={120} sizes="44px" className="aspect-[3/4] w-11 object-cover" /> : <span className="grid aspect-[3/4] w-11 place-items-center border border-dashed border-ink/25 text-mute">+</span>}
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] text-mute">{label}</p>
                    <p className="truncate font-medium">{p ? p.name : 'None yet'}</p>
                  </div>
                  {p ? (
                    <span className="flex items-center gap-3">
                      <span className="text-sm">{money(p.price)}</span>
                      {label === 'Outerwear' && <button onClick={() => { wear(dress, -1); setTimeout(() => setCoat(null), 450); }} className="text-sm text-mute underline underline-offset-4">Take off</button>}
                    </span>
                  ) : (
                    <button onClick={() => chooseTab('outerwear')} className="text-sm font-semibold text-wine underline underline-offset-4">Add a layer</button>
                  )}
                </li>
              ))}
            </ul>
            {slimmed && <p className="mt-3 text-[12px] text-mute">Full ball-gown skirts are shown slimmer under a coat.</p>}
            <button
              onClick={() => {
                if (!user) { window.location.href = `/account/sign-in/?next=${encodeURIComponent(`/try-on/?item=${dress.slug}${coat ? `&outer=${coat.slug}` : ''}`)}`; return; }
                acct.saveLook(dress.slug, coat?.slug ?? null); setLookSaved(true);
              }}
              className="mt-5 flex w-full items-center justify-center gap-2 text-sm font-semibold underline underline-offset-4"
            >{lookSaved ? 'Saved to your account' : user ? 'Save this look' : 'Sign in to save this look'}</button>
            {coat && (
              <button onClick={addLook} className="btn-line mt-5 w-full">Add the full look · {money(dress.price + coat.price)}</button>
            )}
          </div>
          <p className="mt-6 text-sm text-mute">Arrows or ← → keys swap the garment. Drag the model to turn her around.</p>
        </aside>
      </div>
    </section>
  );
}
