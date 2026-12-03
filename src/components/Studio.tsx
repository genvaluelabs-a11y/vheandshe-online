'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import Img from './Img';
import { findProduct, money, dresses as products, type Model } from '@/data/products';
import { site } from '@/data/site';
import { submitRow } from '@/lib/supabase';
import { useAuth } from '@/lib/auth/AuthProvider';

const Dress3D = dynamic(() => import('./dress/Dress3D'), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-sand" /> });

const COLORS: [string, string][] = [
  ['Bordeaux', '#5a0f1d'], ['Scarlet', '#b3121f'], ['Rust', '#a3341d'], ['Blush', '#e7a9b8'], ['Lilac', '#b7a0d8'], ['Sky', '#9fbbe0'],
  ['Navy', '#121a33'], ['Emerald', '#0f5a43'], ['Sage', '#9cae8f'], ['Butter', '#f1d98a'], ['Ivory', '#f4efe5'], ['Black', '#141214'],
];
const CUTS: [Model['cut'], string][] = [['mini', 'Mini'], ['knee', 'Knee'], ['midi', 'Midi'], ['maxi', 'Maxi'], ['column', 'Column']];
const FABRICS: [Model['fabric'], string][] = [['satin', 'Satin'], ['chiffon', 'Chiffon'], ['crepe', 'Crepe'], ['jersey', 'Jersey'], ['cotton', 'Cotton'], ['sequin', 'Sequin'], ['lace', 'Lace']];
const PRINTS: ['none' | 'dots' | 'floral' | 'check', string][] = [['none', 'Plain'], ['dots', 'Polka dot'], ['floral', 'Florals'], ['check', 'Gingham']];

const colorName = (hex: string) => {
  const c = COLORS.find(([, h]) => h.toLowerCase() === hex.toLowerCase());
  return c ? c[0] : hex.toUpperCase();
};
const hexDist = (a: string, b: string) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-ink/10 py-5">
      <legend className="sr-only">{label}</legend>
      <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.16em] text-mute">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}
const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button onClick={onClick} aria-pressed={on}
    className={`h-11 rounded-full border px-4 text-[13px] font-semibold transition-colors ${on ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white hover:border-ink'}`}>{children}</button>
);

