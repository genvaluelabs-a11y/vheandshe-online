'use client';
import { useCallback, useEffect, useState } from 'react';
import { db, downloadCsv, errText, when } from './shared';

type Req = { id: number; created_at: string; name: string; phone: string; design: string; closest: string | null; handled: boolean };
type Sub = { id: number; created_at: string; email: string };

export function Requests({ flash }: { flash: (t: string) => void }) {
  const [rows, setRows] = useState<Req[] | null>(null);
  const [err, setErr] = useState('');
  const [showDone, setShowDone] = useState(false);

  const load = useCallback(async () => {
    try {
      const c = await db();
      const { data, error } = await c.from('look_requests').select('id, created_at, name, phone, design, closest, handled').order('created_at', { ascending: false }).limit(500);
      if (error) throw error;
      setRows(data as Req[]); setErr('');
    } catch (e) { setErr(errText(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const toggle = async (r: Req) => {
    try {
      const c = await db();
      const { error } = await c.from('look_requests').update({ handled: !r.handled }).eq('id', r.id);
      if (error) throw error;
      setRows((p) => p?.map((x) => (x.id === r.id ? { ...x, handled: !r.handled } : x)) ?? null);
      flash(r.handled ? 'Moved back to open' : 'Marked as handled');
    } catch (e) { flash(errText(e)); }
  };
  const remove = async (r: Req) => {
    if (!confirm(`Delete ${r.name}'s request? This cannot be undone.`)) return;
    try {
      const c = await db();
      const { error } = await c.from('look_requests').delete().eq('id', r.id);
      if (error) throw error;
      setRows((p) => p?.filter((x) => x.id !== r.id) ?? null);
      flash('Request deleted');
    } catch (e) { flash(errText(e)); }
  };

  const list = (rows ?? []).filter((r) => showDone || !r.handled);
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-[60ch] text-sm text-mute">People who designed their own version of a dress in the Studio and asked you to find or make it. Call or text them back.</p>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} className="h-4 w-4 accent-ink" /> Show handled</label>
      </div>
      {err && <p className="mt-6 bg-wine/10 p-4 text-sm text-wine" role="alert">{err}</p>}
      {!rows && !err && <p className="mt-10 text-mute">Loading…</p>}
      {rows && list.length === 0 && <div className="mt-6 border border-dashed border-ink/20 bg-white p-10 text-center text-mute">No open design requests.</div>}
      <ul className="mt-6 grid gap-3 md:grid-cols-2">
        {list.map((r) => (
          <li key={r.id} className={`border bg-white p-5 ${r.handled ? 'border-ink/10 opacity-60' : 'border-ink/15'}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-[22px] leading-tight">{r.name}</p>
                <a href={`tel:${r.phone}`} className="text-sm font-semibold text-wine">{r.phone}</a>
              </div>
              <span className="text-[13px] text-mute">{when(r.created_at)}</span>
            </div>
            <p className="mt-3 bg-sand/60 p-3 text-sm">{r.design}</p>
            {r.closest && <p className="mt-2 text-[13px] text-mute">Closest in store: {r.closest}</p>}
            <div className="mt-4 flex gap-2">
              <button onClick={() => toggle(r)} className="h-10 bg-ink px-4 text-sm font-semibold text-white hover:bg-wine">{r.handled ? 'Reopen' : 'Mark handled'}</button>
              <button onClick={() => remove(r)} className="h-10 border border-ink/15 px-4 text-sm font-semibold hover:border-ink">Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Newsletter({ flash }: { flash: (t: string) => void }) {
  const [rows, setRows] = useState<Sub[] | null>(null);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try {
      const c = await db();
      const { data, error } = await c.from('newsletter').select('id, created_at, email').order('created_at', { ascending: false }).limit(5000);
      if (error) throw error;
      setRows(data as Sub[]); setErr('');
    } catch (e) { setErr(errText(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  // the form can be sent twice by the same person; show each address once
  const unique = Array.from(new Map((rows ?? []).map((r) => [r.email.toLowerCase(), r])).values());

  const copy = async () => {
    try { await navigator.clipboard.writeText(unique.map((r) => r.email).join(', ')); flash(`${unique.length} emails copied`); }
    catch { flash('Could not copy. Use Download CSV instead.'); }
  };
  const remove = async (r: Sub) => {
    if (!confirm(`Remove ${r.email} from the list?`)) return;
    try {
      const c = await db();
      const { error } = await c.from('newsletter').delete().ilike('email', r.email);
      if (error) throw error;
      setRows((p) => p?.filter((x) => x.email.toLowerCase() !== r.email.toLowerCase()) ?? null);
      flash('Removed');
    } catch (e) { flash(errText(e)); }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-mute"><strong className="text-ink">{unique.length}</strong> {unique.length === 1 ? 'person has' : 'people have'} joined the list from the website.</p>
        <div className="flex gap-2">
          <button onClick={copy} disabled={!unique.length} className="h-10 bg-ink px-4 text-sm font-semibold text-white hover:bg-wine disabled:opacity-40">Copy all emails</button>
          <button onClick={() => downloadCsv(`newsletter-${new Date().toISOString().slice(0, 10)}.csv`, [['Email', 'Joined'], ...unique.map((r) => [r.email, new Date(r.created_at).toLocaleDateString()])])}
            disabled={!unique.length} className="h-10 border border-ink/15 bg-white px-4 text-sm font-semibold hover:border-ink disabled:opacity-40">Download CSV</button>
        </div>
      </div>
      {err && <p className="mt-6 bg-wine/10 p-4 text-sm text-wine" role="alert">{err}</p>}
      {!rows && !err && <p className="mt-10 text-mute">Loading…</p>}
      {rows && unique.length === 0 && <div className="mt-6 border border-dashed border-ink/20 bg-white p-10 text-center text-mute">No sign-ups yet.</div>}
      {unique.length > 0 && (
        <ul className="mt-6 divide-y divide-ink/10 border border-ink/10 bg-white">
          {unique.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <a href={`mailto:${r.email}`} className="truncate font-medium hover:underline">{r.email}</a>
              <span className="flex shrink-0 items-center gap-4 text-mute">{when(r.created_at)}
                <button onClick={() => remove(r)} className="text-[13px] font-semibold text-ink/60 hover:text-wine" aria-label={`Remove ${r.email}`}>Remove</button></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
