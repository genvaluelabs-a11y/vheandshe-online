import { AuthError, type AuthBackend, type User } from './types';

/* Demo engine: accounts live only in this browser's storage.
 * Used until the store adds its Supabase keys (see README). */

type Stored = User & { pw?: string; salt?: string };
const USERS = 'vs-demo-users';
const SESSION = 'vs-demo-session';

const read = (): Stored[] => { try { return JSON.parse(localStorage.getItem(USERS) || '[]'); } catch { return []; } };
const write = (u: Stored[]) => { try { localStorage.setItem(USERS, JSON.stringify(u)); } catch { /* ignore */ } };
const strip = ({ pw, salt, ...u }: Stored): User => { void pw; void salt; return u; };
const uid = () => 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const wait = (ms = 450) => new Promise((r) => setTimeout(r, ms));
const nameFrom = (email: string) => email.split('@')[0].replace(/[._\d]+/g, ' ').trim().replace(/\b\w/g, (c) => c.toUpperCase()) || 'Guest';

async function hash(pw: string, salt: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pw));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function createDemoBackend(): AuthBackend {
  const subs = new Set<(u: User | null) => void>();
  const current = (): User | null => {
    try { const id = localStorage.getItem(SESSION); const u = read().find((x) => x.uid === id); return u ? strip(u) : null; } catch { return null; }
  };
  const emit = () => { const u = current(); subs.forEach((f) => f(u)); };
  const setSession = (id: string | null) => { try { if (id) localStorage.setItem(SESSION, id); else localStorage.removeItem(SESSION); } catch { /* ignore */ } emit(); };
  const save = (u: Stored) => { const all = read(); const i = all.findIndex((x) => x.uid === u.uid); if (i >= 0) all[i] = u; else all.push(u); write(all); };
  const findOrCreate = (email: string, provider: User['providers'][number]) => {
    let u = read().find((x) => x.email === email);
    if (!u) u = { uid: uid(), name: nameFrom(email), email, providers: [provider], createdAt: Date.now() };
    else if (!u.providers.includes(provider)) u.providers = [...u.providers, provider];
    save(u); setSession(u.uid);
    return strip(u);
  };

  return {
    mode: 'demo',
    watch(cb) {
      subs.add(cb); cb(current());
      const onStorage = (e: StorageEvent) => { if (e.key === SESSION || e.key === USERS) cb(current()); };
      window.addEventListener('storage', onStorage);
      return () => { subs.delete(cb); window.removeEventListener('storage', onStorage); };
    },
    async signUpEmail(name, email, password) {
      await wait();
      email = email.trim().toLowerCase();
      if (!validEmail(email)) throw new AuthError('invalid-email');
      if (password.length < 8) throw new AuthError('weak_password');
      if (read().some((u) => u.email === email && u.pw)) throw new AuthError('user_already_exists');
      const salt = uid();
      const existing = read().find((u) => u.email === email);
      const u: Stored = { ...(existing || { uid: uid(), createdAt: Date.now(), providers: [] }), name: name.trim(), email, providers: Array.from(new Set([...(existing?.providers || []), 'password' as const])), pw: await hash(password, salt), salt };
      save(u); setSession(u.uid);
      return { user: strip(u), needsConfirm: false };
    },
    async signInEmail(email, password) {
      await wait();
      const u = read().find((x) => x.email === email.trim().toLowerCase());
      if (!u || !u.pw || !u.salt || (await hash(password, u.salt)) !== u.pw) throw new AuthError('invalid_credentials');
      setSession(u.uid);
      return strip(u);
    },
    async signInGoogle(_returnTo, demoEmail) {
      await wait();
      const email = (demoEmail || '').trim().toLowerCase();
      if (!validEmail(email)) throw new AuthError('invalid-email');
      return findOrCreate(email, 'google');
    },
    async sendEmailLink(email) {
      await wait();
      if (!validEmail(email.trim())) throw new AuthError('invalid-email');
    },
    async demoOpenEmailLink(email) {
      await wait(300);
      return findOrCreate(email.trim().toLowerCase(), 'email-link');
    },
    async resetPassword(email) {
      await wait();
      if (!validEmail(email.trim())) throw new AuthError('invalid-email');
    },
    async setNewPassword(password) {
      const id = current()?.uid; const u = read().find((x) => x.uid === id);
      if (!u) throw new AuthError('requires-recent-login');
      if (password.length < 8) throw new AuthError('weak_password');
      u.salt = uid(); u.pw = await hash(password, u.salt);
      if (!u.providers.includes('password')) u.providers.push('password');
      save(u); emit();
    },
    async updateName(name) {
      const id = current()?.uid; const u = read().find((x) => x.uid === id);
      if (u) { u.name = name.trim(); save(u); emit(); }
    },
    async changePassword(cur, next) {
      await wait();
      const id = current()?.uid; const u = read().find((x) => x.uid === id);
      if (!u) throw new AuthError('requires-recent-login');
      if (u.pw && u.salt && (await hash(cur, u.salt)) !== u.pw) throw new AuthError('wrong-password');
      if (next.length < 8) throw new AuthError('weak_password');
      u.salt = uid(); u.pw = await hash(next, u.salt);
      if (!u.providers.includes('password')) u.providers.push('password');
      save(u);
    },
    async signOut() { setSession(null); },
    async deleteAccount() {
      const id = current()?.uid;
      write(read().filter((x) => x.uid !== id));
      try { localStorage.removeItem(`vs-acct-${id}`); } catch { /* ignore */ }
      setSession(null);
    },
  };
}
