'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useBag } from './BagProvider';
import Img from './Img';
import { money, productHref } from '@/data/products';
import { useCatalog } from '@/lib/catalog';
import { site } from '@/data/site';
import { useAuth } from '@/lib/auth/AuthProvider';
import { sendReservation, useAccount } from '@/lib/account';

export default function BagDrawer() {
  const { lines, open, setOpen, setQty, remove, subtotal, count, clear } = useBag();
  const { find } = useCatalog();
  const panel = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState<'bag' | 'form' | 'done'>('bag');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [saved, setSaved] = useState(false);
  const [sendErr, setSendErr] = useState('');
  const [sending, setSending] = useState(false);
  const { user } = useAuth();
  const acct = useAccount();
  useEffect(() => { if (user) { setName((n) => n || user.name);  } }, [user]);

  useEffect(() => {
    if (open) {
      setVisible(true);
      setStep('bag');
      document.body.style.overflow = 'hidden';
    } else if (visible && panel.current) {
      gsap.to(panel.current, { xPercent: 100, duration: 0.45, ease: 'power3.in' });
      gsap.to(shade.current, { opacity: 0, duration: 0.4, onComplete: () => setVisible(false) });
      document.body.style.overflow = '';
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (visible && open && panel.current) {
      gsap.fromTo(panel.current, { xPercent: 100 }, { xPercent: 0, duration: 0.6, ease: 'expo.out' });
      gsap.fromTo(shade.current, { opacity: 0 }, { opacity: 1, duration: 0.4 });
    }
  }, [visible, open]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [setOpen]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[60]">
      <div ref={shade} className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
      <aside ref={panel} className="absolute right-0 top-0 flex h-full w-full max-w-[460px] flex-col bg-white" aria-label="Your bag" role="dialog" aria-modal="true">
        <div className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
          <h2 className="h-display text-[32px]">Your bag <span className="font-sans text-base text-mute">({count})</span></h2>
          <button onClick={() => setOpen(false)} className="h-11 w-11 text-3xl leading-none" aria-label="Close bag">&times;</button>
        </div>

        {step === 'done' ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-4 px-6">
            <p className="eyebrow text-wine">Request received</p>
            <h3 className="h-display text-[40px]">Thank you{name ? `, ${name.split(' ')[0]}` : ''}.</h3>
            <p className="text-mute">{saved || email ? 'We\u2019ve emailed you a confirmation, and we\u2019ll email again' : 'The boutique will call you'} when your pieces are waiting for you at {site.street}.</p>
            {saved ? (
              <Link href="/account/#reservations" onClick={() => setOpen(false)} className="btn-dark mt-4">Track it in my account</Link>
            ) : (
              <div className="mt-4 bg-sand p-4 text-sm">
                <p><strong>Want to track this?</strong> Create a free account to see your reservations, wishlist and saved looks in one place.</p>
                <Link href="/account/sign-in/?mode=signup" onClick={() => setOpen(false)} className="mt-3 inline-block font-semibold underline underline-offset-4">Create an account</Link>
              </div>
            )}
            <button className="btn-line mt-2" onClick={() => setOpen(false)}>Keep browsing</button>
          </div>
        ) : lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
            <p className="h-display text-[34px]">Your bag is empty</p>
            <p className="text-mute">Lift something off the rack.</p>
            <Link href="/shop/" onClick={() => setOpen(false)} className="btn-dark">Shop dresses</Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto px-6">
              {lines.map((l, i) => {
                const p = find(l.slug);
                if (!p) return null;
                return (
                  <li key={`${l.slug}-${l.size}`} className="grid grid-cols-[88px_1fr_auto] gap-4 border-b border-ink/10 py-5">
                    <Img id={p.img} alt={p.alt} w={240} sizes="88px" className="aspect-[3/4] w-full object-cover" />
                    <div className="min-w-0">
                      <Link href={productHref(p.slug)} onClick={() => setOpen(false)} className="font-display text-[20px] leading-tight">{p.name}</Link>
                      <p className="mt-1 text-sm text-mute">{p.colour} · Size {l.size}</p>
                      <div className="mt-3 flex items-center gap-3">
                        <div className="flex items-center border border-ink/20">
                          <button className="h-9 w-9" onClick={() => setQty(i, l.qty - 1)} aria-label="Decrease quantity">&minus;</button>
                          <span className="w-6 text-center text-sm">{l.qty}</span>
                          <button className="h-9 w-9" onClick={() => setQty(i, l.qty + 1)} aria-label="Increase quantity">+</button>
                        </div>
                        <button onClick={() => remove(i)} className="text-sm text-mute underline underline-offset-4">Remove</button>
                      </div>
                    </div>
                    <p className="font-semibold">{money(p.price * l.qty)}</p>
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-ink/10 px-6 pb-7 pt-5">
              <div className="mb-1 flex justify-between text-lg font-semibold"><span>Subtotal</span><span>{money(subtotal)}</span></div>
              {lines.some((l) => find(l.slug)?.deal) && (
                <p className="mb-2 text-sm font-medium text-wine">Deal pieces in your bag: {site.deals.clothing.label.toLowerCase()} {site.deals.clothing.price}, {site.deals.clearance.label.toLowerCase()} {site.deals.clearance.price}. Deal prices are taken off at pickup.</p>
              )}
              <p className="mb-5 text-sm text-mute">Pay in store when you pick up. Nothing is charged online.</p>
              {step === 'bag' ? (
                <button className="btn-dark w-full" onClick={() => setStep('form')}>Reserve for pickup</button>
              ) : (
                <form
                  className="grid gap-3"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const gone = lines.find((l) => find(l.slug)?.soldOut?.includes(l.size));
                    if (gone) { setSendErr(`Sorry, ${find(gone.slug)!.name} just sold out in ${gone.size}. Remove it or pick another size.`); return; }
                    setSendErr(''); setSending(true);
                    const items = lines.map((l) => { const p = find(l.slug)!; return { slug: l.slug, name: p.name, size: l.size, qty: l.qty, price: p.price, img: p.img }; });
                    try {
                      if (user) { await acct.addReservation({ items, total: subtotal, name, phone }); setSaved(true); }
                      else { await sendReservation({ items, total: subtotal, name, phone, email: email.trim() || null }); setSaved(false); }
                      setStep('done'); clear();
                    } catch {
                      setSendErr('We couldn\'t send that just now. Please try again, or call in at the boutique.');
                    } finally { setSending(false); }
                  }}
                >
                  <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" autoComplete="name" className="h-12 border border-ink/20 px-4 text-base outline-none focus:border-ink" />
                  <input required type="tel" placeholder="Mobile number" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-12 border border-ink/20 px-4 text-base outline-none focus:border-ink" />
                  {!user && <input type="email" placeholder="Email (optional, for your confirmation)" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 border border-ink/20 px-4 text-base outline-none focus:border-ink" />}
                  {sendErr && <p className="text-sm font-medium text-wine" role="alert">{sendErr}</p>}
                  <button className="btn-dark w-full" type="submit" disabled={sending}>{sending ? 'Sending…' : 'Hold my pieces'}</button>
                </form>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
