'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useCatalog } from '@/lib/catalog';

export type BagLine = { slug: string; size: string; qty: number };

type Bag = {
  lines: BagLine[];
  count: number;
  subtotal: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (slug: string, size: string) => void;
  setQty: (i: number, qty: number) => void;
  remove: (i: number) => void;
  clear: () => void;
};

const Ctx = createContext<Bag | null>(null);
const KEY = 'vheandshe-bag';

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<BagLine[]>([]);
  const [open, setOpen] = useState(false);
  const { find, live } = useCatalog();

  useEffect(() => {
    try {
      setLines(JSON.parse(localStorage.getItem(KEY) || '[]') as BagLine[]);
    } catch {
      /* storage unavailable */
    }
  }, []);

  // once the live catalogue is in, drop anything the store has removed
  useEffect(() => {
    if (!live) return;
    setLines((prev) => {
      const next = prev.filter((l) => !!find(l.slug));
      if (next.length !== prev.length) { try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ } }
      return next;
    });
  }, [live, find]);

  const save = (next: BagLine[]) => {
    setLines(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };

  const add = useCallback((slug: string, size: string) => {
    setLines((prev) => {
      const i = prev.findIndex((l) => l.slug === slug && l.size === size);
      const next = i >= 0 ? prev.map((l, j) => (j === i ? { ...l, qty: l.qty + 1 } : l)) : [...prev, { slug, size, qty: 1 }];
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const value = useMemo<Bag>(() => ({
    lines,
    count: lines.reduce((a, l) => a + l.qty, 0),
    subtotal: lines.reduce((a, l) => a + (find(l.slug)?.price ?? 0) * l.qty, 0),
    open,
    setOpen,
    add,
    setQty: (i, qty) => save(qty < 1 ? lines.filter((_, j) => j !== i) : lines.map((l, j) => (j === i ? { ...l, qty } : l))),
    remove: (i) => save(lines.filter((_, j) => j !== i)),
    clear: () => save([]),
  }), [lines, open, add, find]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBag() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useBag must be used inside BagProvider');
  return v;
}
