# vhe & she Website — Change & Implementation Documentation

This document summarizes all UI, 3D scene, branding, and asset updates implemented in the `vheandshe-website-main` Next.js project.

---

## 1. Branding, Logos & Favicons

### Favicon & App Icons
- **Generated multi-resolution `.ico`:** Converted the rounded maroon `he V she` emblem into a tightly cropped (`818×818`) multi-size icon containing `16×16`, `32×32`, `48×48`, `64×64`, `128×128`, and `256×256` RGBA frames at [`public/favicon.ico`](public/favicon.ico).
- **Apple Touch Icon:** Generated a `180×180` PNG at [`public/apple-touch-icon.png`](public/apple-touch-icon.png).
- **Next.js Metadata & Route Conflict Fix:**
  - Removed the legacy `src/app/icon.svg` and duplicate `src/app/favicon.ico` (which caused `GET /favicon.ico 500` under `output: 'export'`).
  - Configured `metadata.icons` in [`src/app/layout.tsx`](src/app/layout.tsx) to point to `/favicon.ico` and `/apple-touch-icon.png`.

### Header & Footer Logos
- **Header ([`src/components/Header.tsx`](src/components/Header.tsx)):** Replaced the text `<Logo />` wordmark in both the desktop navbar and mobile drawer with `/vshehelogob.svg` (`h-[54px] sm:h-[60px]`), tuned with `brightness-[0.65] contrast-125` for crisp legibility on the white header.
- **Footer ([`src/components/Footer.tsx`](src/components/Footer.tsx)):** Replaced the text `<Logo />` wordmark with `/Vshehelogo.svg` (`h-[88px] w-auto`) on the dark footer background.

---

## 2. Hero Quote & Rack Styling

### Highlighted Boutique Quote ([`src/components/walkin/WalkIn.tsx`](src/components/walkin/WalkIn.tsx))
- Replaced the hero subtitle with `"Fashion is what you buy, style is what you do with it."`.
- Styled it as a frosted dark-glass callout (`bg-black/45 backdrop-blur-sm`) with a blush `#f6b8c4` left accent border and italic typography so it stands out over the 3D storefront.

### Interactive Rack ([`src/components/Rack.tsx`](src/components/Rack.tsx))
- **Golden Rail:** Updated the horizontal rack rod to a brushed gold gradient (`#fff6dc`, `#e5c57e`, `#a67d35`, `#d9b466`).
- **Maroon Hangers:** Updated every hanger body fill to maroon (`#6b1322`) while keeping the metallic hooks (`#9a9294`) unchanged.

---

## 3. 3D Boutique Walkthrough & Fitting Room ([`src/components/walkin/scene.ts`](src/components/walkin/scene.ts))

### Storefront Signboard & Architecture
- **Storefront Sign:** Replaced the `"vhe & she"` canvas text with `/vshehelogob.svg` rendered at `1200×1200`, trimmed of transparent padding, contrast-enhanced (`0.55×` RGB), and centered above `6435 QUIVIRA RD · SHAWNEE, KANSAS`.
- **Wall & Ceiling Alignment:**
  - Shortened the interior ceiling (`ceil`), `floor`, `wallL`, `wallR`, and baseboard to `14.5` units centered at `z = -7.45` so they stay behind the front facade (`z <= -0.2`) and no longer poke through the signboard or window sills.
  - Widened the interior walls to `x = ±5.1` (outside the `±4.85` display window openings) to close the exterior sky gap visible through the side windows.
  - Replaced the beige wainscot with a dark `#262224` baseboard.
  - Removed the old solid `back` wall at `z = -14.6` so the arch opens directly into the fitting room.

### Lighting & Signs
- **Ceiling:** Replaced the globe pendants with two **Sputnik gold chandeliers** and two rows of warm recessed **ceiling light panels**.
- **Front-Left Window:** Added the `"YES, WE ARE OPEN"` card and blue neon `"Open"` sign.
- **Neon Back-Wall Script:** Changed `"dresses for every after"` to `"Good vibes only"` lit in **Red** (`#ff4d5a`), **Gold** (`#ffd97d`), and **White** (`#ffffff`) with three matching `PointLight`s.

