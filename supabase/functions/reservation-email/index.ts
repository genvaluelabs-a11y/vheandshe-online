// Supabase Edge Function: reservation-email
// Sends the boutique an email for every new reservation, a confirmation to the
// customer, and a "ready for pickup" email when staff mark it ready.
//
// Deploy: Supabase → Edge Functions → Deploy a new function → Via editor,
//   name it  reservation-email , paste this file, turn OFF "Verify JWT", Deploy.
// Secrets (Edge Functions → Secrets):
//   HOOK_SECRET   any long random text; the same text goes in reservation-emails.sql
//   SMTP_HOST     smtp.gmail.com
//   SMTP_PORT     465
//   SMTP_USER     the Gmail address
//   SMTP_PASS     the Gmail app password
//   STORE_EMAIL   where new-reservation alerts go (defaults to SMTP_USER)
//   FROM_NAME     vhe & she
//   SITE_URL      https://vheandshe-site.vercel.app
//   STORE_ADDRESS 6435 Quivira Rd, Shawnee, KS 66216
import nodemailer from 'npm:nodemailer@6.9.15';

type Item = { slug: string; name: string; size: string; qty: number; price: number; img?: string };
type Reservation = {
  id: string; created_at: string; name: string; phone: string; email: string | null;
  items: Item[]; total: number | string; status: string; store_note: string | null;
};