export default function Studio() {
  const [m, setM] = useState<Model>(products[0].model);
  const [printInk, setPrintInk] = useState('#141214');
  const [ask, setAsk] = useState<'idle' | 'form' | 'sent'>('idle');
  const [copied, setCopied] = useState(false);
  const [rq, setRq] = useState({ name: '', phone: '' });
  const [rqErr, setRqErr] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    const from = new URLSearchParams(window.location.search).get('from');
    const p = from && findProduct(from);
    if (p) { setM(p.model); if (p.model.pattern) setPrintInk(p.model.pattern.ink); }
  }, []);

  const print = m.pattern?.type ?? 'none';
  const set = (patch: Partial<Model>) => { setM((prev) => ({ ...prev, ...patch })); setAsk('idle'); setCopied(false); };
  const setPrint = (t: (typeof PRINTS)[number][0], ink = printInk) => {
    if (t === 'none') set({ pattern: undefined });
    else set({ pattern: { type: t, ink, ink2: t === 'floral' ? '#f2c66d' : undefined, leaf: '#6f8a5a' } });
  };

  const summary = [
    CUTS.find(([c]) => c === m.cut)?.[1],
    colorName(m.color),
    FABRICS.find(([f]) => f === m.fabric)?.[1].toLowerCase(),
    print !== 'none' ? `${PRINTS.find(([p]) => p === print)?.[1].toLowerCase()} print` : '',
    m.neck === 'tank' ? 'wide straps' : 'thin straps',
    m.belt ? 'tie belt' : '',
    m.buttons ? 'buttons' : '',
  ].filter(Boolean).join(' · ');

  // closest real dress in the boutique
  const closest = useMemo(() => {
    const s = (p: (typeof products)[number]) =>
      (p.model.cut === m.cut ? 3 : 0) + (p.model.fabric === m.fabric ? 2 : 0) + (p.model.neck === m.neck ? 1 : 0) +
      ((p.model.pattern?.type ?? 'none') === print ? 2 : 0) + Math.max(0, 3 - hexDist(p.model.color, m.color) / 60);
    return [...products].sort((a, b) => s(b) - s(a))[0];
  }, [m, print]);

  const surprise = () => {
    const r = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
    const pt = r(PRINTS)[0];
    const ink = r(COLORS)[1];
    setPrintInk(ink);
    set({
      cut: r(CUTS)[0], fabric: r(FABRICS.filter(([f]) => pt === 'none' || (f !== 'sequin' && f !== 'lace')))[0], color: r(COLORS)[1],
      neck: Math.random() > 0.5 ? 'tank' : 'strap', belt: Math.random() > 0.7, buttons: false,
      pattern: pt === 'none' ? undefined : { type: pt, ink, ink2: pt === 'floral' ? '#f2c66d' : undefined, leaf: '#6f8a5a' },
    });
  };

  const message = `Hi ${site.name}! I designed this in your online studio: ${summary}. Do you have anything like it? The closest I saw was the ${closest.name}.`;
  const copy = async () => { try { await navigator.clipboard.writeText(message); setCopied(true); } catch { setCopied(false); } };

  return (
    <div className="grid min-h-[calc(100svh-110px)] lg:grid-cols-[1.25fr_1fr]">
      <div className="sticky top-[72px] z-10 h-[46svh] bg-gradient-to-b from-[#f7f1ec] via-[#f1e6de] to-[#e9d8cd] shadow-[0_10px_20px_-18px_#0006] lg:h-[calc(100svh-72px)] lg:shadow-none">
        <div className="pointer-events-none absolute left-1/2 top-[8%] h-[70%] w-[70%] -translate-x-1/2 rounded-full bg-white/50 blur-3xl" />
        <Dress3D model={m} className="h-full w-full" />
        <p className="pointer-events-none absolute bottom-16 left-0 right-0 hidden text-center font-display text-[18px] italic text-ink/60 sm:block">{summary}</p>
      </div>

      <div className="px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
        <p className="eyebrow text-wine">Design studio</p>
        <h1 className="h-display mt-3 text-[clamp(44px,5vw,76px)]">Make it <em className="text-wine">yours.</em></h1>
        <p className="mt-4 max-w-[46ch] text-mute">Change the length, fabric, color and print and watch the dress change as you go. Then send it to us and we&apos;ll find you the closest thing on the rack.</p>
        <button onClick={surprise} className="btn-line mt-6">Surprise me</button>

        <div className="mt-6">
          <Group label="Length">{CUTS.map(([c, t]) => <Chip key={c} on={m.cut === c} onClick={() => set({ cut: c })}>{t}</Chip>)}</Group>
          <Group label="Fabric">{FABRICS.map(([f, t]) => <Chip key={f} on={m.fabric === f} onClick={() => set({ fabric: f, ...(f === 'sequin' || f === 'lace' ? { pattern: undefined } : {}) })}>{t}</Chip>)}</Group>
          <Group label={`Color · ${colorName(m.color)}`}>
            {COLORS.map(([n, h]) => (
              <button key={h} onClick={() => set({ color: h })} aria-label={n} aria-pressed={m.color === h} title={n}
                className={`grid h-11 w-11 place-items-center rounded-full border-2 transition-transform ${m.color === h ? 'scale-110 border-ink' : 'border-transparent hover:scale-105'}`}>
                <span className="h-8 w-8 rounded-full ring-1 ring-black/10" style={{ background: h }} />
              </button>
            ))}
            <label className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border-2 border-dashed border-ink/30" title="Any color">
              <span className="sr-only">Pick any color</span>
              <input type="color" value={m.color} onChange={(e) => set({ color: e.target.value })} className="h-7 w-7 cursor-pointer border-0 bg-transparent p-0" />
            </label>
          </Group>
          <Group label="Print">
            {PRINTS.map(([p, t]) => <Chip key={p} on={print === p} onClick={() => setPrint(p)}>{t}</Chip>)}
            {print !== 'none' && (
              <span className="ml-1 flex items-center gap-1.5">
                {['#141214', '#f4efe5', '#b3121f', '#3d63a8', '#e7a9b8', '#0f5a43'].map((h) => (
                  <button key={h} onClick={() => { setPrintInk(h); setPrint(print, h); }} aria-label={`Print color ${colorName(h)}`}
                    className={`h-8 w-8 rounded-full ring-1 ring-black/15 ${printInk === h ? 'outline outline-2 outline-offset-2 outline-ink' : ''}`} style={{ background: h }} />
                ))}
              </span>
            )}
          </Group>
          <Group label="Details">
            <Chip on={m.neck === 'strap'} onClick={() => set({ neck: 'strap' })}>Thin straps</Chip>
            <Chip on={m.neck === 'tank'} onClick={() => set({ neck: 'tank' })}>Wide straps</Chip>
            <Chip on={!!m.belt} onClick={() => set({ belt: !m.belt })}>Tie belt</Chip>
            <Chip on={!!m.buttons} onClick={() => set({ buttons: !m.buttons })}>Buttons</Chip>
          </Group>
        </div>

        <div className="mt-4 bg-sand p-5">
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-mute">Closest on our rack right now</p>
          <Link href={`/product/${closest.slug}/`} className="group mt-3 flex items-center gap-4">
            <Img id={closest.img} alt={closest.alt} w={200} sizes="72px" className="aspect-[3/4] w-[72px] object-cover" />
            <span>
              <span className="block font-display text-[22px] leading-tight group-hover:underline">{closest.name}</span>
              <span className="text-sm text-mute">{money(closest.price)} · {closest.colour}</span>
            </span>
          </Link>
        </div>

        <div className="mt-6">
          {ask === 'sent' ? (
            <div className="border border-ink/15 p-5">
              <p className="font-display text-[26px]">Sent. We&apos;ll be in touch.</p>
              <p className="mt-2 text-sm text-mute">We&apos;ll be in touch with the closest pieces we have, or let you know when something like it comes in.</p>
            </div>
          ) : ask === 'form' ? (
            <form className="grid gap-3" onSubmit={async (e) => {
              e.preventDefault(); setRqErr('');
              try { await submitRow('look_requests', { user_id: user?.uid ?? null, name: rq.name, phone: rq.phone, design: summary, closest: closest.name }); setAsk('sent'); }
              catch { setRqErr('That didn\'t go through. Please try again, or use Copy for Instagram DM.'); }
            }}>
              <input required placeholder="Your name" autoComplete="name" value={rq.name} onChange={(e) => setRq({ ...rq, name: e.target.value })} className="h-12 border border-ink/20 px-4 text-base outline-none focus:border-ink" />
              <input required type="tel" placeholder="Mobile number" autoComplete="tel" value={rq.phone} onChange={(e) => setRq({ ...rq, phone: e.target.value })} className="h-12 border border-ink/20 px-4 text-base outline-none focus:border-ink" />
              <p className="text-sm text-mute">Your design: {summary}</p>
              {rqErr && <p className="text-sm font-medium text-wine" role="alert">{rqErr}</p>}
              <button className="btn-dark" type="submit">Send my design</button>
            </form>
          ) : (
            <div className="flex flex-wrap gap-3">
              <button onClick={() => setAsk('form')} className="btn-dark flex-1">Ask us for this look</button>
              <button onClick={copy} className="btn-line">{copied ? 'Copied for your DM' : 'Copy for Instagram DM'}</button>
            </div>
          )}
          {copied && <a href={site.instagramUrl} target="_blank" rel="noopener" className="mt-3 inline-block text-sm underline underline-offset-4">Open @{site.instagram} and paste it in a message</a>}
        </div>
      </div>
    </div>
  );
}
