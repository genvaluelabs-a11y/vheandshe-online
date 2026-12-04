import type { Metadata } from 'next';
import { Suspense } from 'react';
import ShopGrid from '@/components/ShopGrid';
import Img from '@/components/Img';

export const metadata: Metadata = {
  title: 'Shop dresses',
  description: 'Midi, maxi, mini and evening dresses. Reserve online and try on at our Shawnee boutique.',
};

export default function ShopPage() {
  return (
    <>
      <section className="overflow-hidden bg-sand">
        <div className="wrap grid items-end gap-8 py-14 md:py-20 xl:grid-cols-[minmax(0,1fr)_minmax(220px,26%)] xl:gap-12">
          <div className="min-w-0">
            <p className="eyebrow text-wine">The collection</p>
            <h1 className="h-display mt-4 text-[clamp(56px,9vw,140px)]">All <em className="text-wine">dresses</em></h1>
            <p className="mt-6 max-w-[36ch] text-mute md:mt-8">Reserve any piece in your size and we&apos;ll have it waiting in the fitting room.</p>
          </div>
          <div className="hidden min-h-0 xl:block">
            <Img id="1603400521630-9f2de124b33b" alt="" w={700} sizes="26vw" className="aspect-[3/4] w-full object-cover" />
          </div>
        </div>
      </section>
      <Suspense>
        <ShopGrid />
      </Suspense>
    </>
  );
}