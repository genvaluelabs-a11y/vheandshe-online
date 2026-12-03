'use client';
import ProductCard from './ProductCard';
import { useCatalog } from '@/lib/catalog';

export default function NewArrivalsGrid() {
  const list = useCatalog().products.filter((p) => p.isNew).slice(0, 8);
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
      {list.map((p, i) => (
        <div key={p.slug} data-reveal data-delay={(i % 4) * 0.08}><ProductCard p={p} /></div>
      ))}
    </div>
  );
}
