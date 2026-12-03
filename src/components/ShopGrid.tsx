'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import ProductCard from './ProductCard';
import { categories } from '@/data/products';
import { useCatalog } from '@/lib/catalog';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { site } from '@/data/site';

const filters = [
  { key: 'all', label: 'All' },
  { key: 'new', label: 'New in' },
  ...categories.map((c) => ({ key: c.toLowerCase(), label: c })),
  { key: 'everyday', label: 'Everyday' },
  { key: 'date-night', label: 'Date night' },
  { key: 'deals', label: 'Deals' },
  { key: 'clearance', label: 'Clearance' },
];
const sorts = { featured: 'Featured', low: 'Price: low to high', high: 'Price: high to low' } as const;

export default function ShopGrid() {
  const [f, setF] = useState('all');
  const [sort, setSort] = useState<keyof typeof sorts>('featured');
  const grid = useRef<HTMLDivElement>(null);
  const { products } = useCatalog();
  const params = useSearchParams();

  useEffect(() => {
    setF(params.get('c') || 'all');
  }, [params]);

  const list = useMemo(() => {
    const l = products.filter((p) =>
      f === 'all' ? true
        : f === 'new' ? p.isNew
        : f === 'deals' ? !!p.deal
        : f === 'clearance' ? p.deal === 'clearance'
        : p.category.toLowerCase() === f || p.occasion === f,
    );
    if (sort === 'low') return [...l].sort((a, b) => a.price - b.price);
    if (sort === 'high') return [...l].sort((a, b) => b.price - a.price);
    return l;
  }, [f, sort, products]);

  useEffect(() => {
    if (!grid.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(grid.current.children, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.05, ease: 'expo.out' });
  }, [list]);

  const choose = (k: string) => {
    setF(k);
    const url = new URL(window.location.href);
    if (k === 'all') url.searchParams.delete('c'); else url.searchParams.set('c', k);
    window.history.replaceState(null, '', url);
  };

  return (
    <>
      <div className="sticky top-[72px] z-30 border-y border-ink/10 bg-white/95 backdrop-blur">
        <div className="wrap flex items-center justify-between gap-4 py-3">
          <div className="no-bar -mx-1 flex gap-1 overflow-x-auto px-1" role="group" aria-label="Filter dresses">
            {filters.map((x) => (
              <button key={x.key} onClick={() => choose(x.key)} aria-pressed={f === x.key}
                className={`h-10 shrink-0 rounded-full px-4 text-[13px] font-medium transition-colors ${f === x.key ? 'bg-ink text-white' : 'hover:bg-sand'}`}>{x.label}</button>
            ))}
          </div>
          <label className="hidden shrink-0 items-center gap-2 text-[13px] md:flex">
            <span className="text-mute">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof sorts)} className="h-10 border border-ink/15 bg-white px-3 text-[13px]">
              {Object.entries(sorts).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>
      </div>
      <div className="wrap py-12">
        <div className="mb-10 grid gap-3 sm:grid-cols-2" role="group" aria-label="In-store deals">
          {([['deals', site.deals.clothing], ['clearance', site.deals.clearance]] as const).map(([k, d]) => (
            <button key={k} onClick={() => choose(k)} aria-pressed={f === k}
              className={`flex items-center justify-between gap-4 border px-5 py-4 text-left transition-colors ${f === k ? 'border-wine bg-wine text-white' : 'border-ink/15 bg-sand hover:border-ink'}`}>
              <span>
                <span className={`block text-[11px] font-bold uppercase tracking-[0.16em] ${f === k ? 'text-white/75' : 'text-wine'}`}>{d.label}</span>
                <span className="mt-1 block font-display text-[24px] leading-tight sm:text-[28px]">{d.price}</span>
              </span>
              <span className="shrink-0 text-[13px] font-semibold">Shop →</span>
            </button>
          ))}
        </div>
        <p className="mb-8 text-sm text-mute">{list.length} {list.length === 1 ? 'piece' : 'pieces'}</p>
        {list.length === 0 && (f === 'deals' || f === 'clearance') ? (
          <div className="py-16 text-center">
            <p className="font-display text-3xl">{f === 'clearance' ? `Clearance is ${site.deals.clearance.price}` : `${site.deals.clothing.label} ${site.deals.clothing.price}`}, on the racks in store.</p>
            <p className="mx-auto mt-4 max-w-[46ch] text-mute">The selection changes every week, so come in and dig through. {site.street}, Shawnee.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a href={site.mapsUrl} target="_blank" rel="noopener" className="btn-dark">Get directions</a>
              <Link href="/shop/" onClick={() => choose('all')} className="btn-line">See all pieces</Link>
            </div>
          </div>
        ) : list.length === 0 ? (
          <p className="py-20 text-center font-display text-3xl">Nothing here yet. Check back soon.</p>
        ) : (
          <div ref={grid} className="grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
            {list.map((p, i) => <ProductCard key={p.slug} p={p} priority={i < 4} />)}
          </div>
        )}
      </div>
    </>
  );
}
