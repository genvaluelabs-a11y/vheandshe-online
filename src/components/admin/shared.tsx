'use client';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';

export async function db(): Promise<SupabaseClient> {
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase is not connected');
  return sb;
}

export const refOf = (id: string) => id.slice(0, 8).toUpperCase();

export function when(iso: string) {
  const d = new Date(iso);
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function downloadCsv(name: string, rows: (string | number | null | undefined)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Shrink a photo to at most 1800px on the long side (JPEG) before uploading, so pages stay fast. */
export async function shrink(file: File, max = 1800): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Please choose a JPG, PNG or WebP photo.');
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not read that photo.'))), 'image/jpeg', 0.86));
}

export async function uploadPhoto(slug: string, file: File): Promise<string> {
  const c = await db();
  const blob = await shrink(file);
  const path = `${slug}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
  const { error } = await c.storage.from('product-photos').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
  if (error) throw error;
  return c.storage.from('product-photos').getPublicUrl(path).data.publicUrl;
}

export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

export function errText(e: unknown) {
  const m = String((e as { message?: string })?.message || e || '');
  if (/row-level security|permission denied|not authorized/i.test(m)) return 'Your account is not allowed to do that. Check it is on the staff list.';
  if (/relation .* does not exist|schema cache/i.test(m)) return 'The store tables are not set up yet. Run supabase/store-dashboard.sql in Supabase.';
  if (/Bucket not found/i.test(m)) return 'The photo storage is not set up yet. Run supabase/store-dashboard.sql in Supabase.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'No connection. Check the internet and try again.';
  return m || 'Something went wrong. Please try again.';
}

export function Toast({ text }: { text: string }) {
  return (
    <div role="status" aria-live="polite" className={`pointer-events-none fixed bottom-6 left-1/2 z-[90] -translate-x-1/2 bg-ink px-5 py-3 text-sm text-white shadow-xl transition-all duration-300 ${text ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
      {text}
    </div>
  );
}

export const field = 'h-11 w-full border border-ink/20 bg-white px-3 text-[15px] outline-none transition-colors focus:border-ink';
export const label = 'mb-1.5 block text-[12px] font-semibold uppercase tracking-[0.12em] text-mute';
