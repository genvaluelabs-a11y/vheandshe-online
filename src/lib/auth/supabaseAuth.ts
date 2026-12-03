import type { SupabaseClient, User as SbUser } from '@supabase/supabase-js';
import { AuthError, type AuthBackend, type Provider, type User } from './types';

/* Real accounts via Supabase Auth: email + password, Google, and emailed sign-in links.
 * Loaded only when the store's Supabase keys are set (see src/data/site.ts and README). */

const map = (u: SbUser): User => {
  const meta = (u.user_metadata || {}) as { full_name?: string; name?: string };
  const providers = (u.identities || []).map((i) => (i.provider === 'google' ? 'google' : 'password')) as Provider[];
  if (u.app_metadata?.provider === 'email' && !providers.includes('password')) providers.push('email-link');
  return {
    uid: u.id,
    name: meta.full_name || meta.name || (u.email ? u.email.split('@')[0] : 'Guest'),
    email: u.email ?? null,
    providers: Array.from(new Set(providers)),
    createdAt: Date.parse(u.created_at) || Date.now(),
  };
};

export function createSupabaseBackend(sb: SupabaseClient): AuthBackend {
  const origin = () => window.location.origin;
  const ok = <R extends { error: unknown }>(r: R): R => { if (r.error) throw r.error; return r; };

  return {
    mode: 'supabase',
    watch(cb) {
      sb.auth.getSession().then(({ data }) => cb(data.session ? map(data.session.user) : null));
      const { data } = sb.auth.onAuthStateChange((_e, session) => cb(session ? map(session.user) : null));
      return () => data.subscription.unsubscribe();
    },
    async signUpEmail(name, email, password) {
      const d = ok(await sb.auth.signUp({
        email: email.trim(), password,
        options: { data: { full_name: name.trim() }, emailRedirectTo: `${origin()}/account/` },
      })).data;
      // Supabase returns a user with no identities when the email is already registered
      if (d.user && d.user.identities && d.user.identities.length === 0) throw new AuthError('user_already_exists');
      return { user: d.session && d.user ? map(d.user) : null, needsConfirm: !d.session };
    },
    async signInEmail(email, password) {
      const { user } = ok(await sb.auth.signInWithPassword({ email: email.trim(), password })).data;
      if (!user) throw new AuthError('invalid_credentials');
      return map(user);
    },
    async signInGoogle(returnTo) {
      ok(await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${origin()}${returnTo}`, queryParams: { prompt: 'select_account' } } }));
    },
    async sendEmailLink(email, returnTo) {
      ok(await sb.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: `${origin()}${returnTo}` } }));
    },
    async resetPassword(email) {
      ok(await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${origin()}/account/reset/` }));
    },
    async setNewPassword(password) {
      ok(await sb.auth.updateUser({ password }));
    },
    async updateName(name) {
      ok(await sb.auth.updateUser({ data: { full_name: name.trim() } }));
    },
    async changePassword(current, next) {
      const { data } = await sb.auth.getUser();
      const email = data.user?.email;
      if (!email) throw new AuthError('requires-recent-login');
      const check = await sb.auth.signInWithPassword({ email, password: current });
      if (check.error) throw new AuthError('wrong-password');
      ok(await sb.auth.updateUser({ password: next }));
    },
    async signOut() { await sb.auth.signOut(); },
    async deleteAccount() {
      ok(await sb.rpc('delete_my_account'));
      await sb.auth.signOut();
    },
  };
}
