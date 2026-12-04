# Store dashboard, live products and reservation emails

This adds three things to the website:

- **/admin**: a private dashboard for the boutique to handle reservations, products, Studio design requests and newsletter sign-ups.
- **Live products**: the owner can add pieces, change prices and photos, mark sizes sold out, hide pieces and reorder the shop. Changes go live straight away, with no redeploy.
- **Reservation emails**: the store gets an email for every new reservation. The customer gets a confirmation, then a "ready for pickup" email when staff mark it ready.

Everything runs on the free Supabase plan.

---

## 1. Create the dashboard tables (2 minutes)

1. Open `supabase/store-dashboard.sql` and replace `owner@example.com` with the email address the owner will sign in with.
2. In Supabase, go to **SQL Editor → New query**, paste the whole file and click **Run**. You should see "Success. No rows returned".

To add more staff later, run:

```sql
insert into public.store_admins (email) values ('someone@example.com');
```

## 2. Open the dashboard

1. On the website, create an account with the staff email (or sign in) and confirm the email.
2. Go to **/admin**, for example `https://vheandshe-site.vercel.app/admin/`. Signed-in staff also see a **Store dashboard** button on their account page.

| Tab | What it does |
| --- | --- |
| Reservations | New / Ready / Picked up / Cancelled. **Mark ready** emails the customer. Add a note (e.g. "Fitting room 2 until Saturday") and it goes in the email. Search, and export to CSV. Refreshes every 30 seconds. |
| Products | Edit any piece or **+ Add a piece**: name, price, photos (uploaded and resized automatically), sizes in stock, New badge, hide/show, order in the shop, and the 3D model's shape and colour. Tap a size to mark it sold out. |
| Design requests | "Ask us for this look" requests from the Studio, with phone numbers. Mark handled or delete. |
| Newsletter | Everyone who signed up. Copy all emails or download a CSV. |

The example dresses are listed until you edit or hide them. **Reset to original** undoes your edits to an example piece. Pieces you add yourself can be deleted.

## 3. Reservation emails (about 15 minutes)

You need a Gmail **app password**: https://myaccount.google.com/apppasswords. 2-Step Verification must be on.

### a) Deploy the email function

1. In Supabase, go to **Edge Functions → Deploy a new function → Via editor**.
2. Name it `reservation-email`.
3. Replace the sample code with everything in `supabase/functions/reservation-email/index.ts`.
4. Open the function's settings and turn **OFF "Verify JWT"**. The function checks its own secret instead.
5. Click **Deploy**.

### b) Add the secrets

Go to **Edge Functions → Secrets** and add:

| Name | Value |
| --- | --- |
| `HOOK_SECRET` | any long random text, e.g. 40 letters and numbers |
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | the Gmail address |
| `SMTP_PASS` | the 16-letter app password |
| `STORE_EMAIL` | where "new reservation" alerts go (can be the same Gmail) |
| `FROM_NAME` | `vhe & she` |
| `SITE_URL` | `https://vheandshe-site.vercel.app` (or the store's own domain later) |
| `STORE_ADDRESS` | `6435 Quivira Rd, Shawnee, KS 66216` |

### c) Connect the database to the function

1. Open `supabase/reservation-emails.sql`.
2. Replace `PASTE-THE-SAME-HOOK_SECRET-HERE` with the same `HOOK_SECRET` text.
3. Run it in the SQL Editor.

### d) Test it

Reserve something on the website with your own email. Within a minute the store inbox gets "New reservation…" and you get "We're holding your pieces". Click **Mark ready** in the dashboard and you get "Your pieces are ready to try on".

If nothing arrives, check **Edge Functions → reservation-email → Logs**.

**Switching to the store's own email later** only means changing `SMTP_USER`, `SMTP_PASS` and `STORE_EMAIL`. Use the same values in **Authentication → Emails → SMTP Settings** for the sign-up emails.

## 3b. Branded account emails (about 10 minutes)

Out of the box, Supabase sends sign-up, sign-in and password emails from its own address with one plain line and a link. Customers can't tell who sent them, so they look like spam. The branded versions are in `supabase/email-templates/`.

1. **Send from the store.** In **Authentication → Emails → SMTP Settings**, turn on custom SMTP. Use the same Gmail and app password as above, set **Sender email** to that address and **Sender name** to `vhe & she`.
2. **Set the site address.** In **Authentication → URL Configuration**, set **Site URL** to the live website, e.g. `https://vheandshe-site.vercel.app`. The emails load the logo from there (`/email-logo.png`), so it must be the published site, not `localhost`.
3. **Paste the templates.** In **Authentication → Emails → Templates**, open each template, set the subject, and replace the message body with the whole file:

| Template | Subject | File |
| --- | --- | --- |
| Confirm signup | `Confirm your email for vhe & she` | `confirm-signup.html` |
| Magic Link | `Your vhe & she sign-in link` | `magic-link.html` |
| Reset Password | `Reset your vhe & she password` | `reset-password.html` |
| Change Email Address | `Confirm your new email for vhe & she` | `change-email.html` |

4. **Test it.** Create an account on the website with your own email. You should get "Confirm your email for vhe & she" from vhe & she, with the logo, your name and the store address.

## 4. Publish the website

Double-click **Update vheandshe website.bat**, or push to GitHub if Vercel is connected to the repo. The new pages are `/admin/` and `/item/?p=…`, which is where pieces added from the dashboard live.

> Note: Vercel's free **Hobby** plan is meant for personal, non-commercial projects. When the boutique starts using the site for real business, check Vercel's current terms. Moving to Vercel Pro, or to a host whose free tier allows commercial sites (Netlify, Cloudflare Pages), takes about 10 minutes because the site is fully static.