### Left Showroom
- **Freestanding Gold Racks (`addGoldRack`):** Replaced wall-mounted rails with freestanding brass-frame boutique racks at `x = -4.2` (and `x = +4.2` at the back right).
- **Front-Left Props:** Added two leaning brass-framed full-length mirrors, two slim gold wireframe plant stands with potted plants, a wall shelf with a bag, the `FASHION` wall plaque, and the standing `WELCOME` floor sign.

### Right Showroom (Organized from Shop Photos)
> **Note:** This first version was later rebuilt with realistic modelling in `showroom.ts`. See section 6.

- **Front-Right Dark Shelving Unit:** 2-tier brass sunglasses stand with round gold-rimmed sunglasses, pink lip-gloss tray with 6 tubes, two sculpted black velvet jewelry busts (`makeBust`) with gold chain necklaces, four black strappy heels, a red gift box, and stacked beige/white shoeboxes.
- **Gold-Framed Glass Showcase:** Red velvet T-bar with 7 silver/pearl bracelets, sculpted black velvet bust with pink floral statement necklace + tilted `$5` chalkboard easel sign, open black glass-top jewelry box, bottom cosmetic & brush trays, and a tall black gladiator sandal hanging on the front post.
- **Hanging Red & White Ruffled Outfit:** Red sleeveless vest over a white 4-tier ruffled-sleeve blouse hanging on a maroon wooden hanger (`#5e1a21`) with a curved brass hook on the side of the gold shelf, plus the sunflower tote bag behind it and the framed `"Fashion is what you buy, style is what you do with it."` canvas on the front-right wall.
- **Checkout Desk & Lounge Area:**
  - Black & gold geometric reception desk with brass inlay lines, a **closed brushed-aluminum MacBook** lying flat on top, perfume bottles, and an earring display tree.
  - Real-time Three.js **`Reflector` mirror** (`fsMirror`) above the desk with a transparent gold `FASHION STUDIO` overlay (`fsLabel`).
  - Two **3×3 tufted red leather ottomans** with shimmering procedural gold sequin pillows.
  - Round gold side table with a clear glass bowl holding 22 wrapped candies.
  - Black tall director's chair with X-crossed legs, armrests, footrest, and woven basket.
  - Round brass clothing rack with top jewelry tray/card and 14 hanging two-legged jeans, trousers, and tops on maroon hangers with brass hooks, plus wall-hung brown jacket and red blouse behind the desk.

### Center Lounge Centerpiece
- Upgraded the center wine velvet ottoman with a brushed brass plinth ring, radial tufted buttons, vertical channel seams, a brass-rimmed tray with stacked lookbooks, a lit glass candle, a rose vase, and a gold sequin accent pillow.

---

## 4. Unified Continuous 360° Fitting Room ([`src/app/page.tsx`](src/app/page.tsx), [`src/components/walkin/WalkIn.tsx`](src/components/walkin/WalkIn.tsx), [`src/components/walkin/scene.ts`](src/components/walkin/scene.ts))

- **Single Continuous Scene:** Removed the separate `<Showcase360 />` section from [`src/app/page.tsx`](src/app/page.tsx) so the walk-in tour flows directly through the fitting room arch without unpinning or jumping down the page.
- **Gallery-White Fitting Room (`z = -12.4` to `-32.0`):** Built bright `#f3f1ed` walls, glossy `#eae7e2` floor, horizontal daylight strip window on the right wall, ceiling-suspended neutral outfits ("dress by dress"), leaning oak ladder rack with blouse/skirt/hat, and a back arch with glowing steps and warm sand accent wall.
- **Alternating 360° Dress Tour:**
  - Arranged 5 featured dresses on brass pedestals (`x = 0, +1.05, -1.05, +1.05, -1.05` at `z = -14.6` to `-28.2`), keeping the camera ahead of previous dresses (`cur.pos.z + 2.95`) so no dress blocks the next.
  - Transitioned `scene.fog` from outdoor dusk (`#c98a8f`) to clear gallery fog (`#f3f1ed`, `near: 32, far: 85`) as the camera approaches the arch.
  - Upon entering the arch (`fp < 0.18`), the camera pans left to reveal the full fitting room, then centers on Dress 1 for its 360° spin before gliding through Dresses 2–5.
  - Added the in-scene 360° fitting room HUD in `WalkIn.tsx` (`Turn it around.`, shade swatches with click-to-jump, active dress name/price, `View dress` link, `0°–360°` bar, and drag-to-spin support).

