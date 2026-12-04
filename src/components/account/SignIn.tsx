'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import Img from '../Img';
import Logo from '../Logo';
import { useAuth } from '@/lib/auth/AuthProvider';
import { friendly } from '@/lib/auth/types';
import { site } from '@/data/site';

type View = 'signin' | 'signup' | 'link' | 'linkSent' | 'confirm' | 'google' | 'forgot' | 'sent';

const GoogleG = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
);

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(4, s);
}
const STRENGTH = ['Too short', 'Weak', 'Okay', 'Good', 'Strong'];

const Field = (p: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: React.ReactNode }) => {
  const { label, hint, id, ...rest } = p;
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1.5 flex items-center justify-between text-[13px] font-semibold"><span>{label}</span>{hint}</span>
      <input id={id} {...rest} className="h-[52px] w-full border border-ink/20 bg-white px-4 text-base outline-none transition-colors focus:border-ink" />
    </label>
  );
};

export default function SignIn() {
  const { auth, user, ready, mode } = useAuth();
  const [view, setView] = useState<View>('signin');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [news, setNews] = useState(true);
  const [resendIn, setResendIn] = useState(0);
  const [next, setNext] = useState('/account/');
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const n = q.get('next');
    if (n && n.startsWith('/')) setNext(n);
    if (q.get('mode') === 'signup') setView('signup');
  }, []);

  // already signed in → go on
  useEffect(() => { if (ready && user) window.location.replace(next); }, [ready, user, next]);

  useEffect(() => {
    if (panel.current) gsap.fromTo(panel.current, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out' });
    setErr('');
  }, [view]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const run = async (fn: () => Promise<unknown>) => {
    if (!auth) return;
    setBusy(true); setErr('');
    try { await fn(); } catch (e) { setErr(friendly(e)); } finally { setBusy(false); }
  };

  const sendLink = () => run(async () => {
    await auth!.sendEmailLink(email, next);
    setResendIn(45);
    setView('linkSent');
  });

  const title: Record<View, [string, string]> = {
    signin: ['Welcome', 'back.'], signup: ['Join the', 'list.'], link: ['No password?', 'No problem.'], linkSent: ['Check your', 'inbox.'], confirm: ['One last', 'step.'],
    google: ['Continue with', 'Google.'], forgot: ['Reset your', 'password.'], sent: ['Check your', 'inbox.'],
  };
  const score = strength(pw);

  return (
    <div className="grid min-h-[calc(100svh-110px)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <Img id="1568252542512-9fe8fe9c87bb" alt="Model in a bordeaux tulle ball gown" w={1400} sizes="50vw" priority className="absolute inset-0 h-full w-full object-cover opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <p className="h-display text-[56px]"><Logo accent="text-[#f6b8c4]" /></p>
          <ul className="mt-6 space-y-2 text-white/85">
            <li>Reserve dresses in your size and track your pickups</li>
            <li>Save your wishlist and the looks you build in Try on</li>
            <li>Get first look at new arrivals and restocks</li>
          </ul>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div ref={panel} className="w-full max-w-[440px]">
          {mode === 'demo' && (
            <p className="mb-6 border border-dashed border-ink/25 bg-sand/60 px-4 py-3 text-[13px] text-mute">
              <strong className="text-ink">Demo mode:</strong> accounts are saved only in this browser and no emails are sent. Real email and Google sign-in turn on when the store&apos;s Supabase keys are added.
            </p>
          )}
          <h1 className="h-display text-[clamp(44px,5vw,64px)]">{title[view][0]} <em className="text-wine">{title[view][1]}</em></h1>

          {(view === 'signin' || view === 'signup') && (
            <>
              <div className="mt-6 grid grid-cols-2 border-b border-ink/10" role="tablist">
                {(['signin', 'signup'] as const).map((v) => (
                  <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}
                    className={`-mb-px border-b-2 pb-3 text-[14px] font-semibold ${view === v ? 'border-ink' : 'border-transparent text-mute'}`}>{v === 'signin' ? 'Sign in' : 'Create account'}</button>
                ))}
              </div>
              <div className="mt-6 grid gap-3">
                {(mode === 'demo' || process.env.NEXT_PUBLIC_GOOGLE_AUTH === 'on') && <button onClick={() => (mode === 'supabase' ? run(() => auth!.signInGoogle(next)) : setView('google'))} disabled={busy}
                  className="flex h-[52px] items-center justify-center gap-3 border border-ink/20 bg-white text-[15px] font-semibold transition-colors hover:border-ink disabled:opacity-60">
                  <GoogleG /> Continue with Google
                </button>}
                <button onClick={() => setView('link')} disabled={busy}
                  className="flex h-[52px] items-center justify-center gap-3 border border-ink/20 bg-white text-[15px] font-semibold transition-colors hover:border-ink">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6 8.5 7 8.5-7" /></svg>
                  Email me a sign-in link
                </button>
              </div>
              <div className="my-6 flex items-center gap-4 text-[12px] uppercase tracking-[0.14em] text-mute"><span className="h-px flex-1 bg-ink/10" />or with email<span className="h-px flex-1 bg-ink/10" /></div>
              <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); run(async () => { if (view === 'signup') { const r = await auth!.signUpEmail(name, email, pw); try { localStorage.setItem('vs-signup-news', news ? '1' : '0'); } catch { /* ignore */ } if (r.needsConfirm || !r.user) { setView('confirm'); return; } } else await auth!.signInEmail(email, pw); }); }}>
                {view === 'signup' && <Field id="name" label="Full name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />}
                <Field id="email" label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                <div>
                  <Field id="pw" label="Password" type={showPw ? 'text' : 'password'} required minLength={view === 'signup' ? 8 : undefined}
                    autoComplete={view === 'signup' ? 'new-password' : 'current-password'} value={pw} onChange={(e) => setPw(e.target.value)}
                    hint={<button type="button" onClick={() => setShowPw(!showPw)} className="text-[12px] font-medium text-mute underline underline-offset-4">{showPw ? 'Hide' : 'Show'}</button>} />
                  {view === 'signup' && pw && (
                    <div className="mt-2 flex items-center gap-3" aria-live="polite">
                      <div className="flex flex-1 gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < score ? (score < 2 ? 'bg-wine' : score < 3 ? 'bg-[#c9a04a]' : 'bg-[#3f7a55]') : 'bg-ink/10'}`} />)}</div>
                      <span className="w-16 text-right text-[12px] text-mute">{STRENGTH[pw.length < 8 ? 0 : score]}</span>
                    </div>
                  )}
                </div>
                {view === 'signin' && <button type="button" onClick={() => setView('forgot')} className="-mt-1 justify-self-end text-[13px] text-mute underline underline-offset-4">Forgot password?</button>}
                {view === 'signup' && (
                  <label className="flex items-start gap-3 text-[14px] text-mute">
                    <input type="checkbox" checked={news} onChange={(e) => setNews(e.target.checked)} className="mt-1 h-4 w-4 accent-[#6b1322]" />
                    Email me new arrivals, restocks and private shopping nights.
                  </label>
                )}
                {err && <p className="text-[14px] font-medium text-wine" role="alert">{err}</p>}
                <button className="btn-dark w-full" disabled={busy}>{busy ? 'One moment…' : view === 'signup' ? 'Create my account' : 'Sign in'}</button>
                {view === 'signup' && <p className="text-[12px] text-mute">We only use your details for your reservations and the updates you choose. You can delete your account at any time.</p>}
              </form>
            </>
          )}

          {view === 'link' && (
            <form className="mt-8 grid gap-4" onSubmit={(e) => { e.preventDefault(); sendLink(); }}>
              <p className="text-mute">We&apos;ll email you a one-click link that signs you straight in. New here? The same link creates your account.</p>
              <Field id="lemail" label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              {err && <p className="text-[14px] font-medium text-wine" role="alert">{err}</p>}
              <button className="btn-dark w-full" disabled={busy}>{busy ? 'Sending…' : 'Email me a link'}</button>
              <button type="button" onClick={() => setView('signin')} className="text-[14px] text-mute underline underline-offset-4">Use a password instead</button>
            </form>
          )}

          {view === 'linkSent' && (
            <div className="mt-8 grid gap-4">
              <p className="text-mute">We sent a sign-in link to <strong className="text-ink">{email}</strong>. Open it on this device and you&apos;re in. It can take a minute, so check your spam folder too.</p>
              {mode === 'demo' && auth?.demoOpenEmailLink && (
                <button onClick={() => run(() => auth.demoOpenEmailLink!(email))} className="bg-sand px-4 py-3 text-left text-[14px] hover:bg-clay/60">
                  <strong>Demo:</strong> no real email is sent. Click here to open the link as if it came from your inbox.
                </button>
              )}
              {err && <p className="text-[14px] font-medium text-wine" role="alert">{err}</p>}
              <div className="flex justify-between text-[14px] text-mute">
                <button onClick={() => setView('link')} className="underline underline-offset-4">Use a different email</button>
                <button onClick={sendLink} disabled={resendIn > 0 || busy} className="underline underline-offset-4 disabled:no-underline disabled:opacity-60">{resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend link'}</button>
              </div>
            </div>
          )}

          {view === 'confirm' && (
            <div className="mt-8 grid gap-4">
              <p className="text-mute">We sent a confirmation link to <strong className="text-ink">{email}</strong>. Click it to activate your account. You&apos;ll come straight back here, signed in.</p>
              <p className="text-[13px] text-mute">Look for an email from <strong className="text-ink">vhe &amp; she</strong> with the subject &ldquo;Confirm your email for vhe &amp; she&rdquo;. It can take a minute, so check your spam folder too.</p>
              <button onClick={() => setView('signin')} className="btn-line w-full">Back to sign in</button>
            </div>
          )}

          {view === 'google' && (
            <form className="mt-8 grid gap-4" onSubmit={(e) => { e.preventDefault(); run(() => auth!.signInGoogle(next, email)); }}>
              <p className="text-mute">In demo mode there&apos;s no connection to Google yet. Enter the Gmail address you&apos;d use and we&apos;ll create your demo account with it. On the live site this button opens Google&apos;s own sign-in window.</p>
              <Field id="gmail" label="Google email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              {err && <p className="text-[14px] font-medium text-wine" role="alert">{err}</p>}
              <button className="btn-dark w-full" disabled={busy}>{busy ? 'One moment…' : 'Continue'}</button>
              <button type="button" onClick={() => setView('signin')} className="text-[14px] text-mute underline underline-offset-4">Back</button>
            </form>
          )}

          {view === 'forgot' && (
            <form className="mt-8 grid gap-4" onSubmit={(e) => { e.preventDefault(); run(async () => { await auth!.resetPassword(email); setView('sent'); }); }}>
              <p className="text-mute">Enter your account email and we&apos;ll send you a link to choose a new password.</p>
              <Field id="femail" label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              {err && <p className="text-[14px] font-medium text-wine" role="alert">{err}</p>}
              <button className="btn-dark w-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
              <button type="button" onClick={() => setView('signin')} className="text-[14px] text-mute underline underline-offset-4">Back to sign in</button>
            </form>
          )}

          {view === 'sent' && (
            <div className="mt-8 grid gap-4">
              <p className="text-mute">If there&apos;s an account for <strong className="text-ink">{email}</strong>, a reset link is on its way. It can take a minute, so check your spam folder too.{mode === 'demo' ? ' (Demo mode doesn\'t send real emails.)' : ''}</p>
              <button onClick={() => setView('signin')} className="btn-dark w-full">Back to sign in</button>
            </div>
          )}

          <p className="mt-10 text-center text-[13px] text-mute">Questions about an order? Visit us at {site.street} or message <a className="underline underline-offset-4" href={site.instagramUrl} target="_blank" rel="noopener">@{site.instagram}</a>. <Link href="/" className="underline underline-offset-4">Back to the shop</Link></p>
        </div>
      </div>
    </div>
  );
}
