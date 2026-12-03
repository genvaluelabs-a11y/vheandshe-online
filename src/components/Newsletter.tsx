'use client';
import { useState } from 'react';
import { submitRow } from '@/lib/supabase';

export default function Newsletter() {
  const [done, setDone] = useState(false);
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      await submitRow('newsletter', { email: email.trim().toLowerCase() });
      setDone(true);
    } catch {
      setErr('That didn\'t go through. Please try again.');
    } finally { setBusy(false); }
  };

  return (
    <section className="bg-wine text-white">
      <div className="wrap grid items-center gap-10 py-20 md:grid-cols-2 md:py-24">
        <h2 className="h-display text-[clamp(44px,5.5vw,84px)]" data-reveal>First to <em>the rack.</em></h2>
        <div data-reveal>
          <p className="mb-6 max-w-[44ch] text-white/80">New arrivals, restocks and private shopping nights. One short email, only when there&apos;s something worth seeing.</p>
          {done ? (
            <p className="font-display text-[28px]">You&apos;re on the list. See you soon.</p>
          ) : (
            <form className="flex flex-col gap-3 sm:flex-row" onSubmit={submit}>
              <label className="sr-only" htmlFor="nl-email">Email address</label>
              <input id="nl-email" type="email" required placeholder="Your email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                className="h-[52px] flex-1 border border-white/40 bg-transparent px-5 text-base text-white placeholder:text-white/60 outline-none focus:border-white" />
              <button type="submit" disabled={busy} className="btn-light">{busy ? 'Signing up…' : 'Sign up'}</button>
            </form>
          )}
          {err && <p className="mt-3 text-sm text-white" role="alert">{err}</p>}
        </div>
      </div>
    </section>
  );
}
