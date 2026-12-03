'use client';
import Link from 'next/link';
import { useState } from 'react';
import Img from './Img';
import { useBag } from './BagProvider';
import WishButton from './WishButton';
import { Product, SIZES, money, productHref } from '@/data/products';
import { site } from '@/data/site';

export default function ProductCard({ p, priority }: { p: Product; priority?: boolean }) {
  const { add } = useBag();
  const [added, setAdded] = useState<string | null>(null);
  const soldOut = SIZES.every((s) => p.soldOut?.includes(s));

  return (
    <article className="group relative">
      <div className="relative overflow-hidden bg-sand">
        <Link href={productHref(p.slug)} aria-label={p.name} className="block">
          <Img id={p.img} alt={p.alt} w={800} sizes="(min-width:1024px) 25vw, 50vw" priority={priority}
            className="aspect-[3/4] w-full object-cover transition-transform duration-[1.4s] ease-lux group-hover:scale-[1.06]" />
          <Img id={p.gallery?.[0] || p.img} alt="" w={800} opts={p.gallery?.[0] ? '' : '&crop=focalpoint&fp-y=0.32&fp-z=1.7'} sizes="(min-width:1024px) 25vw, 50vw"
            className="absolute inset-0 aspect-[3/4] w-full object-cover !opacity-0 transition-opacity duration-700 group-hover:!opacity-100" />
        </Link>
        <WishButton slug={p.slug} name={p.name} className="absolute right-3 top-3 z-10 h-10 w-10 rounded-full bg-white/90 text-ink backdrop-blur transition-transform hover:scale-110" />
        {soldOut && <span className="absolute inset-x-0 bottom-0 bg-ink/80 py-2 text-center text-[11px] font-bold uppercase tracking-[0.16em] text-white">Sold out</span>}
        {(p.isNew || p.deal) && (
          <div className="absolute left-3 top-3 flex flex-col items-start gap-1">
            {p.isNew && <span className="bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em]">New</span>}
            {p.deal && <span className="bg-wine px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white">{site.deals[p.deal].label} · {site.deals[p.deal].price}</span>}
          </div>
        )}
        {!soldOut && <div className="absolute inset-x-3 bottom-3 translate-y-[calc(100%+12px)] bg-white/95 p-3 backdrop-blur transition-transform duration-500 ease-lux group-focus-within:translate-y-0 group-hover:translate-y-0">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-mute">{added ? `Added size ${added}` : 'Quick add'}</p>
          <div className="grid grid-cols-5 gap-1">
            {SIZES.map((s) => (
              <button key={s} onClick={() => { add(p.slug, s); setAdded(s); }} disabled={p.soldOut?.includes(s)}
                className="h-9 border border-ink/15 text-[12px] font-semibold transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:border-ink/10 disabled:text-ink/30 disabled:line-through disabled:hover:bg-transparent disabled:hover:text-ink/30"
                aria-label={`Add ${p.name} in size ${s} to bag`}>{s}</button>
            ))}
          </div>
        </div>}
      </div>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={productHref(p.slug)} className="font-display text-[20px] leading-tight link-u">{p.name}</Link>
          <p className="mt-1 text-sm text-mute">{p.colour}</p>
        </div>
        <p className="shrink-0 font-medium">{money(p.price)}</p>
      </div>
    </article>
  );
}
