'use client';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createDemoBackend } from './demo';
import type { AuthBackend, User } from './types';
import { getSupabase } from '../supabase';

type Ctx = {
  user: User | null;
  ready: boolean;
  mode: 'supabase' | 'demo';
  auth: AuthBackend | null;
};
const AuthCtx = createContext<Ctx>({ user: null, ready: false, mode: 'demo', auth: null });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [auth, setAuth] = useState<AuthBackend | null>(null);
  const unsub = useRef<() => void>();

  useEffect(() => {
    let alive = true;
    (async () => {
      let backend: AuthBackend;
      const sb = getSupabase();
      if (sb) {
        try {
          const { createSupabaseBackend } = await import('./supabaseAuth');
          backend = createSupabaseBackend(await sb);
        } catch {
          backend = createDemoBackend();
        }
      } else backend = createDemoBackend();
      if (!alive) return;
      setAuth(backend);
      unsub.current = backend.watch((u) => { setUser(u); setReady(true); });
    })();
    return () => { alive = false; unsub.current?.(); };
  }, []);

  const value = useMemo(() => ({ user, ready, mode: auth?.mode ?? 'demo', auth }), [user, ready, auth]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