> **Note:** The gallery-white room described above (daylight window, suspended outfits, ladder rack, back arch with steps) has since been replaced by the realistic fitting room in section 7. The 5-dress 360° tour, camera path and HUD are unchanged.

---

## 5. Walk-in Loading Logo ([`src/components/walkin/WalkIn.tsx`](src/components/walkin/WalkIn.tsx), [`src/app/globals.css`](src/app/globals.css))

- Replaced the `vhe & she` text in the walk-in loader with `/Vshehelogo.svg` (original colours, no `invert`).
- Added a `logo-breathe` animation (scale `0.8 → 1.15 → 0.8`, `2.4s` loop) so the logo grows and shrinks while the 3D scene loads.
- Sized responsively: `h-40` on phones, `h-56` at `sm`, `h-72` at `md`, `h-28` on short landscape screens.

---

## 6. Realistic Showroom Corner ([`src/components/walkin/showroom.ts`](src/components/walkin/showroom.ts), [`src/components/walkin/kit.ts`](src/components/walkin/kit.ts))

Rebuilt the right-hand showroom corner from the real shop photo, replacing the earlier blocky version.

- **New shared helpers (`kit.ts`):** seeded random, canvas drawing, `paint()` (generates matching colour + normal maps from a height function), and `makeKit()` with rounded boxes, lathe/tube shapes, physical materials with an explicit environment map, and soft blob shadows.
- **Procedural textures:** tufted leather, flip sequins, wicker weave, denim and the sunflower print.
- **Objects:** black shoe shelf with busts, heels and shoeboxes; gold glass étagère with the red velvet bracelet bar and pink floral necklace bust; red vest with white ruffled blouse and sunflower tote; black-and-gold desk with laptop, perfume and jewellery displays; gold-framed live-reflection `FASHION STUDIO` mirror; two red tufted ottomans with gold and silver sequin pillows; gold candy table with glass bowl; director's chair with basket; round rack of jeans; wall garments; warm spotlight and fill light.
- The old showroom block in `scene.ts` is replaced by a single `buildShowroom(scene, track, mobile)` call.

---

## 7. Realistic Fitting Room Interior ([`src/components/walkin/fittingRoom.ts`](src/components/walkin/fittingRoom.ts))

Replaced the gallery-white room with a boutique fitting-room atmosphere (`z = -12.4` to `-32`, `x = ±3.6`).

- **Room shell:** light oak plank floor with normal-mapped grooves, a runner rug down the aisle, panelled cream walls with moulding, skirting, crown moulding, warm LED ceiling cove.
- **12 changing booths** (pairs on both sides): partitions with gold trim, fascia, numbered brass plaques, rails with instanced gold rings and soft velvet curtains. Open booths contain a full-length mirror, sconce, pouf and outfits on hooks.
- **Lounge bays** between booths: channel-tufted velvet benches, framed fashion sketches, pairs of wall sconces.
- **Back of the room:** round dais and a three-way vanity mirror with vanity bulbs; plants at the entrance and back corners; two brass chandeliers with opal globes; soft glow halos on every bulb.
- **Live three-way mirror:** each panel is a real `Reflector` that reflects the room, dresses and bulbs, with a slightly dimmed silvered-glass tint and a bevelled edge strip. Lower reflection resolution on phones.
- **Lighting:** warm point lights over the two lounge bays and the back mirror.

---

## 8. Responsive Layout (all screen sizes)

