import type { Metadata } from 'next';
import Link from 'next/link';
import { site } from '@/data/site';

export const metadata: Metadata = {
  title: 'Beauty studio',
  description: `Hair, makeup and brows at ${site.name} in Shawnee, KS. Book your appointment and get ready where you found the dress.`,
};

const book = `https://ig.me/m/${site.instagram}`;

export default function BeautyPage() {
  return (
    <>
      <section className="bg-sand">
        <div className="wrap grid gap-10 py-16 md:grid-cols-[1.2fr_1fr] md:items-end md:py-24">
          <div>
            <p className="eyebrow text-wine">Beauty studio</p>
            <h1 className="h-display mt-4 text-[clamp(52px,8.5vw,132px)]">Get ready <em className="text-wine">with us.</em></h1>
          </div>
          <div className="md:pb-4">
            <p className="max-w-[44ch] text-[17px] leading-relaxed text-mute">{site.beauty.intro}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href={book} target="_blank" rel="noopener" className="btn-dark">Book on Instagram</a>
              <a href={site.mapsUrl} target="_blank" rel="noopener" className="btn-line">Get directions</a>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap py-16 md:py-24">
        <p className="eyebrow text-wine">Services</p>
        <h2 className="h-display mt-4 text-[clamp(38px,5vw,72px)]">What we do</h2>
        <ul className="mt-12 grid gap-x-10 sm:grid-cols-2">
          {site.beauty.services.map((s) => (
            <li key={s.name} className="flex items-start justify-between gap-6 border-t border-ink/15 py-7">
              <div className="min-w-0">
                <p className="font-display text-[26px] leading-tight">{s.name}</p>
                <p className="mt-2 text-mute">{s.detail}</p>
              </div>
              <p className="shrink-0 pt-1 text-sm font-semibold">{s.price}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-ink py-16 text-white md:py-24">
        <div className="wrap">
          <p className="eyebrow text-[#f6b8c4]">How to book</p>
          <ol className="mt-10 grid gap-10 md:grid-cols-3">
            {[
              ['Message us', `DM @${site.instagram} with the date, the time you need to be ready and the look you want.`],
              ['We confirm', 'We will reply with a time and the price for your service.'],
              ['Come in', `${site.street}, Shawnee. Pick your dress the same day if you still need one.`],
            ].map(([t, d], i) => (
              <li key={t} className="border-t border-white/20 pt-6">
                <p className="font-display text-[22px] text-[#f6b8c4]">0{i + 1}</p>
                <p className="mt-3 font-display text-[28px]">{t}</p>
                <p className="mt-2 text-white/70">{d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-14 flex flex-col gap-3 sm:flex-row">
            <a href={book} target="_blank" rel="noopener" className="btn bg-[#f6b8c4] text-ink hover:bg-white">Book on Instagram</a>
            <Link href="/shop/" className="btn border border-white/60 text-white hover:bg-white hover:text-ink">Find the dress too</Link>
          </div>
        </div>
      </section>
    </>
  );
}
