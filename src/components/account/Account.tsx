'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import gsap from 'gsap';
import Img from '../Img';
import ProductCard from '../ProductCard';
import { useAuth } from '@/lib/auth/AuthProvider';
import { friendly } from '@/lib/auth/types';
import { newId, useAccount, type Address, type Prefs, type SizeProfile } from '@/lib/account';
import { money, productHref, SIZES } from '@/data/products';
import { useCatalog } from '@/lib/catalog';
import { getSupabase } from '@/lib/supabase';
import { site } from '@/data/site';
import { useBag } from '../BagProvider';

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'reservations', label: 'Reservations' },
  { id: 'wishlist', label: 'Wishlist' },
  { id: 'looks', label: 'Saved looks' },
  { id: 'sizes', label: 'Size profile' },
  { id: 'addresses', label: 'Addresses' },
  { id: 'profile', label: 'Profile & security' },
  { id: 'preferences', label: 'Preferences' },
] as const;
type Sec = (typeof SECTIONS)[number]['id'];

const STATUS: Record<string, [string, string]> = {
  requested: ['Requested', 'bg-[#f3e3c3] text-[#7a5a14]'],
  ready: ['Ready for pickup', 'bg-[#d7ead9] text-[#2f5d3a]'],
  'picked-up': ['Picked up', 'bg-sand text-mute'],
  cancelled: ['Cancelled', 'bg-sand text-mute line-through'],
};
const date = (t: number) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function H({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-6">
      <h2 className="h-display text-[clamp(34px,3.6vw,48px)]">{children}</h2>
      {sub && <p className="mt-2 text-mute">{sub}</p>}
    </div>
  );
}
function Empty({ title, text, cta }: { title: string; text: string; cta?: React.ReactNode }) {
  return (
    <div className="border border-dashed border-ink/20 px-6 py-14 text-center">
      <p className="font-display text-[26px]">{title}</p>
      <p className="mx-auto mt-2 max-w-[40ch] text-mute">{text}</p>
      {cta && <div className="mt-6">{cta}</div>}
    </div>
  );
}
const Input = (p: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) => {
  const { label, ...rest } = p;
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold">{label}</span>
      <input {...rest} className="h-12 w-full border border-ink/20 bg-white px-4 text-base outline-none focus:border-ink disabled:bg-sand/50 disabled:text-mute" />
    </label>
  );
};
const Toggle = ({ on, set, label, text }: { on: boolean; set: (v: boolean) => void; label: string; text: string }) => (
  <label className="flex cursor-pointer items-start justify-between gap-6 border-b border-ink/10 py-4">
    <span><span className="block font-semibold">{label}</span><span className="text-sm text-mute">{text}</span></span>
    <span className="relative mt-1 inline-flex shrink-0">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="peer sr-only" />
      <span className="h-7 w-12 rounded-full bg-ink/15 transition-colors peer-checked:bg-wine peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-wine" />
      <span className="absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
    </span>
  </label>
);

