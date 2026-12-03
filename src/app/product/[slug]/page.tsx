import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ProductView from '@/components/ProductView';
import ProductCard from '@/components/ProductCard';
import { findProduct, products } from '@/data/products';

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = findProduct(params.slug);
  return p ? { title: p.name, description: p.desc } : {};
}

export default function ProductPage({ params }: { params: { slug: string } }) {
  const p = findProduct(params.slug);
  if (!p) notFound();
  const related = products.filter((x) => x.slug !== p.slug && (x.category === p.category || x.occasion === p.occasion)).slice(0, 4);

  return (
    <>
      <nav className="wrap pt-6 text-[13px] text-mute" aria-label="Breadcrumb">
        <Link href="/" className="link-u">Home</Link> <span className="mx-2">/</span>
        <Link href="/shop/" className="link-u">Dresses</Link> <span className="mx-2">/</span>
        <span className="text-ink">{p.name}</span>
      </nav>
      <ProductView p={p} />
      <section className="wrap border-t border-ink/10 py-20">
        <h2 className="h-display mb-10 text-[clamp(40px,5vw,72px)]" data-reveal>You may also <em className="text-wine">love</em></h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
          {related.map((r) => <div key={r.slug} data-reveal><ProductCard p={r} /></div>)}
        </div>
      </section>
    </>
  );
}
