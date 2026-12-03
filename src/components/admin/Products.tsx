'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Img from '../Img';
import { builtIn, categories, money, products as starter, productHref, SIZES, type Model, type OuterModel, type Product } from '@/data/products';
import { PRODUCT_COLUMNS, fromRow, toRow, useCatalog, type ProductRow } from '@/lib/catalog';
import { db, errText, field, label, slugify, uploadPhoto } from './shared';

const Dress3D = dynamic(() => import('../dress/Dress3D'), { ssr: false, loading: () => <div className="h-full w-full bg-sand" /> });

type Draft = Product & { hidden: boolean; sort: number };

const SWATCHES = ['#141214', '#f4efe6', '#6b1830', '#7a1530', '#b3122e', '#e05a6d', '#f2b8c6', '#d9a07a', '#c8a24a', '#1f6b4a', '#8aa58f', '#1d3f8c', '#9fc4e8', '#4b2b5e', '#7d7f86'];
const CUTS: [Model['cut'], string][] = [['mini', 'Mini'], ['knee', 'Knee'], ['midi', 'Midi'], ['maxi', 'Maxi (A-line)'], ['column', 'Column (fitted, long)'], ['ball', 'Ball gown'], ['mermaid', 'Mermaid']];
const NECKS: [Model['neck'], string][] = [['strap', 'Thin straps'], ['tank', 'Wide straps'], ['strapless', 'Strapless']];
const FABRICS: Model['fabric'][] = ['satin', 'crepe', 'cotton', 'chiffon', 'sequin', 'lace', 'jersey'];
const VIBES: Product['vibe'] = ['romantic', 'bold', 'easy', 'classic'];
const TONES: Product['tone'] = ['light', 'dark', 'red', 'print', 'white'];
const LENGTHS: [number, string][] = [[0.95, 'Hip'], [0.6, 'Knee'], [0.4, 'Midi'], [0.25, 'Long']];

const blank = (sort: number): Draft => ({
  slug: '', name: '', price: 0, category: 'Midi', occasion: 'everyday', colour: '', img: '', gallery: [], alt: '', isNew: true,
  desc: '', details: [], model: { cut: 'midi', neck: 'strap', fabric: 'crepe', color: '#7a1530' }, vibe: ['romantic'], tone: ['red'],
  soldOut: [], hidden: false, sort,
});
const outerFor = (color = '#c8a27a'): OuterModel => ({ style: 'coat', color, lining: '#e9e2d8', buttonColor: '#2a2224', length: 0.6, fabric: 'wool', breasted: 'single', belt: false });