export default function Account() {
  const { find: findProduct } = useCatalog();
  const { user, ready, auth, mode } = useAuth();
  const acct = useAccount();
  const { add, setOpen } = useBag();
  const [sec, setSec] = useState<Sec>('overview');
  const [toast, setToast] = useState('');

  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1) as Sec;
      setSec(SECTIONS.some((s) => s.id === h) ? h : 'overview');
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  useEffect(() => { if (ready && !user) window.location.replace('/account/sign-in/?next=/account/'); }, [ready, user]);
  useEffect(() => { gsap.fromTo('.acct-pane', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out' }); }, [sec]);
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(''), 2600); };
  const go = (id: Sec) => { window.location.hash = id; };

  if (!ready || !user || acct.loading) return <div className="grid min-h-[60svh] place-items-center text-mute">Loading your account…</div>;

  const { data } = acct;
  const active = data.reservations.filter((r) => r.status === 'requested' || r.status === 'ready');
  const first = user.name.split(' ')[0];

  return (
    <div className="wrap py-10 lg:py-14">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="flex items-center gap-5">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-wine font-display text-[28px] text-white">{(user.name[0] || '?').toUpperCase()}</span>
          <div>
            <p className="eyebrow text-wine">My account</p>
            <h1 className="h-display mt-1 text-[clamp(40px,4.6vw,64px)]">Hello, <em>{first}.</em></h1>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <StaffLink />
          <button onClick={() => auth?.signOut().then(() => window.location.replace('/'))} className="btn-line">Sign out</button>
        </div>
      </div>
      {mode === 'demo' && <p className="mb-8 border border-dashed border-ink/25 bg-sand/60 px-4 py-3 text-[13px] text-mute"><strong className="text-ink">Demo mode:</strong> this account and its data live only in this browser until the store connects Supabase.</p>}

      <div className="grid gap-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14">
        <nav aria-label="Account" className="no-bar -mx-5 flex gap-1 overflow-x-auto px-5 lg:mx-0 lg:block lg:space-y-1 lg:px-0">
          {SECTIONS.map((s) => {
            const count = s.id === 'reservations' ? active.length : s.id === 'wishlist' ? data.wishlist.length : s.id === 'looks' ? data.looks.length : 0;
            return (
              <a key={s.id} href={`#${s.id}`} aria-current={sec === s.id ? 'page' : undefined}
                className={`flex shrink-0 items-center justify-between gap-3 rounded-full px-4 py-2.5 text-[14px] font-medium transition-colors lg:rounded-none lg:border-l-2 lg:px-5 ${sec === s.id ? 'bg-ink text-white lg:border-wine lg:bg-transparent lg:text-ink' : 'hover:bg-sand lg:border-transparent'}`}>
                {s.label}
                {count > 0 && <span className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] ${sec === s.id ? 'bg-white text-ink lg:bg-wine lg:text-white' : 'bg-wine text-white'}`}>{count}</span>}
              </a>
            );
          })}
        </nav>

        <div className="acct-pane min-w-0">
          {sec === 'overview' && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  ['reservations', 'Active reservations', active.length],
                  ['wishlist', 'Saved dresses', data.wishlist.length],
                  ['looks', 'Saved looks', data.looks.length],
                ].map(([id, label, n]) => (
                  <button key={id as string} onClick={() => go(id as Sec)} className="group border border-ink/10 bg-white p-6 text-left transition-colors hover:border-ink">
                    <p className="font-display text-[48px] leading-none">{n}</p>
                    <p className="mt-2 text-mute">{label} <span className="inline-block transition-transform group-hover:translate-x-1">&rarr;</span></p>
                  </button>
                ))}
              </div>
              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                <div className="bg-ink p-7 text-white">
                  <p className="eyebrow text-[#f6b8c4]">Next pickup</p>
                  {active[0] ? (
                    <>
                      <p className="mt-3 font-display text-[30px] leading-tight">{active[0].items.map((i) => i.name).join(', ')}</p>
                      <p className="mt-2 text-white/75">{STATUS[active[0].status][0]} · {site.street}, Shawnee</p>
                      <button onClick={() => go('reservations')} className="btn-light mt-6">View reservation</button>
                    </>
                  ) : (
                    <>
                      <p className="mt-3 font-display text-[30px] leading-tight">Nothing on hold yet.</p>
                      <p className="mt-2 text-white/75">Reserve any dress in your size and we&apos;ll have it waiting in the fitting room.</p>
                      <Link href="/shop/" className="btn-light mt-6">Shop dresses</Link>
                    </>
                  )}
                </div>
                <div className="bg-sand p-7">
                  <p className="eyebrow text-wine">Your fit</p>
                  {data.sizes.dress ? (
                    <p className="mt-3 font-display text-[30px] leading-tight">Size {data.sizes.dress}{data.sizes.fit ? `, ${data.sizes.fit === 'true' ? 'true to size' : data.sizes.fit} fit` : ''}</p>
                  ) : (
                    <p className="mt-3 font-display text-[30px] leading-tight">Tell us your size once.</p>
                  )}
                  <p className="mt-2 text-mute">We&apos;ll pre-select it on every dress and in Try on.</p>
                  <button onClick={() => go('sizes')} className="btn-line mt-6">{data.sizes.dress ? 'Edit size profile' : 'Add my size'}</button>
                </div>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <button onClick={() => window.dispatchEvent(new Event('styleme:open'))} className="border border-ink/10 p-6 text-left hover:border-ink"><p className="font-display text-[22px]">Style me</p><p className="text-sm text-mute">Three taps to your dress</p></button>
                <Link href="/try-on/" className="border border-ink/10 p-6 hover:border-ink"><p className="font-display text-[22px]">Try on</p><p className="text-sm text-mute">Build and save a look</p></Link>
                <Link href="/studio/" className="border border-ink/10 p-6 hover:border-ink"><p className="font-display text-[22px]">Design studio</p><p className="text-sm text-mute">Make it in your color</p></Link>
              </div>
            </>
          )}

          {sec === 'reservations' && (
            <>
              <H sub={`Pieces you've asked us to hold at ${site.street}. Pay when you pick up.`}>Reservations</H>
              {data.reservations.length === 0 ? (
                <Empty title="No reservations yet" text="Add dresses to your bag and choose Reserve for pickup. They'll show up here so you can track them." cta={<Link href="/shop/" className="btn-dark">Shop dresses</Link>} />
              ) : (
                <ul className="space-y-4">
                  {data.reservations.map((r) => (
                    <li key={r.id} className="border border-ink/10 bg-white p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold">Reservation #{r.id.slice(0, 6).toUpperCase()}</p>
                          <p className="text-sm text-mute">{date(r.createdAt)} · for {r.name}{r.phone ? ` · ${r.phone}` : ''}</p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-[12px] font-semibold ${STATUS[r.status][1]}`}>{STATUS[r.status][0]}</span>
                      </div>
                      <ol className="mt-5 grid grid-cols-3 gap-2 text-center text-[12px] text-mute" aria-label="Progress">
                        {['Requested', 'Ready for pickup', 'Picked up'].map((s, i) => {
                          const step = r.status === 'requested' ? 0 : r.status === 'ready' ? 1 : r.status === 'picked-up' ? 2 : -1;
                          return <li key={s}><span className={`mb-1.5 block h-1 rounded-full ${i <= step ? 'bg-wine' : 'bg-ink/10'}`} />{s}</li>;
                        })}
                      </ol>
                      <ul className="mt-5 divide-y divide-ink/10">
                        {r.items.map((i) => (
                          <li key={i.slug + i.size} className="flex items-center gap-4 py-3">
                            <Img id={i.img} alt="" w={140} sizes="56px" className="aspect-[3/4] w-14 object-cover" />
                            <div className="min-w-0 flex-1"><Link href={productHref(i.slug)} className="font-display text-[19px] hover:underline">{i.name}</Link><p className="text-sm text-mute">Size {i.size} · Qty {i.qty}</p></div>
                            <p className="font-medium">{money(i.price * i.qty)}</p>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-4">
                        <p className="font-semibold">Total {money(r.total)} <span className="font-normal text-mute">· pay in store</span></p>
                        <div className="flex gap-3">
                          <a href={site.mapsUrl} target="_blank" rel="noopener" className="text-sm underline underline-offset-4">Directions</a>
                          {r.status === 'requested' && <button onClick={async () => { await acct.cancelReservation(r.id); flash('Reservation cancelled'); }} className="text-sm text-wine underline underline-offset-4">Cancel request</button>}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {sec === 'wishlist' && (
            <>
              <H sub="Tap the heart on any dress to save it here.">Wishlist</H>
              {data.wishlist.length === 0 ? (
                <Empty title="Your wishlist is empty" text="Tap the heart on any dress or coat to keep it here for later." cta={<Link href="/shop/" className="btn-dark">Browse the collection</Link>} />
              ) : (
                <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3">
                  {data.wishlist.map((s) => findProduct(s)).filter(Boolean).map((p) => <ProductCard key={p!.slug} p={p!} />)}
                </div>
              )}
            </>
          )}

          {sec === 'looks' && (
            <>
              <H sub="Outfits you saved in Try on.">Saved looks</H>
              {data.looks.length === 0 ? (
                <Empty title="No saved looks yet" text="Build an outfit in Try on, a dress with a coat over it, and tap Save this look." cta={<Link href="/try-on/" className="btn-dark">Open Try on</Link>} />
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2">
                  {data.looks.map((l) => {
                    const d = findProduct(l.dress), o = l.outer ? findProduct(l.outer) : null;
                    if (!d) return null;
                    const total = d.price + (o?.price ?? 0);
                    return (
                      <li key={l.id} className="border border-ink/10 bg-white p-5">
                        <div className="flex gap-3">
                          <Img id={d.img} alt={d.alt} w={240} sizes="120px" className="aspect-[3/4] w-1/2 object-cover" />
                          {o ? <Img id={o.img} alt={o.alt} w={240} sizes="120px" className="aspect-[3/4] w-1/2 object-cover" /> : <span className="grid aspect-[3/4] w-1/2 place-items-center bg-sand text-sm text-mute">No layer</span>}
                        </div>
                        <p className="mt-4 font-display text-[20px] leading-tight">{d.name}{o ? ` + ${o.name}` : ''}</p>
                        <p className="text-sm text-mute">{money(total)} · saved {date(l.createdAt)}</p>
                        <div className="mt-4 flex flex-wrap gap-2">
                          <Link href={`/try-on/?item=${d.slug}${o ? `&outer=${o.slug}` : ''}`} className="btn-dark !min-h-[44px] !px-5">Try it on</Link>
                          <button onClick={() => { const sz = data.sizes.dress || 'M'; add(d.slug, sz); if (o) add(o.slug, sz); setOpen(true); }} className="btn-line !min-h-[44px] !px-5">Add look to bag</button>
                          <button onClick={() => acct.removeLook(l.id)} className="px-2 text-sm text-mute underline underline-offset-4">Remove</button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}

          {sec === 'sizes' && <Sizes initial={data.sizes} onSave={(s) => { acct.setSizes(s); flash('Size profile saved'); }} />}
          {sec === 'addresses' && <Addresses list={data.addresses} name={user.name} onSave={(a) => { acct.saveAddress(a); flash('Address saved'); }} onRemove={(id) => { acct.removeAddress(id); flash('Address removed'); }} />}
          {sec === 'profile' && <Profile flash={flash} />}
          {sec === 'preferences' && <Preferences initial={data.prefs} onSave={(p) => { acct.setPrefs(p); flash('Preferences saved'); }} />}
        </div>
      </div>

      <div aria-live="polite" className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 bg-ink px-5 py-3 text-sm text-white shadow-lg transition-all duration-300 ${toast ? 'opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}>{toast}</div>
    </div>
  );
}

function Sizes({ initial, onSave }: { initial: SizeProfile; onSave: (s: SizeProfile) => void }) {
  const [s, set] = useState(initial);
  useEffect(() => set(initial), [initial]);
  return (
    <>
      <H sub="Saved once, pre-selected on every dress and in Try on.">Size profile</H>
      <form className="grid max-w-xl gap-6" onSubmit={(e) => { e.preventDefault(); onSave(s); }}>
        <div>
          <p className="mb-2 text-[13px] font-semibold">Your usual dress size</p>
          <div className="grid grid-cols-5 gap-2">
            {SIZES.map((z) => <button type="button" key={z} onClick={() => set({ ...s, dress: z })} aria-pressed={s.dress === z} className={`h-12 border text-sm font-semibold ${s.dress === z ? 'border-ink bg-ink text-white' : 'border-ink/20 hover:border-ink'}`}>{z}</button>)}
          </div>
        </div>
        <div>
          <p className="mb-2 text-[13px] font-semibold">How do you like things to fit?</p>
          <div className="flex flex-wrap gap-2">
            {([['fitted', 'Fitted'], ['true', 'True to size'], ['relaxed', 'Relaxed']] as const).map(([v, t]) => (
              <button type="button" key={v} onClick={() => set({ ...s, fit: v })} aria-pressed={s.fit === v} className={`h-11 rounded-full border px-5 text-sm font-semibold ${s.fit === v ? 'border-ink bg-ink text-white' : 'border-ink/20 hover:border-ink'}`}>{t}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Input label="Height" placeholder={'5\'6"'} value={s.height} onChange={(e) => set({ ...s, height: e.target.value })} />
          <Input label="Bust (in)" inputMode="decimal" placeholder="34" value={s.bust} onChange={(e) => set({ ...s, bust: e.target.value })} />
          <Input label="Waist (in)" inputMode="decimal" placeholder="27" value={s.waist} onChange={(e) => set({ ...s, waist: e.target.value })} />
          <Input label="Hips (in)" inputMode="decimal" placeholder="37" value={s.hips} onChange={(e) => set({ ...s, hips: e.target.value })} />
        </div>
        <p className="text-sm text-mute">Measurements are optional. They help us suggest a size when you reserve.</p>
        <button className="btn-dark justify-self-start">Save size profile</button>
      </form>
    </>
  );
}

function Addresses({ list, name, onSave, onRemove }: { list: Address[]; name: string; onSave: (a: Address) => void; onRemove: (id: string) => void }) {
  const blank = (): Address => ({ id: newId(), label: 'Home', name, line1: '', line2: '', city: '', state: 'KS', zip: '', phone: '', isDefault: list.length === 0 });
  const [edit, setEdit] = useState<Address | null>(null);
  return (
    <>
      <H sub="For delivery once the online shop ships. Pickup at the boutique is always free.">Addresses</H>
      {edit ? (
        <form className="grid max-w-xl gap-4" onSubmit={(e) => { e.preventDefault(); onSave(edit); setEdit(null); }}>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Label" placeholder="Home, Work…" value={edit.label} onChange={(e) => setEdit({ ...edit, label: e.target.value })} />
            <Input label="Full name" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
          </div>
          <Input label="Street address" required autoComplete="address-line1" value={edit.line1} onChange={(e) => setEdit({ ...edit, line1: e.target.value })} />
          <Input label="Apartment, suite (optional)" autoComplete="address-line2" value={edit.line2} onChange={(e) => setEdit({ ...edit, line2: e.target.value })} />
          <div className="grid grid-cols-[1fr_90px_120px] gap-4">
            <Input label="City" required autoComplete="address-level2" value={edit.city} onChange={(e) => setEdit({ ...edit, city: e.target.value })} />
            <Input label="State" required maxLength={2} autoComplete="address-level1" value={edit.state} onChange={(e) => setEdit({ ...edit, state: e.target.value.toUpperCase() })} />
            <Input label="ZIP" required inputMode="numeric" pattern="\d{5}(-\d{4})?" autoComplete="postal-code" value={edit.zip} onChange={(e) => setEdit({ ...edit, zip: e.target.value })} />
          </div>
          <Input label="Phone" type="tel" autoComplete="tel" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} />
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={edit.isDefault} onChange={(e) => setEdit({ ...edit, isDefault: e.target.checked })} className="h-4 w-4 accent-[#6b1322]" /> Make this my default address</label>
          <div className="flex gap-3"><button className="btn-dark">Save address</button><button type="button" onClick={() => setEdit(null)} className="btn-line">Cancel</button></div>
        </form>
      ) : (
        <>
          {list.length === 0 ? (
            <Empty title="No saved addresses" text="Add one now so checkout is quick when delivery is available." cta={<button onClick={() => setEdit(blank())} className="btn-dark">Add an address</button>} />
          ) : (
            <>
              <ul className="grid gap-4 sm:grid-cols-2">
                {list.map((a) => (
                  <li key={a.id} className="border border-ink/10 bg-white p-5">
                    <p className="flex items-center gap-2 font-semibold">{a.label}{a.isDefault && <span className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-semibold text-mute">Default</span>}</p>
                    <p className="mt-2 text-mute">{a.name}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.zip}{a.phone ? <><br />{a.phone}</> : null}</p>
                    <div className="mt-4 flex gap-4 text-sm">
                      <button onClick={() => setEdit(a)} className="underline underline-offset-4">Edit</button>
                      {!a.isDefault && <button onClick={() => onSave({ ...a, isDefault: true })} className="underline underline-offset-4">Make default</button>}
                      <button onClick={() => onRemove(a.id)} className="text-wine underline underline-offset-4">Remove</button>
                    </div>
                  </li>
                ))}
              </ul>
              <button onClick={() => setEdit(blank())} className="btn-line mt-6">Add another address</button>
            </>
          )}
        </>
      )}
    </>
  );
}

function Profile({ flash }: { flash: (t: string) => void }) {
  const { user, auth } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [cur, setCur] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [confirmDel, setConfirmDel] = useState('');
  if (!user || !auth) return null;
  const has = (p: string) => user.providers.includes(p as never);
  return (
    <>
      <H sub="Your details and how you sign in.">Profile &amp; security</H>
      <form className="grid max-w-xl gap-4" onSubmit={async (e) => { e.preventDefault(); try { await auth.updateName(name); flash('Name updated'); } catch (x) { setErr(friendly(x)); } }}>
        <Input label="Full name" required value={name} onChange={(e) => setName(e.target.value)} />
        <Input label="Email" value={user.email || 'Not added'} disabled />
        <button className="btn-dark justify-self-start">Save changes</button>
      </form>

      <div className="mt-12 max-w-xl">
        <h3 className="font-display text-[28px]">Sign-in methods</h3>
        <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
          {[['google', 'Google'], ['email-link', 'Email sign-in link'], ['password', 'Email and password']].map(([k, t]) => (
            <li key={k} className="flex items-center justify-between py-3"><span>{t}</span><span className={`text-sm font-semibold ${has(k) ? 'text-[#2f5d3a]' : 'text-mute'}`}>{has(k) ? 'Connected' : 'Not connected'}</span></li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-mute">Member since {date(user.createdAt)}</p>
      </div>

      {user.email && (
        <form className="mt-12 grid max-w-xl gap-4" onSubmit={async (e) => {
          e.preventDefault(); setErr('');
          try { await auth.changePassword(cur, pw); setCur(''); setPw(''); flash('Password updated'); } catch (x) { setErr(friendly(x)); }
        }}>
          <h3 className="font-display text-[28px]">{has('password') ? 'Change password' : 'Add a password'}</h3>
          {has('password') && <Input label="Current password" type="password" autoComplete="current-password" required value={cur} onChange={(e) => setCur(e.target.value)} />}
          <Input label="New password (8+ characters)" type="password" autoComplete="new-password" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} />
          {err && <p className="text-sm font-medium text-wine" role="alert">{err}</p>}
          <button className="btn-line justify-self-start">Update password</button>
        </form>
      )}

      <div className="mt-14 max-w-xl border border-wine/30 p-6">
        <h3 className="font-display text-[26px] text-wine">Delete account</h3>
        <p className="mt-2 text-sm text-mute">This permanently removes your account, wishlist, saved looks, size profile and addresses. Reservations already sent to the boutique stay with the boutique without your account attached.</p>
        <label className="mt-4 block text-sm">Type <strong>DELETE</strong> to confirm
          <input value={confirmDel} onChange={(e) => setConfirmDel(e.target.value)} className="mt-1.5 h-11 w-full border border-ink/20 px-3 text-base outline-none focus:border-ink" />
        </label>
        <button disabled={confirmDel !== 'DELETE'} onClick={async () => { try { await auth.deleteAccount(); window.location.replace('/'); } catch (x) { setErr(friendly(x)); } }}
          className="btn mt-4 bg-wine text-white disabled:cursor-not-allowed disabled:opacity-40">Delete my account</button>
      </div>
    </>
  );
}

function Preferences({ initial, onSave }: { initial: Prefs; onSave: (p: Prefs) => void }) {
  const [p, set] = useState(initial);
  useEffect(() => set(initial), [initial]);
  const VIBES = ['Romantic', 'Bold', 'Effortless', 'Classic', 'Evening gowns', 'Prints'];
  return (
    <>
      <H sub="Choose what you hear from us. Change it any time.">Preferences</H>
      <form className="max-w-xl" onSubmit={(e) => { e.preventDefault(); onSave(p); }}>
        <Toggle on={p.emailNews} set={(v) => set({ ...p, emailNews: v })} label="New arrivals by email" text="One short email when something new lands on the rack." />
        <Toggle on={p.restock} set={(v) => set({ ...p, restock: v })} label="Restock alerts" text="Tell me when a wishlist dress is back in my size." />
        <Toggle on={p.events} set={(v) => set({ ...p, events: v })} label="Private shopping nights" text="Invitations to after-hours events at the boutique." />
        <div className="mt-8">
          <p className="mb-3 text-[13px] font-semibold">Styles you love</p>
          <div className="flex flex-wrap gap-2">
            {VIBES.map((v) => {
              const on = p.vibes.includes(v);
              return <button type="button" key={v} aria-pressed={on} onClick={() => set({ ...p, vibes: on ? p.vibes.filter((x) => x !== v) : [...p.vibes, v] })} className={`h-10 rounded-full border px-4 text-sm font-semibold ${on ? 'border-ink bg-ink text-white' : 'border-ink/20 hover:border-ink'}`}>{v}</button>;
            })}
          </div>
        </div>
        <div className="mt-8 max-w-[240px]"><Input label="Birthday (for a little treat)" type="date" value={p.birthday} onChange={(e) => set({ ...p, birthday: e.target.value })} /></div>
        <button className="btn-dark mt-8">Save preferences</button>
      </form>
    </>
  );
}

/** Shows a shortcut to the store dashboard for staff accounts. */
function StaffLink() {
  const { user, mode } = useAuth();
  const [staff, setStaff] = useState(false);
  useEffect(() => {
    if (mode !== 'supabase' || !user) return;
    getSupabase()?.then((c) => c.rpc('is_admin')).then(({ data }) => setStaff(data === true)).catch(() => {});
  }, [mode, user]);
  return staff ? <Link href="/admin/" className="btn-dark">Store dashboard</Link> : null;
}
