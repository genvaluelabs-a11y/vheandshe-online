'use client';
import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { products as builtInProducts, type Product } from '@/data/products';
import { getSupabase } from './supabase';

/* The live catalogue.
 * The products in src/data/products.ts are the starting stock. When the store
 * edits products in the dashboard they are saved to the Supabase `products`
 * table, and every visitor's browser merges those rows over the built-in list:
 * same slug = edited, new slug = added, hidden = removed from the shop. */

export type ProductRow = {
  slug: string; name: string; price: number | string; category: Product['category']; occasion: Product['occasion'];
  colour: string; img: string; gallery: string[] | null; alt: string; is_new: boolean; description: string;
  details: string[] | null; model: Product['model']; outer_model: Product['outer'] | null; vibe: Product['vibe'] | null;
  tone: Product['tone'] | null; sold_out: string[] | null; hidden: boolean; sort: number; updated_at?: string;
};

export const fromRow = (r: ProductRow): Product & { hidden: boolean; sort: number } => ({
  slug: r.slug, name: r.name, price: Number(r.price), category: r.category, occasion: r.occasion, colour: r.colour,
  img: r.img, gallery: r.gallery ?? [], alt: r.alt || r.name, isNew: r.is_new, desc: r.description, details: r.details ?? [],
  model: r.model, outer: r.outer_model ?? undefined, vibe: r.vibe ?? [], tone: r.tone ?? [], soldOut: r.sold_out ?? [],
  hidden: r.hidden, sort: r.sort,
});

export const toRow = (p: Product, extra: { hidden?: boolean; sort?: number } = {}): ProductRow => ({
  slug: p.slug, name: p.name, price: p.price, category: p.category, occasion: p.occasion, colour: p.colour, img: p.img,
  gallery: p.gallery ?? [], alt: p.alt, is_new: !!p.isNew, description: p.desc, details: p.details, model: p.model,
  outer_model: p.outer ?? null, vibe: p.vibe, tone: p.tone, sold_out: p.soldOut ?? [], hidden: !!extra.hidden, sort: extra.sort ?? 0,
});

export const PRODUCT_COLUMNS = 'slug, name, price, category, occasion, colour, img, gallery, alt, is_new, description, details, model, outer_model, vibe, tone, sold_out, hidden, sort, updated_at';

/** Merge Supabase rows over the built-in list. */
export function mergeCatalog(rows: ProductRow[]): Product[] {
  const bySlug = new Map(rows.map((r) => [r.slug, fromRow(r)]));
  // `deal` has no database column yet, so it always comes from products.ts
  const list: (Product & { hidden?: boolean; sort: number })[] = builtInProducts.map((p, i) => {
    const row = bySlug.get(p.slug);
    return row ? { ...row, deal: p.deal } : { ...p, sort: (i + 1) * 10 };
  });
  for (const r of bySlug.values()) if (!builtInProducts.some((p) => p.slug === r.slug)) list.push(r);
  return list
    .map((p, i) => ({ p, i }))
    .sort((a, b) => (a.p.sort || (a.i + 1) * 10) - (b.p.sort || (b.i + 1) * 10) || a.i - b.i)
    .map(({ p }) => p)
    .filter((p) => !p.hidden);
}

type Catalog = {
  products: Product[];
  dresses: Product[];
  outerwear: Product[];
  find: (slug: string) => Product | undefined;
  /** true once the live catalogue has loaded (or immediately when there is no database) */
  live: boolean;
  reload: () => Promise<void>;
};

const CACHE = 'vs-catalog-v1';

function make(list: Product[], live: boolean, reload: () => Promise<void>): Catalog {
  const map = new Map(list.map((p) => [p.slug, p]));
  return {
    products: list,
    dresses: list.filter((p) => !p.outer),
    outerwear: list.filter((p) => !!p.outer),
    find: (slug) => map.get(slug),
    live,
    reload,
  };
}

const noop = async () => {};
const CatalogCtx = createContext<Catalog>(make(builtInProducts, false, noop));

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Product[]>(builtInProducts);
  const [live, setLive] = useState(false);

  const reload = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) { setLive(true); return; }
    try {
      const { data, error } = await (await sb).from('products').select(PRODUCT_COLUMNS);
      if (error) throw error;
      const rows = (data ?? []) as ProductRow[];
      setList(mergeCatalog(rows));
      try { sessionStorage.setItem(CACHE, JSON.stringify(rows)); } catch { /* ignore */ }
    } catch {
      /* table not set up yet or offline: keep the built-in catalogue */
    } finally {
      setLive(true);
    }
  }, []);

  useEffect(() => {
    // show the last known catalogue instantly, then refresh
    try { const c = sessionStorage.getItem(CACHE); if (c) setList(mergeCatalog(JSON.parse(c))); } catch { /* ignore */ }
    reload();
  }, [reload]);

  const value = useMemo(() => make(list, live, reload), [list, live, reload]);
  return createElement(CatalogCtx.Provider, { value }, children);
}

export const useCatalog = () => useContext(CatalogCtx);
