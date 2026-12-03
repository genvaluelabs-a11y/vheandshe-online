import Link from 'next/link';
import Img from './Img';
import Newsletter from './Newsletter';
import { occasions } from '@/data/products';
import NewArrivalsGrid from './NewArrivalsGrid';
import { site } from '@/data/site';

export function NewArrivals() {
  return (
    <section className="wrap py-20 md:py-28">
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6" data-reveal>
        <div>
          <p className="eyebrow text-wine">Just landed</p>
          <h2 className="h-display mt-4 text-[clamp(44px,6vw,88px)]">New in</h2>
        </div>
        <Link href="/shop/?c=new" className="btn-line">View all new</Link>
      </div>
      <NewArrivalsGrid />
    </section>
  );
}

export function Occasions() {
  return (
    <section className="bg-ink py-20 text-white md:py-28">
      <div className="wrap">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6" data-reveal>
          <h2 className="h-display text-[clamp(44px,6vw,88px)]">Dress for <em className="text-[#e7a3ad]">the moment</em></h2>
          <p className="max-w-[34ch] text-white/65">Tell us where you&apos;re going. We&apos;ll show you what to wear.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3 md:gap-6">
          {occasions.map((o, i) => (
            <Link key={o.key} href={`/shop/?c=${o.key}`} className="group relative block overflow-hidden" data-reveal data-delay={i * 0.1}>
              <div data-mask className="overflow-hidden">
                <Img id={o.img} alt={o.alt} w={900} sizes="(min-width:768px) 33vw, 100vw" className="aspect-[3/4] w-full object-cover transition-transform duration-[1.6s] ease-lux group-hover:scale-110" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 md:p-8">
                <div>
                  <p className="h-display text-[44px]">{o.title}</p>
                  <p className="mt-2 text-white/80">{o.line}</p>
                </div>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-white/50 transition-all duration-500 group-hover:bg-white group-hover:text-ink">&rarr;</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Lookbook() {
  return (
    <section id="lookbook" className="relative overflow-hidden py-24 md:py-36">
      <div className="wrap relative">
        <p className="eyebrow text-wine" data-reveal>Lookbook</p>
        <h2 className="h-display relative z-10 mt-4 text-[clamp(64px,13vw,220px)] leading-[0.85]" data-reveal>
          Golden <em className="text-wine">hour</em>
        </h2>
        <div className="mt-10 grid grid-cols-12 gap-4 md:-mt-16 md:gap-6">
          <div className="col-span-7 md:col-span-4 md:col-start-2 md:mt-40" data-speed="0.12">
            <div data-mask className="overflow-hidden"><Img id="1593528625646-d705402054ba" alt="Model in a polka dot dress seated on a wooden chair" w={900} sizes="35vw" className="aspect-[3/4] w-full object-cover" /></div>
            <p className="mt-3 text-sm text-mute">Polka dots, done grown-up.</p>
          </div>
          <div className="col-span-5 mt-24 md:col-span-3 md:mt-0" data-speed="-0.08">
            <div data-mask className="overflow-hidden"><Img id="1613909671501-f9678ffc1d33" alt="Model in a pale dress on a dark runway" w={700} sizes="25vw" className="aspect-[4/5] w-full object-cover" /></div>
          </div>
          <div className="col-span-8 col-start-3 md:col-span-3 md:col-start-auto md:mt-64" data-speed="0.18">
            <div data-mask className="overflow-hidden"><Img id="1617258856138-402b60da4e2a" alt="Model in a royal blue off-the-shoulder ball gown" w={700} sizes="25vw" className="aspect-[3/4] w-full object-cover" /></div>
            <p className="mt-3 text-sm text-mute">Sapphire Ball Gown, $248</p>
          </div>
        </div>
        <div className="mt-16 flex justify-center md:mt-24" data-reveal>
          <Link href="/shop/" className="btn-dark">Shop the look</Link>
        </div>
      </div>
    </section>
  );
}

export function Story() {
  return (
    <section className="bg-sand py-20 md:py-28">
      <div className="wrap grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div className="relative">
          <div data-mask className="overflow-hidden"><Img id="1441984904996-e0b6ba687e04" alt="Inside a clothing boutique with rails of dresses" w={1200} sizes="(min-width:1024px) 45vw, 100vw" className="aspect-[4/5] w-full object-cover" /></div>
          <div className="absolute -bottom-10 -right-3 w-[42%] overflow-hidden border-[10px] border-sand sm:-right-6 lg:-right-10" data-speed="-0.1">
            <Img id="1525562723836-dca67a71d5f1" alt="Woman choosing clothes from a rail" w={600} sizes="20vw" className="aspect-[3/4] w-full object-cover" />
          </div>
        </div>
        <div className="lg:pl-6">
          <p className="eyebrow text-wine" data-reveal>Our boutique</p>
          <h2 className="h-display mt-4 text-[clamp(44px,5.5vw,80px)]" data-reveal>A neighborhood shop, <em>not a warehouse.</em></h2>
          <p className="mt-8 max-w-[52ch] text-[17px] leading-relaxed text-mute" data-reveal>
            Every dress on our rack is chosen for real life in Kansas City: the weddings, the birthdays, the first dates and the Sunday brunches.
            Come in, try things on, and leave with something that feels like you.
          </p>
          <div className="mt-12 grid gap-8 sm:grid-cols-3" data-reveal>
            {[
              ['Reserve online', 'Hold any dress in your size, free.'],
              ['Try on in store', 'Your pieces wait in the fitting room.'],
              ['Pay at pickup', 'Nothing is charged until you love it.'],
            ].map(([t, d]) => (
              <div key={t} className="border-t border-ink/20 pt-5">
                <p className="font-display text-[22px]">{t}</p>
                <p className="mt-2 text-sm text-mute">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function InStore() {
  return (
    <section className="wrap pt-20 md:pt-28" aria-label="Deals and beauty studio">
      <div className="grid gap-4 md:grid-cols-2">
        <Link href="/shop/?c=deals" className="group flex flex-col justify-between gap-10 bg-wine p-8 text-white md:p-12" data-reveal>
          <p className="eyebrow text-[#f6b8c4]">Deals in store</p>
          <div>
            <p className="text-balance font-display text-[clamp(30px,3.6vw,52px)] leading-[1.05]">{site.deals.clothing.label} <em>{site.deals.clothing.price}</em></p>
            <p className="mt-3 font-display text-[clamp(24px,2.6vw,36px)] text-white/85">{site.deals.clearance.label} <em>{site.deals.clearance.price}</em></p>
            <p className="mt-8 text-[13px] font-semibold uppercase tracking-[0.16em]">Shop the deals <span className="inline-block transition-transform group-hover:translate-x-1">→</span></p>
          </div>
        </Link>
        <Link href="/beauty/" className="group flex flex-col justify-between gap-10 bg-sand p-8 md:p-12" data-reveal>
          <p className="eyebrow text-wine">Beauty studio</p>
          <div>
            <p className="font-display text-[clamp(30px,3.6vw,52px)] leading-[1.05]">Hair & makeup, <em className="text-wine">right here.</em></p>
            <p className="mt-3 max-w-[40ch] text-mute">{site.beauty.services.map((s) => s.name).slice(0, 3).join(' · ')}</p>
            <p className="mt-8 text-[13px] font-semibold uppercase tracking-[0.16em]">See services <span className="inline-block transition-transform group-hover:translate-x-1">→</span></p>
          </div>
        </Link>
      </div>
    </section>
  );
}

export function Visit() {
  return (
    <section id="visit" className="wrap py-20 md:py-28">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
        <div className="flex flex-col">
          <p className="eyebrow text-wine" data-reveal>Visit us</p>
          <h2 className="h-display mt-4 text-[clamp(48px,6vw,96px)]" data-reveal>Come try it on.</h2>
          <address className="mt-10 text-2xl not-italic leading-snug" data-reveal>{site.street}<br />{site.city}</address>
          <p className="mt-6 max-w-[40ch] text-mute" data-reveal>Hours, restocks and new arrivals are posted first on Instagram.</p>
          <div className="mt-10 flex flex-wrap gap-3" data-reveal>
            <a href={site.mapsUrl} target="_blank" rel="noopener" className="btn-dark">Get directions</a>
            <a href={site.instagramUrl} target="_blank" rel="noopener" className="btn-line">@{site.instagram}</a>
          </div>
        </div>
        <div className="relative min-h-[380px] overflow-hidden bg-sand lg:min-h-[520px]" data-reveal>
          <iframe
            title={`Map to ${site.name}, ${site.street}, Shawnee`}
            src={site.mapsEmbed}
            className="absolute inset-0 h-full w-full grayscale-[0.85] contrast-[1.05]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </section>
  );
}

export { Newsletter };
