'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Img from '../Img';
import { money } from '@/data/products';
import { db, downloadCsv, errText, refOf, when } from './shared';

type Status = 'requested' | 'ready' | 'picked-up' | 'cancelled';
type Item = { slug: string; name: string; size: string; qty: number; price: number; img?: string };
export type Res = {
  id: string; created_at: string; updated_at?: string; user_id: string | null; name: string; phone: string; email: string | null;
  items: Item[]; total: number | string; status: Status; store_note: string | null;
};

const TABS: { key: Status | 'all'; label: string }[] = [
  { key: 'requested', label: 'New' },
  { key: 'ready', label: 'Ready for pickup' },
  { key: 'picked-up', label: 'Picked up' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'all', label: 'All' },
];
const BADGE: Record<Status, string> = {
  requested: 'bg-wine text-white',
  ready: 'bg-[#1f6b4a] text-white',
  'picked-up': 'bg-ink/10 text-ink',
  cancelled: 'bg-ink/5 text-mute line-through',
};
const STATUS_LABEL: Record<Status, string> = { requested: 'New', ready: 'Ready', 'picked-up': 'Picked up', cancelled: 'Cancelled' };

export default function Reservations({ flash, onNewCount }: { flash: (t: string) => void; onNewCount: (n: number) => void }) {
  const [rows, setRows] = useState<Res[] | null>(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState<Status | 'all'>('requested');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (quiet = false) => {
    try {
      const c = await db();
      const { data, error } = await c.from('reservations')
        .select('id, created_at, updated_at, user_id, name, phone, email, items, total, status, store_note')
        .order('created_at', { ascending: false }).limit(1000);
      if (error) throw error;
      setRows(data as Res[]);
      setErr('');
    } catch (e) { if (!quiet) setErr(errText(e)); }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(true); }, 30000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => { onNewCount(rows?.filter((r) => r.status === 'requested').length ?? 0); }, [rows, onNewCount]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rows?.length ?? 0 };
    rows?.forEach((r) => { c[r.status] = (c[r.status] ?? 0) + 1; });
    return c;
  }, [rows]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (rows ?? []).filter((r) => (tab === 'all' || r.status === tab) && (!s ||
      [r.name, r.phone, r.email, refOf(r.id), ...r.items.map((i) => i.name)].some((x) => String(x ?? '').toLowerCase().includes(s))));
  }, [rows, tab, q]);

  const stats = useMemo(() => {
    const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
    const live = (rows ?? []).filter((r) => r.status === 'requested' || r.status === 'ready');
    const done = (rows ?? []).filter((r) => r.status === 'picked-up' && Date.parse(r.updated_at || r.created_at) >= month.getTime());
    return {
      waiting: live.reduce((a, r) => a + Number(r.total), 0),
      monthDone: done.reduce((a, r) => a + Number(r.total), 0),
      monthCount: done.length,
    };
  }, [rows]);

  const setStatus = async (r: Res, status: Status, note?: string) => {
    setBusy(r.id);
    try {
      const c = await db();
      const patch: Partial<Res> & { updated_at: string } = { status, updated_at: new Date().toISOString() };
      if (note !== undefined) patch.store_note = note || null;
      const { error } = await c.from('reservations').update(patch).eq('id', r.id);
      if (error) throw error;
      setRows((prev) => prev?.map((x) => (x.id === r.id ? { ...x, ...patch } : x)) ?? null);
      flash(status === 'ready' ? (r.email ? `Marked ready · ${r.name.split(' ')[0]} gets an email` : `Marked ready · call ${r.phone}`)
        : status === 'picked-up' ? 'Marked as picked up' : status === 'cancelled' ? 'Reservation cancelled' : 'Moved back to New');
    } catch (e) { flash(errText(e)); }
    setBusy(null);
  };

  const saveNote = async (r: Res, note: string) => {
    if ((r.store_note ?? '') === note) return;
    try {
      const c = await db();
      const { error } = await c.from('reservations').update({ store_note: note || null, updated_at: new Date().toISOString() }).eq('id', r.id);
      if (error) throw error;
      setRows((prev) => prev?.map((x) => (x.id === r.id ? { ...x, store_note: note || null } : x)) ?? null);
      flash('Note saved');
    } catch (e) { flash(errText(e)); }
  };

  const exportCsv = () => downloadCsv(`reservations-${new Date().toISOString().slice(0, 10)}.csv`, [
    ['Reference', 'Date', 'Status', 'Name', 'Phone', 'Email', 'Items', 'Total', 'Note'],
    ...list.map((r) => [refOf(r.id), new Date(r.created_at).toLocaleString(), STATUS_LABEL[r.status], r.name, r.phone, r.email,
      r.items.map((i) => `${i.name} (${i.size}) x${i.qty}`).join('; '), Number(r.total), r.store_note]),
  ]);

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        {([
          ['New, waiting for you', String(counts.requested ?? 0), 'requested'],
          ['On hold in store', money(stats.waiting), 'ready'],
          [`Picked up this month (${stats.monthCount})`, money(stats.monthDone), 'picked-up'],
        ] as [string, string, Status][]).map(([t, v, k]) => (
          <button key={t} onClick={() => setTab(k)} className="border border-ink/10 bg-white p-5 text-left transition-colors hover:border-ink">
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-mute">{t}</p>
            <p className="mt-2 font-display text-[40px] leading-none">{v}</p>
          </button>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div className="no-bar -mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Reservation status">
          {TABS.map((t) => (
            <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
              className={`h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${tab === t.key ? 'bg-ink text-white' : 'bg-white hover:bg-ink/5'}`}>
              {t.label} <span className="ml-1 opacity-60">{counts[t.key] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, dress…" aria-label="Search reservations"
            className="h-10 w-56 border border-ink/15 bg-white px-3 text-sm outline-none focus:border-ink" />
          <button onClick={() => load()} className="h-10 border border-ink/15 bg-white px-3 text-sm font-semibold hover:border-ink" aria-label="Refresh">Refresh</button>
          <button onClick={exportCsv} className="hidden h-10 border border-ink/15 bg-white px-3 text-sm font-semibold hover:border-ink sm:block">Export CSV</button>
        </div>
      </div>

      {err && <p className="mt-6 bg-wine/10 p-4 text-sm text-wine" role="alert">{err}</p>}
      {!rows && !err && <p className="mt-10 text-mute">Loading reservations…</p>}
      {rows && list.length === 0 && (
        <div className="mt-6 border border-dashed border-ink/20 bg-white p-10 text-center">
          <p className="font-display text-[26px]">{tab === 'requested' ? 'All caught up.' : 'Nothing here.'}</p>
          <p className="mt-2 text-sm text-mute">{tab === 'requested' ? 'New reservations from the website appear here (this page refreshes every 30 seconds).' : 'Try another tab or clear the search.'}</p>
        </div>
      )}

      <ul className="mt-6 grid gap-4">
        {list.map((r) => (
          <li key={r.id} className={`border bg-white p-5 md:p-6 ${r.status === 'requested' ? 'border-wine/40' : 'border-ink/10'}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em] ${BADGE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                  <span className="text-[13px] text-mute">#{refOf(r.id)} · {when(r.created_at)}{r.user_id ? ' · member' : ' · guest'}</span>
                </div>
                <p className="mt-2 font-display text-[26px] leading-tight">{r.name}</p>
                <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <a href={`tel:${r.phone}`} className="font-semibold text-wine underline-offset-4 hover:underline">{r.phone}</a>
                  {r.email && <a href={`mailto:${r.email}`} className="text-mute underline-offset-4 hover:underline">{r.email}</a>}
                </p>
              </div>
              <p className="font-display text-[28px]">{money(Number(r.total))}</p>
            </div>

            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {r.items.map((i, k) => (
                <li key={k} className="flex items-center gap-3 bg-sand/60 p-2">
                  {i.img ? <Img id={i.img} alt="" w={160} sizes="48px" className="aspect-[3/4] w-12 shrink-0 object-cover" /> : <span className="aspect-[3/4] w-12 bg-sand" />}
                  <div className="min-w-0 text-sm">
                    <p className="truncate font-semibold">{i.name}</p>
                    <p className="text-mute">Size <strong className="text-ink">{i.size}</strong> · Qty {i.qty} · {money(i.price * i.qty)}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
              <label className="block">
                <span className="mb-1 block text-[12px] font-semibold uppercase tracking-[0.12em] text-mute">Note {r.email ? '(included in the ready email)' : '(staff only)'}</span>
                <input defaultValue={r.store_note ?? ''} onBlur={(e) => saveNote(r, e.target.value.trim())} placeholder="e.g. Held in fitting room 2 until Saturday"
                  className="h-11 w-full border border-ink/15 px-3 text-sm outline-none focus:border-ink" />
              </label>
              <div className="flex flex-wrap gap-2">
                {r.status === 'requested' && <>
                  <button disabled={busy === r.id} onClick={() => setStatus(r, 'ready')} className="h-11 bg-[#1f6b4a] px-5 text-sm font-semibold text-white hover:bg-[#17583c] disabled:opacity-50">Mark ready for pickup</button>
                  <button disabled={busy === r.id} onClick={() => confirm(`Cancel ${r.name}'s reservation?`) && setStatus(r, 'cancelled')} className="h-11 border border-ink/15 px-4 text-sm font-semibold hover:border-ink disabled:opacity-50">Cancel</button>
                </>}
                {r.status === 'ready' && <>
                  <button disabled={busy === r.id} onClick={() => setStatus(r, 'picked-up')} className="h-11 bg-ink px-5 text-sm font-semibold text-white hover:bg-wine disabled:opacity-50">Picked up &amp; paid</button>
                  <button disabled={busy === r.id} onClick={() => setStatus(r, 'requested')} className="h-11 border border-ink/15 px-4 text-sm font-semibold hover:border-ink disabled:opacity-50">Back to new</button>
                  <button disabled={busy === r.id} onClick={() => confirm(`Cancel ${r.name}'s reservation?`) && setStatus(r, 'cancelled')} className="h-11 border border-ink/15 px-4 text-sm font-semibold hover:border-ink disabled:opacity-50">Cancel</button>
                </>}
                {(r.status === 'picked-up' || r.status === 'cancelled') && (
                  <button disabled={busy === r.id} onClick={() => setStatus(r, 'requested')} className="h-11 border border-ink/15 px-4 text-sm font-semibold hover:border-ink disabled:opacity-50">Reopen</button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
