# vhe & she — Boutique Website

An interactive 3D fashion boutique & e-commerce storefront for **vhe & she** (6435 Quivira Rd, Shawnee, Kansas), built with **Next.js 14**, **TypeScript**, **Three.js**, **GSAP**, and **Tailwind CSS**. Exports to static HTML (`output: 'export'`).

- **Store dashboard (`/admin`), live products & reservation emails:** see [`SETUP-STORE.md`](SETUP-STORE.md)
- **Detailed UI & 3D implementation log:** see [`CHANGES.md`](CHANGES.md)

---

## Tech Stack

- **Framework:** Next.js 14 (App Router, static export)
- **Language:** TypeScript
- **3D & Animation:** Three.js (`RoomEnvironment`, `Reflector`, procedural garments) + GSAP `ScrollTrigger`
- **Styling:** Tailwind CSS + `@fontsource/bodoni-moda` & `@fontsource/manrope`
- **Backend / Auth (optional):** Supabase (Auth, Reservations, Newsletter, Look Requests)

---

## Quick Start

```bash
npm install
npm run dev        # Start local dev server at http://localhost:3000
npm run build      # Build static site to /out
npm start          # Preview /out at http://localhost:3000
```

> **Note:** `npx tsc --noEmit` can be used anytime to typecheck the project.

---

## Signature Experiences

- **Walk Into the Boutique & Continuous 360° Fitting Room (`src/components/walkin/`):**
  - **Dusk Storefront:** Custom `vhe & she` signboard, `"YES, WE ARE OPEN"` & neon `"Open"` window displays, and highlighted quote (*"Fashion is what you buy, style is what you do with it."*).
  - **Showroom Interior:** Sputnik gold chandeliers, `"Good vibes only"` tri-color neon script (red, gold, white), leaning brass mirrors & wireframe plant stands on the left, and the exact reception/display setup on the right (shelving units, gold glass showcase with hanging red & white ruffled outfit, black & gold desk with closed MacBook, real-time `Reflector` *"FASHION STUDIO"* mirror, tufted red leather ottomans with gold sequin pillows, candy bowl, director's chair, and round rack).
  - **Continuous 360° Fitting Room:** Scrolling continues seamlessly through the velvet-curtained arch into a gallery-white fitting room with 5 featured dresses arranged alternating center/right/left, each turning 360° as you scroll (with shade swatches and drag-to-spin). Devices without WebGL fall back to [`Hero.tsx`](src/components/Hero.tsx).
- **The Rack (`src/components/Rack.tsx`):** Interactive horizontal clothing rail with a brushed-gold rod, maroon hangers, physics sway, and quick-view product modal.
- **Style Me (`src/components/StyleMe.tsx`):** 3-tap stylist quiz (occasion, vibe, color) that shuffles and recommends matching dresses (never showing white dresses for wedding guests).
- **Design Studio (`/studio/`):** Customize a dress in 3D (length, fabric, color, print, details), find the closest in-stock match, and submit a look request.
- **Virtual Try-On (`/try-on/`):** Swap dresses and layer outerwear in 3D, select sizes, and add individual items or full looks directly to the bag.

---

## Customization & Assets

| What | Where |
| --- | --- |
| **Logos & Favicons** | `public/vshehelogob.svg`, `public/Vshehelogo.svg`, `public/favicon.ico`, `public/apple-touch-icon.png` |
| **Store name, address, map & Instagram** | `src/data/site.ts` |
| **Dresses, prices, descriptions & 3D models** | `src/data/products.ts` |
| **3D boutique & fitting room scene** | `src/components/walkin/scene.ts`, `src/components/walkin/WalkIn.tsx` |
| **Home page copy & sections** | `src/components/Hero.tsx`, `src/components/HomeSections.tsx` |
| **Theme colors & fonts** | `tailwind.config.ts` |

> **Product photos:** Each product's `img` in `src/data/products.ts` accepts an Unsplash photo ID, a full URL, or a local path under `/public` (3:4 portrait recommended). Adding 4–36 angled `views` photos automatically replaces the 3D dress on that product's page.

---

## Customer Accounts & Supabase (Optional)

Without Supabase keys, the site runs in **demo mode** (accounts and reservations are stored locally in the browser).

With Supabase connected:
- **Customer Auth:** Email + password, Google OAuth, magic links, password reset, and a full **My Account** page (`/account/`).
- **Boutique Tables (`supabase/setup.sql`):**
  - `reservations` — "Reserve for pickup" orders with live `ready` / `picked-up` status updates.
  - `newsletter` — Email sign-ups.
  - `look_requests` — Custom looks submitted from `/studio/`.

### Connecting Supabase (Free Plan)
1. Create a project at **supabase.com** (pick a US region near Kansas).
2. Open **SQL Editor → New query**, paste `supabase/setup.sql`, and click **Run**.
3. Under **Authentication → URL Configuration**, set **Site URL** to your production URL (e.g. `https://vheandshe.vercel.app`) and add `https://vheandshe.vercel.app/**` and `http://localhost:3000/**` to **Redirect URLs**.
4. *(Optional)* Enable **Google** in **Authentication → Providers** and set `NEXT_PUBLIC_GOOGLE_AUTH=on`.
5. Copy **Project URL** and **anon key** from **Project Settings → API** into `.env.local` (or Vercel Environment Variables):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

---

## Deploy to Vercel

**Option A — CLI:**
```bash
npx vercel            # Log in and accept Next.js defaults
npx vercel --prod     # Deploy to production
```

**Option B — GitHub:** Push to GitHub, then import the repository at **vercel.com → Add New → Project**. Vercel auto-detects Next.js and builds `/out` with no extra configuration.

---

## Pre-Launch Checklist

- Replace placeholder Unsplash product photos with the boutique's own photography.
- Confirm store hours in `src/components/HomeSections.tsx` (Visit section).
- Connect reservation & newsletter notifications (e.g., Resend / Formspree / POS) if email alerts are needed beyond Supabase Table Editor.