export default function Products({ flash }: { flash: (t: string) => void }) {
  const catalog = useCatalog();
  const [rows, setRows] = useState<ProductRow[] | null>(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'live' | 'sold' | 'hidden'>('all');
  const [edit, setEdit] = useState<{ d: Draft; isNew: boolean } | null>(null);

  const load = useCallback(async () => {
    try {
      const c = await db();
      const { data, error } = await c.from('products').select(PRODUCT_COLUMNS);
      if (error) throw error;
      setRows(data as ProductRow[]); setErr('');
    } catch (e) { setErr(errText(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  /** every product the store has, including hidden ones */
  const all: Draft[] = useMemo(() => {
    const by = new Map((rows ?? []).map((r) => [r.slug, fromRow(r)]));
    const list: Draft[] = starter.map((p, i) => by.get(p.slug) ?? { ...p, soldOut: [], gallery: [], hidden: false, sort: (i + 1) * 10 });
    for (const r of by.values()) if (!builtIn.has(r.slug)) list.push(r);
    return list.sort((a, b) => a.sort - b.sort);
  }, [rows]);

  const shown = all.filter((p) => {
    const sold = SIZES.every((s) => p.soldOut?.includes(s));
    if (filter === 'live' && (p.hidden || sold)) return false;
    if (filter === 'sold' && !(p.soldOut?.length)) return false;
    if (filter === 'hidden' && !p.hidden) return false;
    const s = q.trim().toLowerCase();
    return !s || [p.name, p.colour, p.category, p.slug].some((x) => x.toLowerCase().includes(s));
  });

  const save = async (d: Draft) => {
    const c = await db();
    const { error } = await c.from('products').upsert({ ...toRow(d, { hidden: d.hidden, sort: d.sort }), updated_at: new Date().toISOString() });
    if (error) throw error;
    await Promise.all([load(), catalog.reload()]);
  };

  const quick = async (p: Draft, patch: Partial<Draft>, msg: string) => {
    try { await save({ ...p, ...patch }); flash(msg); } catch (e) { flash(errText(e)); }
  };

  const move = async (p: Draft, dir: -1 | 1) => {
    const i = all.findIndex((x) => x.slug === p.slug);
    const other = all[i + dir];
    if (!other) return;
    try {
      const c = await db();
      const a = { ...p, sort: other.sort }, b = { ...other, sort: p.sort === other.sort ? p.sort + dir : p.sort };
      const { error } = await c.from('products').upsert([a, b].map((x) => ({ ...toRow(x, { hidden: x.hidden, sort: x.sort }), updated_at: new Date().toISOString() })));
      if (error) throw error;
      await Promise.all([load(), catalog.reload()]);
    } catch (e) { flash(errText(e)); }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="no-bar -mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Filter products">
          {([['all', 'All'], ['live', 'In the shop'], ['sold', 'Sold out sizes'], ['hidden', 'Hidden']] as const).map(([k, t]) => (
            <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}
              className={`h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${filter === k ? 'bg-ink text-white' : 'bg-white hover:bg-ink/5'}`}>{t}</button>
          ))}
        </div>
        <div className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" aria-label="Search products" className="h-10 w-52 border border-ink/15 bg-white px-3 text-sm outline-none focus:border-ink" />
          <button onClick={() => setEdit({ d: blank((all.at(-1)?.sort ?? 0) + 10), isNew: true })} className="h-10 bg-ink px-4 text-sm font-semibold text-white hover:bg-wine">+ Add a piece</button>
        </div>
      </div>
      {err && <p className="mt-6 bg-wine/10 p-4 text-sm text-wine" role="alert">{err}</p>}
      {rows && rows.length === 0 && (
        <p className="mt-6 bg-sand p-4 text-sm">These are the example pieces the website started with. Edit them, hide them, or add the boutique&apos;s real stock. Every change goes live on the website straight away.</p>
      )}

      <ul className="mt-6 divide-y divide-ink/10 border border-ink/10 bg-white">
        {shown.map((p) => {
          const sold = p.soldOut ?? [];
          const allSold = SIZES.every((s) => sold.includes(s));
          return (
            <li key={p.slug} className={`grid grid-cols-[56px_1fr] items-center gap-4 p-3 sm:grid-cols-[56px_1fr_auto] ${p.hidden ? 'opacity-55' : ''}`}>
              <Img id={p.img} alt="" w={160} sizes="56px" className="aspect-[3/4] w-14 object-cover" />
              <div className="min-w-0">
                <button onClick={() => setEdit({ d: { ...p }, isNew: false })} className="text-left font-display text-[21px] leading-tight hover:underline">{p.name}</button>
                <p className="mt-0.5 text-[13px] text-mute">
                  {money(p.price)} · {p.category} · {p.colour}
                  {p.isNew && <span className="ml-2 bg-ink px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">New</span>}
                  {p.hidden && <span className="ml-2 bg-ink/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">Hidden</span>}
                  {allSold ? <span className="ml-2 bg-wine px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">Sold out</span>
                    : sold.length > 0 && <span className="ml-2 text-wine">Sold out in {sold.join(', ')}</span>}
                </p>
              </div>
              <div className="col-span-2 flex flex-wrap gap-1.5 sm:col-span-1">
                <div className="mr-2 flex" role="group" aria-label={`Sizes in stock for ${p.name}`}>
                  {SIZES.map((s) => {
                    const out = sold.includes(s);
                    return (
                      <button key={s} title={out ? `${s} sold out. Click to put back in stock.` : `${s} in stock. Click to mark sold out.`} aria-pressed={!out}
                        onClick={() => quick(p, { soldOut: out ? sold.filter((x) => x !== s) : [...sold, s] }, `${p.name}: ${s} ${out ? 'back in stock' : 'sold out'}`)}
                        className={`-ml-px h-9 w-9 border text-[12px] font-semibold transition-colors ${out ? 'border-ink/15 bg-ink/5 text-ink/35 line-through' : 'border-ink/25 bg-white hover:bg-ink hover:text-white'}`}>{s}</button>
                    );
                  })}
                </div>
                <button onClick={() => move(p, -1)} className="h-9 w-9 border border-ink/15 text-sm hover:border-ink" aria-label={`Move ${p.name} earlier in the shop`}>&uarr;</button>
                <button onClick={() => move(p, 1)} className="h-9 w-9 border border-ink/15 text-sm hover:border-ink" aria-label={`Move ${p.name} later in the shop`}>&darr;</button>
                <button onClick={() => quick(p, { hidden: !p.hidden }, p.hidden ? `${p.name} is back in the shop` : `${p.name} hidden from the shop`)}
                  className="h-9 border border-ink/15 px-3 text-[13px] font-semibold hover:border-ink">{p.hidden ? 'Show' : 'Hide'}</button>
                <button onClick={() => setEdit({ d: { ...p }, isNew: false })} className="h-9 bg-ink px-3 text-[13px] font-semibold text-white hover:bg-wine">Edit</button>
              </div>
            </li>
          );
        })}
      </ul>

      {edit && (
        <Editor
          key={edit.d.slug || 'new'}
          initial={edit.d}
          isNew={edit.isNew}
          taken={new Set(all.map((p) => p.slug))}
          hasRow={!!rows?.some((r) => r.slug === edit.d.slug)}
          onClose={() => setEdit(null)}
          onSave={async (d) => { await save(d); setEdit(null); flash(`${d.name} saved · live on the website`); }}
          onDelete={async (d) => {
            const c = await db();
            const { error } = await c.from('products').delete().eq('slug', d.slug);
            if (error) throw error;
            await Promise.all([load(), catalog.reload()]);
            setEdit(null);
            flash(builtIn.has(d.slug) ? `${d.name} reset to the original example` : `${d.name} deleted`);
          }}
        />
      )}
    </div>
  );
}

function Editor({ initial, isNew, taken, hasRow, onClose, onSave, onDelete }: {
  initial: Draft; isNew: boolean; taken: Set<string>; hasRow: boolean;
  onClose: () => void; onSave: (d: Draft) => Promise<void>; onDelete: (d: Draft) => Promise<void>;
}) {
  const [d, setD] = useState<Draft>(initial);
  const [details, setDetails] = useState(initial.details.join('\n'));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const setModel = (patch: Partial<Model>) => setD((x) => ({ ...x, model: { ...x.model, ...patch } }));
  const setOuter = (patch: Partial<OuterModel>) => setD((x) => ({ ...x, outer: { ...(x.outer ?? outerFor()), ...patch } }));
  const slug = isNew ? slugify(d.name) : d.slug;
  const isOuter = d.category === 'Outerwear';

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>('input')?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; prev?.focus(); };
  }, [onClose]);

  const upload = async (files: FileList | null, main: boolean) => {
    if (!files?.length) return;
    const s = slug || 'new-piece';
    setUploading(true); setMsg('');
    try {
      const urls: string[] = [];
      for (const f of Array.from(files).slice(0, 6)) urls.push(await uploadPhoto(s, f));
      if (main) setD((x) => ({ ...x, img: urls[0], gallery: [...(x.gallery ?? []), ...urls.slice(1)] }));
      else setD((x) => ({ ...x, gallery: [...(x.gallery ?? []), ...urls].slice(0, 6) }));
    } catch (e) { setMsg(errText(e)); }
    setUploading(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!d.name.trim()) { setMsg('Give it a name.'); return; }
    if (!slug) { setMsg('The name needs at least one letter or number.'); return; }
    if (isNew && taken.has(slug)) { setMsg('There is already a piece with that name. Add the colour to make it different.'); return; }
    if (!d.img) { setMsg('Add a main photo.'); return; }
    if (!(d.price > 0)) { setMsg('Add a price.'); return; }
    const final: Draft = {
      ...d, slug, name: d.name.trim(), colour: d.colour.trim(), desc: d.desc.trim(),
      alt: d.alt.trim() || `${d.name.trim()}${d.colour ? ` in ${d.colour.trim().toLowerCase()}` : ''}`,
      details: details.split('\n').map((x) => x.trim()).filter(Boolean),
      outer: isOuter ? (d.outer ?? outerFor()) : undefined,
      model: isOuter && isNew ? { cut: 'column', neck: 'strap', fabric: 'crepe', color: '#141214' } : d.model,
      occasion: d.occasion,
    };
    setBusy(true); setMsg('');
    try { await onSave(final); } catch (er) { setMsg(errText(er)); setBusy(false); }
  };

  const remove = async () => {
    const custom = !builtIn.has(d.slug);
    if (!confirm(custom ? `Delete ${d.name} from the website? This cannot be undone.` : `Undo all your changes to ${d.name} and go back to the original example?`)) return;
    setBusy(true);
    try { await onDelete(d); } catch (er) { setMsg(errText(er)); setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-ink/50" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="ed-title" className="flex h-full w-full max-w-[980px] flex-col bg-[#f6f2ee] shadow-2xl">
        <div className="flex items-center justify-between border-b border-ink/10 bg-white px-5 py-4 md:px-8">
          <h2 id="ed-title" className="font-display text-[28px]">{isNew ? 'Add a piece' : `Edit ${initial.name}`}</h2>
          <button onClick={onClose} className="h-10 w-10 text-3xl leading-none" aria-label="Close without saving">&times;</button>
        </div>
        <form onSubmit={submit} className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[1fr_320px]">
          <div className="space-y-6 p-5 md:p-8">
            <section className="grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2"><span className={label}>Name</span>
                <input value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Emerald Satin Slip" className={field} maxLength={80} required /></label>
              <label><span className={label}>Price (USD)</span>
                <input type="number" min={0} step="0.01" value={d.price || ''} onChange={(e) => set({ price: Number(e.target.value) })} className={field} required /></label>
              <label><span className={label}>Colour name</span>
                <input value={d.colour} onChange={(e) => set({ colour: e.target.value })} placeholder="e.g. Emerald" className={field} maxLength={40} /></label>
              <label><span className={label}>Category</span>
                <select value={d.category} onChange={(e) => { const c = e.target.value as Draft['category']; set({ category: c, ...(c === 'Outerwear' && !d.outer ? { outer: outerFor(d.model.color) } : {}) }); }} className={field}>
                  {categories.map((c) => <option key={c}>{c}</option>)}
                </select></label>
              <label><span className={label}>Occasion</span>
                <select value={d.occasion} onChange={(e) => set({ occasion: e.target.value as Draft['occasion'] })} className={field}>
                  <option value="everyday">Everyday</option><option value="date-night">Date night</option><option value="evening">Evening</option>
                </select></label>
              <label className="sm:col-span-2"><span className={label}>Description</span>
                <textarea value={d.desc} onChange={(e) => set({ desc: e.target.value })} rows={3} maxLength={600} placeholder="Two or three sentences about the fabric, fit and feel." className={`${field} h-auto py-2`} /></label>
              <label className="sm:col-span-2"><span className={label}>Details (one per line)</span>
                <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={4} placeholder={'100% silk\nAdjustable straps\nDry clean'} className={`${field} h-auto py-2`} /></label>
            </section>

            <section>
              <p className={label}>Photos</p>
              <div className="flex flex-wrap gap-3">
                {[d.img, ...(d.gallery ?? [])].filter(Boolean).map((src, i) => (
                  <div key={src + i} className="relative w-24">
                    <Img id={src} alt="" w={240} sizes="96px" className="aspect-[3/4] w-24 object-cover" />
                    <span className="absolute left-1 top-1 bg-white px-1.5 text-[10px] font-bold uppercase">{i === 0 ? 'Main' : i + 1}</span>
                    <div className="mt-1 flex gap-1">
                      {i > 0 && <button type="button" onClick={() => set({ img: src, gallery: [d.img, ...(d.gallery ?? []).filter((g) => g !== src)].filter(Boolean) })} className="flex-1 border border-ink/15 bg-white text-[11px] font-semibold hover:border-ink">Make main</button>}
                      {i > 0 && <button type="button" onClick={() => set({ gallery: (d.gallery ?? []).filter((g) => g !== src) })} className="w-7 border border-ink/15 bg-white text-[13px] hover:border-ink" aria-label="Remove photo">&times;</button>}
                    </div>
                  </div>
                ))}
                <label className={`grid aspect-[3/4] w-24 cursor-pointer place-items-center border border-dashed border-ink/30 bg-white text-center text-[12px] font-semibold hover:border-ink ${uploading ? 'pointer-events-none opacity-50' : ''}`}>
                  {uploading ? 'Uploading…' : d.img ? '+ Add photos' : '+ Main photo'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { upload(e.target.files, !d.img); e.target.value = ''; }} />
                </label>
              </div>
              <p className="mt-2 text-[13px] text-mute">Portrait photos (3:4) look best. Up to 6. They&apos;re resized automatically.</p>
              <label className="mt-3 block"><span className={label}>Photo description (for screen readers and Google)</span>
                <input value={d.alt} onChange={(e) => set({ alt: e.target.value })} placeholder="e.g. Model in a long emerald satin slip dress" className={field} maxLength={160} /></label>
            </section>

            <section>
              <p className={label}>Sizes in stock</p>
              <div className="flex">
                {SIZES.map((s) => {
                  const out = d.soldOut?.includes(s);
                  return <button type="button" key={s} aria-pressed={!out} onClick={() => set({ soldOut: out ? d.soldOut!.filter((x) => x !== s) : [...(d.soldOut ?? []), s] })}
                    className={`-ml-px h-11 w-14 border text-sm font-semibold ${out ? 'border-ink/15 bg-ink/5 text-ink/35 line-through' : 'border-ink bg-ink text-white'}`}>{s}</button>;
                })}
              </div>
              <div className="mt-4 flex flex-wrap gap-6 text-sm">
                <label className="flex items-center gap-2"><input type="checkbox" checked={!!d.isNew} onChange={(e) => set({ isNew: e.target.checked })} className="h-4 w-4 accent-ink" /> Show in &ldquo;New in&rdquo;</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={d.hidden} onChange={(e) => set({ hidden: e.target.checked })} className="h-4 w-4 accent-ink" /> Hide from the website</label>
              </div>
            </section>

            <section>
              <p className={label}>Style me quiz</p>
              <div className="flex flex-wrap gap-2">
                {VIBES.map((v) => <Chip key={v} on={d.vibe.includes(v)} onClick={() => set({ vibe: d.vibe.includes(v) ? d.vibe.filter((x) => x !== v) : [...d.vibe, v] })}>{v}</Chip>)}
                <span className="mx-1 w-px bg-ink/15" />
                {TONES.map((t) => <Chip key={t} on={d.tone.includes(t)} onClick={() => set({ tone: d.tone.includes(t) ? d.tone.filter((x) => x !== t) : [...d.tone, t] })}>{t}</Chip>)}
              </div>
              <p className="mt-2 text-[13px] text-mute">Mood and colour family, so the quiz can recommend it.</p>
            </section>
          </div>

          <aside className="border-t border-ink/10 bg-white p-5 md:sticky md:top-0 md:self-start md:border-l md:border-t-0 md:p-6">
            <p className={label}>3D model on the website</p>
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-gradient-to-b from-[#f6f1ec] to-sand">
              <Dress3D model={d.model} outer={isOuter ? (d.outer ?? outerFor()) : null} showUi={false} wheel={false} autoRotate className="h-full w-full" />
            </div>
            <p className="mt-2 text-[12px] text-mute">Match the shape and colour to the photo. It appears in the 360° view, Try on and Style me.</p>
            {isOuter ? (
              <div className="mt-4 space-y-3">
                <Pick label="Style" value={(d.outer ?? outerFor()).style} options={[['coat', 'Coat'], ['trench', 'Trench'], ['blazer', 'Blazer']]} onChange={(v) => setOuter({ style: v as OuterModel['style'], fabric: v === 'trench' ? 'gabardine' : v === 'blazer' ? 'crepe' : 'wool' })} />
                <Pick label="Length" value={String((d.outer ?? outerFor()).length)} options={LENGTHS.map(([n, t]) => [String(n), t])} onChange={(v) => setOuter({ length: Number(v) })} />
                <Pick label="Buttons" value={(d.outer ?? outerFor()).breasted} options={[['single', 'Single'], ['double', 'Double']]} onChange={(v) => setOuter({ breasted: v as OuterModel['breasted'] })} />
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!d.outer?.belt} onChange={(e) => setOuter({ belt: e.target.checked })} className="h-4 w-4 accent-ink" /> Belt</label>
                <Colour value={(d.outer ?? outerFor()).color} onChange={(c) => setOuter({ color: c })} />
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <Pick label="Shape" value={d.model.cut} options={CUTS} onChange={(v) => setModel({ cut: v as Model['cut'] })} />
                <Pick label="Neckline" value={d.model.neck} options={NECKS} onChange={(v) => setModel({ neck: v as Model['neck'] })} />
                <Pick label="Fabric" value={d.model.fabric} options={FABRICS.map((f) => [f, f[0].toUpperCase() + f.slice(1)])} onChange={(v) => setModel({ fabric: v as Model['fabric'] })} />
                <Pick label="Print" value={d.model.pattern?.type ?? 'none'} options={[['none', 'Plain'], ['dots', 'Dots'], ['floral', 'Floral'], ['check', 'Check']]}
                  onChange={(v) => setModel({ pattern: v === 'none' ? undefined : { type: v as 'dots', ink: d.model.pattern?.ink ?? '#f4efe6' } })} />
                <Colour value={d.model.color} onChange={(c) => setModel({ color: c })} />
                {d.model.pattern && <Colour label="Print colour" value={d.model.pattern.ink} onChange={(c) => setModel({ pattern: { ...d.model.pattern!, ink: c } })} />}
                <div className="flex gap-5 text-sm">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={!!d.model.belt} onChange={(e) => setModel({ belt: e.target.checked })} className="h-4 w-4 accent-ink" /> Belt</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={!!d.model.buttons} onChange={(e) => setModel({ buttons: e.target.checked })} className="h-4 w-4 accent-ink" /> Buttons</label>
                </div>
              </div>
            )}
          </aside>

          <div className="sticky bottom-0 col-span-full flex flex-wrap items-center gap-3 border-t border-ink/10 bg-white px-5 py-4 md:px-8">
            <button type="submit" disabled={busy || uploading} className="btn-dark disabled:opacity-50">{busy ? 'Saving…' : isNew ? 'Add to the website' : 'Save changes'}</button>
            <button type="button" onClick={onClose} className="btn-line">Cancel</button>
            {!isNew && !builtIn.has(d.slug) && <button type="button" onClick={remove} disabled={busy} className="ml-auto text-sm font-semibold text-wine hover:underline">Delete this piece</button>}
            {!isNew && builtIn.has(d.slug) && hasRow && <button type="button" onClick={remove} disabled={busy} className="ml-auto text-sm font-semibold text-mute hover:underline">Reset to original</button>}
            {!isNew && <a href={productHref(d.slug)} target="_blank" rel="noreferrer" className={`text-sm font-semibold underline-offset-4 hover:underline ${!builtIn.has(d.slug) || !hasRow ? 'ml-auto' : ''}`}>View on website ↗</a>}
            {msg && <p className="w-full text-sm font-medium text-wine" role="alert">{msg}</p>}
          </div>
        </form>
      </div>
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={`h-9 rounded-full border px-3 text-[13px] font-semibold capitalize ${on ? 'border-ink bg-ink text-white' : 'border-ink/20 bg-white hover:border-ink'}`}>{children}</button>;
}

function Pick({ label: l, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <label className="grid grid-cols-[88px_1fr] items-center gap-2 text-sm">
      <span className="font-semibold">{l}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-10 border border-ink/20 bg-white px-2 outline-none focus:border-ink">
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
}

function Colour({ value, onChange, label: l = 'Colour' }: { value: string; onChange: (c: string) => void; label?: string }) {
  return (
    <div className="text-sm">
      <span className="font-semibold">{l}</span>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {SWATCHES.map((c) => (
          <button type="button" key={c} onClick={() => onChange(c)} aria-label={`Colour ${c}`} aria-pressed={value.toLowerCase() === c}
            className={`h-7 w-7 rounded-full ring-1 ring-black/10 ${value.toLowerCase() === c ? 'outline outline-2 outline-offset-2 outline-ink' : ''}`} style={{ background: c }} />
        ))}
        <label className="relative h-7 w-7 cursor-pointer overflow-hidden rounded-full ring-1 ring-black/10" title="Any colour" style={{ background: 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)' }}>
          <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Pick any colour" />
        </label>
      </div>
    </div>
  );
}