const env = (k: string, d = '') => Deno.env.get(k) ?? d;
const SITE = env('SITE_URL', 'https://vheandshe-site.vercel.app').replace(/\/$/, '');
const FROM_NAME = env('FROM_NAME', 'vhe & she');
const ADDRESS = env('STORE_ADDRESS', '6435 Quivira Rd, Shawnee, KS 66216');

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const money = (n: number | string) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
const ref = (id: string) => id.slice(0, 8).toUpperCase();
const photo = (img?: string) => !img ? '' : img.startsWith('http') ? img : img.startsWith('/') ? SITE + img : `https://images.unsplash.com/photo-${img}?auto=format&fit=crop&w=160&q=70`;

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#f6f2ee;font-family:Helvetica,Arial,sans-serif;color:#141112">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff">
    <tr><td style="padding:28px 32px 8px;text-align:center;font-family:Georgia,'Times New Roman',serif;font-size:30px;letter-spacing:.5px">vhe <span style="color:#7a1530;font-style:italic">&amp;</span> she</td></tr>
    <tr><td style="padding:8px 32px 28px">
      <h1 style="font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:26px;margin:16px 0 12px">${title}</h1>
      ${body}
    </td></tr>
    <tr><td style="padding:18px 32px;background:#141112;color:#d9d2d4;font-size:12px;line-height:1.6">
      ${esc(FROM_NAME)} · ${esc(ADDRESS)}<br><a href="${SITE}" style="color:#ffffff">${SITE.replace(/^https?:\/\//, '')}</a> · Instagram @vheandshe
    </td></tr>
  </table></td></tr></table></body></html>`;
}

function itemsTable(r: Reservation) {
  const rows = r.items.map((i) => `<tr>
    <td style="padding:10px 0;border-bottom:1px solid #eee;width:56px">${i.img ? `<img src="${esc(photo(i.img))}" width="48" height="64" alt="" style="display:block;object-fit:cover;background:#eee">` : ''}</td>
    <td style="padding:10px 12px;border-bottom:1px solid #eee;font-size:14px"><strong>${esc(i.name)}</strong><br><span style="color:#6d6567">Size ${esc(i.size)} · Qty ${esc(i.qty)}</span></td>
    <td style="padding:10px 0;border-bottom:1px solid #eee;text-align:right;font-size:14px">${money(i.price * i.qty)}</td></tr>`).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 4px">${rows}
    <tr><td></td><td style="padding:12px;font-size:14px"><strong>Total</strong></td><td style="padding:12px 0;text-align:right;font-size:14px"><strong>${money(r.total)}</strong></td></tr></table>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:24px 0 4px"><a href="${href}" style="display:inline-block;background:#141112;color:#ffffff;text-decoration:none;padding:14px 22px;font-size:13px;letter-spacing:1.5px;text-transform:uppercase">${label}</a></p>`;

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('ok');
  const secret = env('HOOK_SECRET');
  if (!secret || req.headers.get('x-hook-secret') !== secret) return new Response('forbidden', { status: 403 });

  const { type, record: r, old_status } = await req.json() as { type: 'INSERT' | 'UPDATE'; record: Reservation; old_status: string | null };
  const user = env('SMTP_USER');
  const mail = nodemailer.createTransport({
    host: env('SMTP_HOST', 'smtp.gmail.com'),
    port: Number(env('SMTP_PORT', '465')),
    secure: Number(env('SMTP_PORT', '465')) === 465,
    auth: { user, pass: env('SMTP_PASS') },
  });
  const from = `"${FROM_NAME.replace(/"/g, '')}" <${user}>`;
  const store = env('STORE_EMAIL', user);
  const sent: string[] = [];

  if (type === 'INSERT') {
    await mail.sendMail({
      from, to: store, replyTo: r.email || undefined,
      subject: `New reservation ${ref(r.id)} · ${r.name} · ${money(r.total)}`,
      html: layout('New reservation', `
        <p style="font-size:15px;line-height:1.6;margin:0 0 6px"><strong>${esc(r.name)}</strong> wants to try these on.</p>
        <p style="font-size:14px;line-height:1.7;margin:0;color:#4a4345">
          Phone: <a href="tel:${esc(r.phone)}" style="color:#7a1530">${esc(r.phone)}</a><br>
          ${r.email ? `Email: <a href="mailto:${esc(r.email)}" style="color:#7a1530">${esc(r.email)}</a><br>` : ''}
          Reference: ${ref(r.id)}</p>
        ${itemsTable(r)}
        ${button(`${SITE}/admin/`, 'Open the store dashboard')}
        <p style="font-size:13px;color:#6d6567">Mark it "Ready for pickup" in the dashboard and the customer gets an email automatically.</p>`),
    });
    sent.push('store');
    if (r.email) {
      await mail.sendMail({
        from, to: r.email, replyTo: store,
        subject: `We're holding your pieces · ${FROM_NAME}`,
        html: layout(`Thank you, ${esc(r.name.split(' ')[0])}.`, `
          <p style="font-size:15px;line-height:1.6">We've received your reservation and we'll get these ready in your sizes. We'll email you as soon as they're waiting for you.</p>
          ${itemsTable(r)}
          <p style="font-size:14px;line-height:1.7;color:#4a4345">Pay when you try them on at <strong>${esc(ADDRESS)}</strong>. Nothing is charged online.<br>Reference: ${ref(r.id)}</p>
          ${button(`${SITE}/account/`, 'View my reservations')}`),
      });
      sent.push('customer');
    }
  } else if (type === 'UPDATE' && r.status === 'ready' && old_status !== 'ready' && r.email) {
    await mail.sendMail({
      from, to: r.email, replyTo: store,
      subject: `Your pieces are ready to try on · ${FROM_NAME}`,
      html: layout('Ready when you are.', `
        <p style="font-size:15px;line-height:1.6">Hi ${esc(r.name.split(' ')[0])}, your reservation is set aside in the fitting room at <strong>${esc(ADDRESS)}</strong>.</p>
        ${r.store_note ? `<p style="font-size:15px;line-height:1.6;background:#f6f2ee;padding:12px 14px">${esc(r.store_note)}</p>` : ''}
        ${itemsTable(r)}
        ${button(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`, 'Get directions')}`),
    });
    sent.push('ready');
  }

  return new Response(JSON.stringify({ sent }), { headers: { 'content-type': 'application/json' } });
});
