'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/lib/auth/AuthProvider';
import { friendly } from '@/lib/auth/types';

/** Landing page for the "reset your password" email link. */
export default function ResetPassword() {
  const { auth, user, ready } = useAuth();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <div className="wrap grid min-h-[70svh] place-items-center py-16">
      <div className="w-full max-w-[440px]">
        <h1 className="h-display text-[clamp(44px,5vw,64px)]">Choose a new <em className="text-wine">password.</em></h1>
        {!ready ? (
          <p className="mt-6 text-mute">One moment…</p>
        ) : done ? (
          <div className="mt-8 grid gap-4">
            <p className="text-mute">Your password has been updated.</p>
            <Link href="/account/" className="btn-dark">Go to my account</Link>
          </div>
        ) : !user ? (
          <div className="mt-8 grid gap-4">
            <p className="text-mute">This reset link has expired or was already used. Request a new one and open it on this device.</p>
            <Link href="/account/sign-in/" className="btn-dark">Back to sign in</Link>
          </div>
        ) : (
          <form className="mt-8 grid gap-4" onSubmit={async (e) => {
            e.preventDefault(); setErr('');
            if (pw !== pw2) { setErr('The two passwords don\'t match.'); return; }
            setBusy(true);
            try { await auth!.setNewPassword(pw); setDone(true); } catch (x) { setErr(friendly(x)); } finally { setBusy(false); }
          }}>
            <p className="text-mute">Signed in as <strong className="text-ink">{user.email}</strong>.</p>
            <label className="block"><span className="mb-1.5 block text-[13px] font-semibold">New password (8+ characters)</span>
              <input type="password" required minLength={8} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className="h-[52px] w-full border border-ink/20 px-4 text-base outline-none focus:border-ink" /></label>
            <label className="block"><span className="mb-1.5 block text-[13px] font-semibold">Type it again</span>
              <input type="password" required minLength={8} autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} className="h-[52px] w-full border border-ink/20 px-4 text-base outline-none focus:border-ink" /></label>
            {err && <p className="text-[14px] font-medium text-wine" role="alert">{err}</p>}
            <button className="btn-dark" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