### Walk-in overlay ([`src/components/walkin/WalkIn.tsx`](src/components/walkin/WalkIn.tsx))
- Headings scale with both screen width and height (`clamp(…, min(vw, vh), …)`); long quote hidden on short screens.
- **Fitting-room card:** a compact strip along the bottom on phones (swatches, name, price, View dress, turn bar); full "Turn it around" card from `sm` up.
- **Stage timing fix:** "Pieces you won't see on everyone else." now fully fades out before "Your fitting room is ready." fades in (no overlapping text).
- **"Your fitting room is ready" buttons:** stacked vertically on phones, in a row from `sm` up and on short landscape screens.

### 3D camera ([`src/components/walkin/scene.ts`](src/components/walkin/scene.ts))
- Portrait phones get a wider field of view so the storefront fits across the screen.
- In the fitting room on portrait screens, the view is lifted so the spinning dress sits above the bottom card, and the dress is centred instead of offset right.

### Tailwind ([`tailwind.config.ts`](tailwind.config.ts))
- Added a `short:` variant (`max-height: 520px`) for phones held sideways. It is a plugin variant, not a `screens` entry, because a raw `screens` entry disables Tailwind's `min-*`/`max-*` variants site-wide.

### Rest of the site
- **Product page:** thumbnail strip and accordion icons no longer overflow on small phones; long product names shrink and wrap.
- **Home page:** decorative boutique image no longer overflows at tablet width.
- **Style me:** result heading wraps long dress names.
- Checked every page at 320, 375, 414, 768, 1024, 1440 and 1920px wide with no horizontal overflow.

---

## 9. Walk-in Performance (smooth scrolling, same look)

- **Mirror redraw guard (`gateReflector` in `kit.ts`):** mirrors that can see each other no longer trigger redraws inside redraws. The centre fitting-room mirror updates every frame and the side panels take turns (desktop); phones update less often.
- **Static mesh merging (`bakeStatic` in `kit.ts`):** everything that never moves (street, storefront, racks, showroom, fitting room) is merged by material into one mesh per ~5 m area. The five spinning fitting-room dresses stay separate. Street view went from ~5,250 to ~1,660 draw calls per frame.
- **No see-through glass on tiny props:** beads, gems and perfume liquid use a semi-transparent glossy finish instead of `transmission`, which forced an extra full-scene render pass.
- **Adaptive resolution:** if the device cannot hold ~45 fps, the pixel ratio steps down (never below 1). Start-up and tab-switch hitches are ignored.

---

## 10. In-store Deals & Beauty Studio

### Settings ([`src/data/site.ts`](src/data/site.ts), [`src/data/products.ts`](src/data/products.ts))
- `site.deals`: **Clothing 1 for $15 · 2 for $25** and **Clearance 3 for $15**. Changing them here updates the whole site.
- `site.beauty`: intro text and service list. **The services and "Ask for pricing" entries are placeholders — replace with the real services and prices.**
- Products can be tagged with `deal: 'clothing'` or `deal: 'clearance'`. No pieces are tagged yet (current gowns are $84–$248).
- The deal tag lives in code only; a piece edited in the store dashboard keeps its tag from `products.ts` ([`src/lib/catalog.ts`](src/lib/catalog.ts)). Tagging from the dashboard would need a new Supabase column.

### Where it appears
- **Top announcement bar ([`src/components/Header.tsx`](src/components/Header.tsx)):** rotates every 4.5 s between the deals, the beauty studio and "Reserve online, try on in store"; each message links to its page; pauses on hover/focus.
- **Navigation:** new **Beauty** link in the header menu (desktop and mobile); footer adds **Deals**, **Clearance** and **Beauty studio** links ([`src/components/Footer.tsx`](src/components/Footer.tsx)).
- **Shop page ([`src/components/ShopGrid.tsx`](src/components/ShopGrid.tsx), [`src/app/shop/page.tsx`](src/app/shop/page.tsx)):** two deal cards above the grid, new **Deals** and **Clearance** filters, and an "on the racks in store" message with directions when nothing is tagged. The filter now follows the URL (`?c=deals`, `?c=clearance`), so links work even when already on the shop page.
- **Badges:** tagged pieces show a wine deal badge on the product card ([`src/components/ProductCard.tsx`](src/components/ProductCard.tsx)) and product page ([`src/components/ProductView.tsx`](src/components/ProductView.tsx)).
- **Bag ([`src/components/BagDrawer.tsx`](src/components/BagDrawer.tsx)):** when deal pieces are in the bag, a note says deal prices are taken off at pickup.
- **Home page ([`src/components/HomeSections.tsx`](src/components/HomeSections.tsx), [`src/app/page.tsx`](src/app/page.tsx)):** new `InStore` section between "Our boutique" and "Visit us" with a deals card and a beauty studio card.
- **Beauty studio page ([`src/app/beauty/page.tsx`](src/app/beauty/page.tsx), `/beauty/`):** hero, services list, three-step "How to book", and **Book on Instagram** buttons that open a DM to @vheandshe.

