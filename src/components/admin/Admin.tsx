'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth/AuthProvider';
import { getSupabase } from '@/lib/supabase';
import Reservations from './Reservations';
import Products from './Products';
import { Newsletter, Requests } from './Inbox';
import { Toast } from './shared';

const TABS = [
  { key: 'reservations', label: 'Reservations' },
  { key: 'products', label: 'Products' },
  { key: 'requests', label: 'Design requests' },
  { key: 'newsletter', label: 'Newsletter' },
] as const;
type Tab = (typeof TABS)[number]['key'];

/** The store's private dashboard at /admin. Only emails on the staff list (supabase/store-dashboard.sql) get in. */
export default function Admin() {
  const { user, ready, mode, auth } = useAuth();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>('reservations');
  const [toast, setToast] = useState('');
  const [newCount, setNewCount] = useState(0);

  const flash = useCallback((t: string) => { setToast(t); window.setTimeout(() => setToast((x) => (x === t ? '' : x)), 3200); }, []);

  useEffect(() => {
    const h = window.location.hash.slice(1) as Tab;
    if (TABS.some((t) => t.key === h)) setTab(h);
  }, []);
  const choose = (t: Tab) => { setTab(t); window.history.replaceState(null, '', `#${t}`); };

  useEffect(() => {
    if (!ready || !user || mode !== 'supabase') return;
    let alive = true;
    (async () => {
      try {
        const c = await getSupabase()!;
        const { data, error } = await c.rpc('is_admin');
        if (alive) setAllowed(!error && data === true);
      } catch { if (alive) setAllowed(false); }
    })();
    return () => { alive = false; };
  }, [ready, user, mode]);

  useEffect(() => { document.title = newCount ? `(${newCount}) Store dashboard | vhe & she` : 'Store dashboard | vhe & she'; }, [newCount]);

  const shell = (body: React.ReactNode) => (
    <div className="wrap grid min-h-[70vh] place-items-center py-24">
      <div className="max-w-[520px] text-center">{body}</div>
    </div>
  );

  if (mode === 'demo') return shell(<>
    <p className="eyebrow text-wine">Store dashboard</p>
    <h1 className="h-display mt-4 text-[clamp(40px,5vw,64px)]">Connect the database first.</h1>
    <p className="mt-4 text-mute">The dashboard needs Supabase. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then run supabase/store-dashboard.sql. See SETUP-STORE.md.</p>
  </>);
  if (!ready || (user && allowed === null)) return shell(<p className="text-mute" aria-live="polite">Opening the dashboard…</p>);
  if (!user) return shell(<>
    <p className="eyebrow text-wine">Store dashboard</p>
    <h1 className="h-display mt-4 text-[clamp(40px,5vw,64px)]">Staff only.</h1>
    <p className="mt-4 text-mute">Sign in with the store&apos;s staff account to manage reservations and products.</p>
    <Link href="/account/sign-in/?next=/admin/" className="btn-dark mt-8 inline-flex">Sign in</Link>
  </>);
  if (!allowed) return shell(<>
    <p className="eyebrow text-wine">Store dashboard</p>
    <h1 className="h-display mt-4 text-[clamp(40px,5vw,64px)]">This account isn&apos;t on the staff list.</h1>
    <p className="mt-4 text-mute">You&apos;re signed in as <strong className="text-ink">{user.email}</strong>. Ask the owner to add this email in Supabase (table <code>store_admins</code>), and make sure the email address has been confirmed.</p>
    <div className="mt-8 flex justify-center gap-3">
      <button onClick={() => auth?.signOut()} className="btn-line">Sign out</button>
      <Link href="/" className="btn-dark">Back to the shop</Link>
    </div>
  </>);

  return (
    <div className="min-h-screen bg-[#f6f2ee]">
      <div className="wrap py-8 md:py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-wine">Store dashboard</p>
            <h1 className="h-display mt-3 text-[clamp(40px,5vw,72px)]">Good {greeting()}.</h1>
          </div>
          <p className="text-sm text-mute">Signed in as {user.email} · <button onClick={() => auth?.signOut()} className="font-semibold text-ink underline-offset-4 hover:underline">Sign out</button></p>
        </div>
        <nav className="no-bar -mx-1 mt-8 flex gap-6 overflow-x-auto border-b border-ink/10 px-1" role="tablist" aria-label="Dashboard sections">
          {TABS.map((t) => (
            <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => choose(t.key)}
              className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 pb-3 text-[15px] font-semibold transition-colors ${tab === t.key ? 'border-ink text-ink' : 'border-transparent text-mute hover:text-ink'}`}>
              {t.label}
              {t.key === 'reservations' && newCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-wine px-1.5 text-[11px] text-white">{newCount}</span>}
            </button>
          ))}
        </nav>
        <div className="mt-8">
          <div hidden={tab !== 'reservations'}><Reservations flash={flash} onNewCount={setNewCount} /></div>
          {tab === 'products' && <Products flash={flash} />}
          {tab === 'requests' && <Requests flash={flash} />}
          {tab === 'newsletter' && <Newsletter flash={flash} />}
        </div>
      </div>
      <Toast text={toast} />
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}
