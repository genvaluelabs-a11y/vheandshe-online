'use client';
import dynamic from 'next/dynamic';
import type { Product } from '@/data/products';
import PhotoSpin from './PhotoSpin';

const Dress3D = dynamic(() => import('./Dress3D'), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-sand" />,
});

/** Real 360° photos when the product has them, otherwise the 3D dress. */
export default function Viewer360({ p, className = '', external, wheel, autoRotate }: { p: Product; className?: string; external?: { current: number }; wheel?: boolean; autoRotate?: boolean }) {
  if (p.views && p.views.length >= 4) return <PhotoSpin frames={p.views} alt={p.alt} className={className} />;
  return <Dress3D model={p.model} outer={p.outer} className={className} external={external} wheel={wheel} autoRotate={autoRotate} />;
}