---

## 11. Bug fix — invisible fitting-room panel intercepting clicks (GitHub #11)

**Reported by:** `vishnu322010326030`

**Issue:** Buttons and links on the 360° fitting-room card could still receive clicks while the walk-through panel was faded out or another stage was showing, because the inner card used `pointer-events-auto` (CSS lets children receive events even when the parent has `pointer-events: none`).

**Fix in [`src/components/walkin/WalkIn.tsx`](src/components/walkin/WalkIn.tsx):**
- Removed `pointer-events-none` / `pointer-events-auto` from the stage-5 wrapper and card; scroll-driven `paint()` alone controls hit testing.
- Only the interactive stages (fitting-room CTAs and the 360° card) can receive clicks, and only the one with the highest opacity above 45% among those stages at the current scroll position.
- Text-only stages never accept pointer events.
- Faded panels use `visibility: hidden` below 2% opacity and the `inert` attribute when inactive so hidden controls cannot be focused or activated.

---

## 12. Feature — branded account emails (GitHub #10)

**Date:** 2026-12-04 · **Reported by:** `vishnu322010326030` · **Fixed by:** `@sujithputta02`

**Issue:** The sign-up verification email was Supabase's default: one plain line and a link from an unknown sender, with nothing saying which site it came from or why. It looked like spam.

**Change:**
- New [`supabase/email-templates/`](supabase/email-templates/) with branded HTML for **Confirm signup**, **Magic Link**, **Reset Password** and **Change Email Address**. Each has the logo, the store name and location, the customer's name, what the email is for, a clear button with a plain-link fallback, a "didn't ask for this? ignore it" line, and a footer with the store address, website and Instagram. They use the same look as the reservation emails.
- New `public/email-logo.png` (240px, shown at 80px), because Gmail and Outlook don't show SVG.
- [`SETUP-STORE.md`](SETUP-STORE.md) section **3b** explains where to paste each template, the subject lines, sending from the store's own address as "vhe & she" (custom SMTP), and setting the Site URL so the logo and links work.
- The "One last step" screen in [`src/components/account/SignIn.tsx`](src/components/account/SignIn.tsx) now tells customers who the email is from and its subject, and to check spam.

**Owner action needed:** the templates only take effect once pasted into Supabase (Authentication → Emails), as described in `SETUP-STORE.md` section 3b.

---

## 13. Bug fix — shop hero copy overlapping side image (GitHub #9)

**Date:** 2026-12-04 · **Reported by:** `vishnu322010326030` · **Fixed by:** `@sujithputta02`

**Issue:** On `/shop/` (and category filters that use the same page), the hero blurb sat in a second grid column while a decorative photo was absolutely positioned on the right. On wide screens the muted text floated on top of the image ribbon and was hard to read.

**Fix in [`src/app/shop/page.tsx`](src/app/shop/page.tsx):** Dropped the absolute image strip. Title, blurb and photo now share one grid: copy stays in the left column; the image is a dedicated right column from `xl` up, so nothing overlaps.

---

## 14. Bug fix — Try on wheel scrolls page over 3D panel (GitHub #8)

**Date:** 2026-12-04 · **Reported by:** `vishnu322010326030` · **Fixed by:** `@sujithputta02`

