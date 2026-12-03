'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import ProductView from './ProductView';
import ProductCard from './ProductCard';
import { useCatalog } from '@/lib/catalog';

export default function ItemPage() {
  const { find, products, live } = useCatalog();
  const [slug, setSlug] = useState<string | null>(null);
  useEffect(() => { setSlug(new URLSearchParams(window.location.search).get('p')); }, []);
  const p = slug ? find(slug) : undefined;

  useEffect(() => { if (p) document.title = `${p.name} | vhe & she`; }, [p]);

  if (!p) {
    return (
      <div className="wrap grid min-h-[60vh] place-items-center py-24 text-center">
        {!live || slug === null ? (
          <p className="text-mute" aria-live="polite">Loading…</p>
        ) : (
          <div>
            <h1 className="h-display text-[clamp(40px,5vw,72px)]">This piece has <em className="text-wine">moved on.</em></h1>
            <p className="mt-4 text-mute">It may have sold out or been taken off the rail.</p>
            <Link href="/shop/" className="btn-dark mt-8 inline-flex">See what&apos;s in store</Link>
          </div>
        )}
      </div>
    );
  }

  const related = products.filter((x) => x.slug !== p.slug && (x.category === p.category || x.occasion === p.occasion)).slice(0, 4);
  return (
    <>
      <nav className="wrap pt-6 text-[13px] text-mute" aria-label="Breadcrumb">
        <Link href="/" className="link-u">Home</Link> <span className="mx-2">/</span>
        <Link href="/shop/" className="link-u">Dresses</Link> <span className="mx-2">/</span>
        <span className="text-ink">{p.name}</span>
      </nav>
      <ProductView key={p.slug} p={p} />
      {related.length > 0 && (
        <section className="wrap border-t border-ink/10 py-20">
          <h2 className="h-display mb-10 text-[clamp(40px,5vw,72px)]">You may also <em className="text-wine">love</em></h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
            {related.map((r) => <ProductCard key={r.slug} p={r} />)}
          </div>
        </section>
      )}
    </>
  );
}
