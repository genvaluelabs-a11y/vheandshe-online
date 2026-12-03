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
      <section className="relative overflow-hidden bg-sand">
        <div className="wrap grid items-end gap-8 py-14 md:grid-cols-[1fr_auto] md:py-20">
          <div>
            <p className="eyebrow text-wine">The collection</p>
            <h1 className="h-display mt-4 text-[clamp(56px,9vw,140px)]">All <em className="text-wine">dresses</em></h1>
          </div>
          <p className="max-w-[36ch] text-mute md:pb-4">Reserve any piece in your size and we&apos;ll have it waiting in the fitting room.</p>
        </div>
        <div className="pointer-events-none absolute -right-10 top-0 hidden h-full w-[24%] opacity-90 xl:block">
          <Img id="1603400521630-9f2de124b33b" alt="" w={700} sizes="24vw" className="h-full w-full object-cover" />
        </div>
      </section>
      <Suspense>
        <ShopGrid />
      </Suspense>
    </>
  );
}