**Issue:** On `/try-on/`, scrolling with the cursor over the 3D dress captured the mouse wheel and spun the model instead of scrolling the page up or down.

**Fix:**
- [`src/components/dress/Dress3D.tsx`](src/components/dress/Dress3D.tsx): vertical wheel events pass through to the page when a scrollable ancestor (or the document) can still move in that direction; the dress only uses the wheel when the page cannot scroll further, or when the gesture is primarily horizontal.
- Hint and screen-reader text updated to say drag/click turn the dress; the wheel scrolls the page when hovering the canvas.
- [`src/components/TryOn.tsx`](src/components/TryOn.tsx): removed the redundant `wheel` flag (default behaviour now matches Try on).

---

## 15. Feature — homepage storefront lighting by Shawnee time (GitHub #6)

**Date:** 2026-12-04 · **Reported by:** `vishnu322010326030` · **Fixed by:** `@sujithputta02`

**Issue:** The homepage walk-in storefront always looked like dusk/night (purple sky, stars, bright street lamps) regardless of real conditions. It should read as daylight during the day and stay believable through dawn/dusk at the **boutique’s** clock, without hurting scroll smoothness once the user moves inside.

**Timezone (not the visitor’s):**
- [`src/data/site.ts`](src/data/site.ts): `timeZone: 'America/Chicago'` (Shawnee, KS boutique).
- [`src/lib/localTimeOfDay.ts`](src/lib/localTimeOfDay.ts): `hourInTimeZone()` uses `Intl.DateTimeFormat` with that zone; `exteriorForStoreTime()` is the single source of truth for the 3D exterior + HTML shell.

**Realistic 24h blend (no hard phase jumps):**
- Four anchor presets in `EXTERIOR_BY_PHASE`: **night**, **dawn**, **day**, **dusk** (sky gradient stops, fog, hemisphere + sun light, exposure, star opacity, street-lamp and sign intensity, section background, vignette).
- Smoothstep blends between anchors over these **Shawnee hour** windows:
  - 5.5 → 7: night → dawn  
  - 7 → 8.5: dawn → day  
  - 8.5 → 16.5: midday plateau (day)  
  - 16.5 → 19: day → dusk  
  - 19 → 21: dusk → night  
  - otherwise: night
- `withSunArc()` moves the key light east → overhead → west between ~7.1h and ~19.2h; warm low sun near horizon, cooler moon tone overnight.
- Day preset: clearer blue sky, higher sun intensity, stars off, street lamps and sign glow mostly off; night keeps lamps and warmer window spill (`litWin` lerps day/night window colour from `streetLights` factor).

**Scroll-safe performance in the walk-in:**
- [`src/components/walkin/scene.ts`](src/components/walkin/scene.ts): Time-of-day work runs only while scroll progress `p ≤ 0.48` (still on the **exterior** portion). Inside the boutique/fitting room, outdoor clock, goal refresh, easing, and sky repaints are skipped so scrubbing stays smooth.
- When outdoors: recompute `outdoorGoal` from `exteriorForStoreTime()` every **15 s**; each frame `nudgeExterior()` eases current outdoor state toward the goal (`dt * 0.45`); sky canvas repaints on every **4th** lighting tick when something actually moved (not every frame).
- Outdoor fog follows `outdoor` until crossfade into interior fog near `p > 0.44`. Showroom/fitting room lights and materials are unchanged.

**Page chrome:**
- [`src/components/walkin/WalkIn.tsx`](src/components/walkin/WalkIn.tsx): Section background and vignette from `exteriorForStoreTime()`; resync every 20 s on the client.
- [`src/components/walkin/WalkInLazy.tsx`](src/components/walkin/WalkInLazy.tsx): Placeholder shell colour matches the same helper.

**API notes:** `storeDayPhase()` for coarse labels; `localDayPhase` alias kept for older imports. Prefer `exteriorForStoreTime()` for visuals.

**How to verify locally:** Hard-refresh homepage; check exterior at top of scroll. Optionally temporarily shift blend windows in `localTimeOfDay.ts` to preview dawn/day/dusk without waiting. Confirm scrolling past the storefront does not stutter compared to before. `npx tsc --noEmit` and `npm run build` pass on this branch.

