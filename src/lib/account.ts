'use client';
import { createContext, createElement, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './auth/AuthProvider';
import { getSupabase } from './supabase';

/* Per-customer data: reservations, wishlist, saved looks, sizes, addresses, preferences.
 * - Supabase mode: stored in the `customer_data` and `reservations` tables (see supabase/setup.sql),
 *   so it follows the customer across devices and the boutique sees reservations.
 * - Demo mode: stored in this browser.
 * Guests get a wishlist in this browser that merges into their account at sign-in. */

export type ReservationItem = { slug: string; name: string; size: string; qty: number; price: number; img: string };
export type Reservation = { id: string; createdAt: number; items: ReservationItem[]; total: number; name: string; phone: string; status: 'requested' | 'ready' | 'picked-up' | 'cancelled' };
export type SavedLook = { id: string; createdAt: number; dress: string; outer: string | null };
export type Address = { id: string; label: string; name: string; line1: string; line2: string; city: string; state: string; zip: string; phone: string; isDefault: boolean };
export type SizeProfile = { dress: string; height: string; bust: string; waist: string; hips: string; fit: 'fitted' | 'true' | 'relaxed' | '' };
export type Prefs = { emailNews: boolean; restock: boolean; events: boolean; vibes: string[]; birthday: string };

type Data = { reservations: Reservation[]; wishlist: string[]; looks: SavedLook[]; addresses: Address[]; sizes: SizeProfile; prefs: Prefs };
type Profile = Omit<Data, 'reservations'>;

const EMPTY: Data = {
  reservations: [], wishlist: [], looks: [], addresses: [],
  sizes: { dress: '', height: '', bust: '', waist: '', hips: '', fit: '' },
  prefs: { emailNews: true, restock: true, events: false, vibes: [], birthday: '' },
};
const GUEST_WISH = 'vs-guest-wishlist';
const key = (uid: string) => `vs-acct-${uid}`;
export const newId = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

const local = {
  load(uid: string | null): Data {
    try {
      if (!uid) return { ...EMPTY, wishlist: JSON.parse(localStorage.getItem(GUEST_WISH) || '[]') };
      return { ...EMPTY, ...JSON.parse(localStorage.getItem(key(uid)) || '{}') };
    } catch { return EMPTY; }
  },
  save(uid: string | null, d: Data) {
    try {
      if (!uid) localStorage.setItem(GUEST_WISH, JSON.stringify(d.wishlist));
      else localStorage.setItem(key(uid), JSON.stringify(d));
    } catch { /* storage unavailable */ }
  },
  guestWish(): string[] { try { return JSON.parse(localStorage.getItem(GUEST_WISH) || '[]'); } catch { return []; } },
  clearGuestWish() { try { localStorage.removeItem(GUEST_WISH); } catch { /* ignore */ } },
};

type Row = { id: string; created_at: string; items: ReservationItem[]; total: number | string; name: string; phone: string; status: Reservation['status'] };
const fromRow = (r: Row): Reservation => ({ id: r.id, createdAt: Date.parse(r.created_at), items: r.items, total: Number(r.total), name: r.name, phone: r.phone, status: r.status });

/** Send a pickup reservation. Works for guests too (it reaches the boutique, they just can't track it). */
export async function sendReservation(r: { items: ReservationItem[]; total: number; name: string; phone: string; email?: string | null; userId?: string | null }) {
  const sb = getSupabase();
  if (!sb) return { demo: true };
  const { error } = await (await sb).from('reservations').insert({
    user_id: r.userId ?? null, items: r.items, total: r.total, name: r.name, phone: r.phone, email: r.email ?? null,
  });
  if (error) throw error;
  return { demo: false };
}

function useAccountState() {
  const { user, ready, mode } = useAuth();
  const uid = user?.uid ?? null;
  const remote = mode === 'supabase' && !!uid;
  const [data, setData] = useState<Data>(EMPTY);
  const [loading, setLoading] = useState(true);
  const dataRef = useRef(data);
  dataRef.current = data;

  const reloadRemote = useCallback(async () => {
    const sb = getSupabase();
    if (!sb || !uid) return;
    const c = await sb;
    const [{ data: prof }, { data: rows }] = await Promise.all([
      c.from('customer_data').select('wishlist, looks, addresses, sizes, prefs').eq('user_id', uid).maybeSingle(),
      c.from('reservations').select('id, created_at, items, total, name, phone, status').eq('user_id', uid).order('created_at', { ascending: false }),
    ]);
    let profile: Profile = {
      wishlist: prof?.wishlist ?? [], looks: prof?.looks ?? [], addresses: prof?.addresses ?? [],
      sizes: { ...EMPTY.sizes, ...(prof?.sizes ?? {}) }, prefs: { ...EMPTY.prefs, ...(prof?.prefs ?? {}) },
    };
    // first visit after sign-up: create the row (and merge any guest wishlist / sign-up choices)
    const guest = local.guestWish();
    let news: boolean | null = null;
    try { const n = localStorage.getItem('vs-signup-news'); if (n !== null) news = n === '1'; localStorage.removeItem('vs-signup-news'); } catch { /* ignore */ }
    if (!prof || guest.length || news !== null) {
      profile = { ...profile, wishlist: Array.from(new Set([...profile.wishlist, ...guest])), prefs: news === null ? profile.prefs : { ...profile.prefs, emailNews: news } };
      await c.from('customer_data').upsert({ user_id: uid, ...profile, updated_at: new Date().toISOString() });
      local.clearGuestWish();
    }
    setData({ ...profile, reservations: (rows as Row[] | null ?? []).map(fromRow) });
  }, [uid]);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    setLoading(true);
    if (remote) {
      reloadRemote().catch(() => {}).finally(() => alive && setLoading(false));
    } else {
      if (uid) {
        const guest = local.guestWish();
        if (guest.length) { const d = local.load(uid); d.wishlist = Array.from(new Set([...d.wishlist, ...guest])); local.save(uid, d); local.clearGuestWish(); }
        try {
          const n = localStorage.getItem('vs-signup-news');
          if (n !== null) { const d = local.load(uid); d.prefs = { ...d.prefs, emailNews: n === '1' }; local.save(uid, d); localStorage.removeItem('vs-signup-news'); }
        } catch { /* ignore */ }
      }
      setData(local.load(uid));
      setLoading(false);
    }
    return () => { alive = false; };
  }, [uid, ready, remote, reloadRemote]);

  /** update the profile part (everything except reservations) */
  const update = useCallback((fn: (d: Data) => Data) => {
    const next = fn(remote ? dataRef.current : local.load(uid));
    setData(next);
    if (remote) {
      getSupabase()?.then((c) => c.from('customer_data').upsert({
        user_id: uid, wishlist: next.wishlist, looks: next.looks, addresses: next.addresses, sizes: next.sizes, prefs: next.prefs, updated_at: new Date().toISOString(),
      }));
    } else {
      local.save(uid, next);
    }
  }, [remote, uid]);

  return {
    data,
    loading,
    signedIn: !!uid,
    toggleWish: (slug: string) => update((d) => ({ ...d, wishlist: d.wishlist.includes(slug) ? d.wishlist.filter((s) => s !== slug) : [slug, ...d.wishlist] })),
    addReservation: async (r: { items: ReservationItem[]; total: number; name: string; phone: string }) => {
      if (remote) {
        await sendReservation({ ...r, userId: uid, email: user?.email });
        await reloadRemote();
      } else update((d) => ({ ...d, reservations: [{ ...r, id: newId(), createdAt: Date.now(), status: 'requested' }, ...d.reservations] }));
    },
    cancelReservation: async (id: string) => {
      if (remote) {
        const c = await getSupabase()!;
        await c.from('reservations').update({ status: 'cancelled' }).eq('id', id);
        await reloadRemote();
      } else update((d) => ({ ...d, reservations: d.reservations.map((r) => (r.id === id ? { ...r, status: 'cancelled' } : r)) }));
    },
    saveLook: (dress: string, outer: string | null) => update((d) => (d.looks.some((l) => l.dress === dress && l.outer === outer) ? d : { ...d, looks: [{ id: newId(), createdAt: Date.now(), dress, outer }, ...d.looks] })),
    removeLook: (id: string) => update((d) => ({ ...d, looks: d.looks.filter((l) => l.id !== id) })),
    saveAddress: (a: Address) => update((d) => {
      let list = d.addresses.some((x) => x.id === a.id) ? d.addresses.map((x) => (x.id === a.id ? a : x)) : [...d.addresses, a];
      if (a.isDefault || list.length === 1) list = list.map((x) => ({ ...x, isDefault: x.id === a.id }));
      return { ...d, addresses: list };
    }),
    removeAddress: (id: string) => update((d) => {
      let list = d.addresses.filter((x) => x.id !== id);
      if (list.length && !list.some((x) => x.isDefault)) list = list.map((x, i) => ({ ...x, isDefault: i === 0 }));
      return { ...d, addresses: list };
    }),
    setSizes: (s: SizeProfile) => update((d) => ({ ...d, sizes: s })),
    setPrefs: (p: Prefs) => update((d) => ({ ...d, prefs: p })),
  };
}

type AccountApi = ReturnType<typeof useAccountState>;
const AccountCtx = createContext<AccountApi | null>(null);

/** Loads the signed-in customer's data once and shares it with every component on the page. */
export function AccountProvider({ children }: { children: React.ReactNode }) {
  const value = useAccountState();
  return createElement(AccountCtx.Provider, { value }, children);
}

export function useAccount(): AccountApi {
  const v = useContext(AccountCtx);
  if (!v) throw new Error('useAccount must be used inside AccountProvider');
  return v;
}
