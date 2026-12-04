// Store details used across the site. Edit here.
export const site = {
  // ── Store name: change these three parts and the whole site updates ──
  // The middle part is drawn in the accent colour in the logo.
  logo: ['vhe', '&', 'she'] as [string, string, string],
  get name() { return this.logo.join(' '); },
  instagram: 'vheandshe',
  instagramUrl: 'https://www.instagram.com/vheandshe',
  street: '6435 Quivira Rd',
  city: 'Shawnee, KS 66216',
  /** IANA zone for storefront sky/lighting on the homepage walk-in */
  timeZone: 'America/Chicago',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=6435+Quivira+Rd+Shawnee+KS+66216',
  mapsEmbed: 'https://www.google.com/maps?q=6435+Quivira+Rd,+Shawnee,+KS+66216&output=embed',

  // ── In-store deals: shown in the top bar, on the shop page and as badges on tagged pieces ──
  // Tag a piece with `deal: 'clothing'` or `deal: 'clearance'` in products.ts.
  deals: {
    clothing: { label: 'Clothing', price: '1 for $15 · 2 for $25' },
    clearance: { label: 'Clearance', price: '3 for $15' },
  },

  // ── Beauty studio: replace these with the real services and prices ──
  beauty: {
    intro: 'Hair, makeup and finishing touches, right here in the boutique. Get ready for the night in the same place you found the dress.',
    services: [
      { name: 'Event makeup', detail: 'Soft glam to full glam, for weddings, proms and nights out.', price: 'Ask for pricing' },
      { name: 'Hair styling', detail: 'Blowouts, curls, updos and braids.', price: 'Ask for pricing' },
      { name: 'Brows & lashes', detail: 'Shaping, tinting and lash application.', price: 'Ask for pricing' },
      { name: 'Bridal & group bookings', detail: 'The bride, the party, the moms. We will plan the morning with you.', price: 'Ask for pricing' },
    ] as { name: string; detail: string; price: string }[],
  },
};

/** Build an Unsplash (imgix) URL. Swap these for your own photos by
 *  replacing `img` in products.ts with a full URL or a /public path. */
export function photo(id: string, w = 1200, opts = '') {
  if (id.startsWith('/') || id.startsWith('http')) return id;
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80${opts}`;
}

/** Real customer accounts and form submissions use Supabase (free plan).
 *  Add these two values as Environment Variables in Vercel (or a .env.local file):
 *    NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
 *  Without them the site runs accounts in demo mode (stored only in that browser). */
export const supabaseConfig =
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? { url: process.env.NEXT_PUBLIC_SUPABASE_URL, anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY }
    : null;