---

## 16. Enhancement — walk-in session lock + skip button (GitHub #5)

**Date:** 2026-12-04 · **Reported by:** `vishnu322010326030` · **Fixed by:** `@sujithputta02`

**Issue:** Visitors should get the full 3D scroll tour; after they finish or skip, scrolling back up must not replay the street-to-fitting-room cinematic. **Skip the tour** should be easy to see and tap. A **refresh** should still start from the street hero (no persistence).

**Behaviour in [`src/components/walkin/WalkIn.tsx`](src/components/walkin/WalkIn.tsx):**
- **Same visit only:** track peak scroll progress; after progress ≥ **0.98** or leaving the pin downward (`onLeave`), or **Skip**, lock the 3D/overlays to the **end frame** while scroll position can still move — scrubbing backward no longer rewinds the exterior tour.
- **Skip:** opaque control (≥44px), `ScrollTrigger.tweenTo` past the walk-in when the pin is active; does not remove the pin or use `localStorage`.
- **Reload:** new page load → full tour from progress `0` again.

---

## 17. Enhancement — smoother homepage walk-in scroll (GitHub #4)

**Date:** 2026-12-04 · **Reported by:** `vishnu322010326030` · **Fixed by:** `@sujithputta02`

**Issue:** Scrolling through the homepage 3D walk-in caused visible jank/jerks (especially on phones) while the camera and fitting-room spin advanced.

**Root causes addressed:**
- Fitting-room scroll drove `setFitDeg` / full React re-renders on **every integer degree** during the 360° spin.
- ScrollTrigger `onUpdate` could run **multiple times per frame**, duplicating overlay `paint()` and `setProgress` work.
- Mirror reflectors kept full update rate during fast scrubs on top of an already heavy interior pass.

**Changes:**
- [`src/components/walkin/WalkIn.tsx`](src/components/walkin/WalkIn.tsx): Coalesce scroll progress into one `requestAnimationFrame` tick per frame (works with §16 tour lock); skip redundant overlay DOM writes when opacity/bar progress barely changed; update the degree bar and label via refs (only `setFitIdx` when the dress index changes); `touch-pan-y` on the WebGL canvas so vertical scroll is not blocked.
- [`src/components/walkin/scene.ts`](src/components/walkin/scene.ts): Adaptive camera-path easing (faster catch-up when scroll jumps); `scrollHeat` halves mirror reflector phases while the user is actively scrubbing; coarser degree UI ticks only during active scroll; slightly lower mobile starting pixel ratio and sooner adaptive DPR step-down when frames dip.

**How to verify:** Hard-refresh the homepage; scroll slowly and quickly through the full pin on mobile and desktop. The exterior, racks, and fitting-room spin should feel steadier with fewer hitches. Degree readout may step in 6° increments only while scrolling quickly; it settles to 1° when idle.

---

## 18. Verification

- TypeScript typecheck (`npx tsc --noEmit`) passed with exit code `0` after all code edits.
- Duplicate `src/app/favicon.ico` route conflict causing `GET /favicon.ico 500` was resolved.
- Walk-in checked in the browser on a portrait phone (390×844), a phone held sideways (844×390) and desktop (1280–1920 wide).
- No horizontal overflow on any page from 320px to 1920px wide.
- Deals filters, announcement bar links and the beauty page checked in the browser on desktop and phone.
- Try on (`/try-on/`): with the page scrolled mid-way, vertical `wheel` over the 3D view does not call `preventDefault` (page scroll is allowed); at the top, upward wheel still rotates the dress.
- Shop hero at 1400px wide: hero blurb no longer overlaps the side image (browser geometry check).
- Branded sign-up email rendered in the browser with sample values; every template placeholder is a valid Supabase variable, and `email-logo.png` is included in the static build.
- Not yet visually confirmed: deal badges and the bag note (no pieces are tagged yet), and frame-rate numbers for the showroom and fitting room after the performance changes (the browser measurement was interrupted).
