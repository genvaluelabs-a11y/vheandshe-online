import Link from 'next/link';
import { site } from '@/data/site';
import { categories } from '@/data/products';

export default function Footer() {
  return (
    <footer className="bg-ink text-white">
      <div className="wrap grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <img src="/Vshehelogo.svg" alt={site.name} className="h-[88px] w-auto" />
          <p className="mt-5 max-w-xs text-white/65">Dresses for every after. A boutique on Quivira Road in Shawnee, Kansas.</p>
        </div>
        <div>
          <p className="eyebrow mb-5 text-white/50">Shop</p>
          <ul className="space-y-3">
            <li><Link className="link-u" href="/shop/">All dresses</Link></li>
            <li><Link className="link-u" href="/shop/?c=new">New in</Link></li>
            {categories.map((c) => (
              <li key={c}><Link className="link-u" href={`/shop/?c=${c.toLowerCase()}`}>{c}</Link></li>
            ))}
            <li><Link className="link-u" href="/shop/?c=deals">Deals · {site.deals.clothing.price}</Link></li>
            <li><Link className="link-u" href="/shop/?c=clearance">Clearance · {site.deals.clearance.price}</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-5 text-white/50">Visit</p>
          <address className="not-italic leading-relaxed text-white/85">{site.street}<br />{site.city}</address>
          <a className="link-u mt-4 inline-block" href={site.mapsUrl} target="_blank" rel="noopener">Get directions</a>
          <Link className="link-u mt-3 block w-fit" href="/beauty/">Beauty studio</Link>
        </div>
        <div>
          <p className="eyebrow mb-5 text-white/50">Follow</p>
          <a className="link-u" href={site.instagramUrl} target="_blank" rel="noopener">Instagram @{site.instagram}</a>
        </div>
      </div>
      <div className="wrap flex flex-wrap justify-between gap-3 border-t border-white/10 py-6 text-[13px] text-white/50">
        <p>&copy; {new Date().getFullYear()} {site.name}. All rights reserved.</p>
        <p>Shawnee, Kansas</p>
      </div>
    </footer>
  );
}
