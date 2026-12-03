export type Provider = 'password' | 'google' | 'email-link';

export type User = {
  uid: string;
  name: string;
  email: string | null;
  providers: Provider[];
  createdAt: number;
};

/** One interface, two engines: Supabase (real) or demo (this browser only). */
export interface AuthBackend {
  mode: 'supabase' | 'demo';
  /** subscribe to sign-in state; returns unsubscribe */
  watch(cb: (u: User | null) => void): () => void;
  /** returns needsConfirm=true when the store requires people to confirm their email first */
  signUpEmail(name: string, email: string, password: string): Promise<{ user: User | null; needsConfirm: boolean }>;
  signInEmail(email: string, password: string): Promise<User>;
  /** Supabase: leaves the page for Google and comes back signed in. Demo: uses the given email. */
  signInGoogle(returnTo: string, demoEmail?: string): Promise<User | void>;
  /** emails a one-click sign-in link (no password) */
  sendEmailLink(email: string, returnTo: string): Promise<void>;
  /** demo only: stands in for clicking the emailed link */
  demoOpenEmailLink?(email: string): Promise<User>;
  resetPassword(email: string): Promise<void>;
  /** sets a new password after following a reset link (or while signed in) */
  setNewPassword(password: string): Promise<void>;
  updateName(name: string): Promise<void>;
  changePassword(current: string, next: string): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
}

export class AuthError extends Error {
  constructor(public code: string, message = '') { super(message); }
}

/** Friendly messages for codes and messages from Supabase and the demo engine */
export function friendly(e: unknown): string {
  const code = String((e as { code?: string })?.code || '');
  const msg = String((e as Error)?.message || '').toLowerCase();
  const has = (s: string) => code.includes(s) || msg.includes(s);
  if (has('already') || has('user_already_exists') || has('email-already-in-use')) return 'There is already an account with that email. Try signing in instead.';
  if (has('invalid login') || has('invalid_credentials') || has('invalid-credential')) return 'Email or password isn\'t right. Try again or reset your password.';
  if (has('wrong-password')) return 'That password isn\'t right.';
  if (has('email not confirmed') || has('email_not_confirmed')) return 'Please confirm your email first. Check your inbox for our link.';
  if (has('invalid-email') || has('invalid format') || has('validate email') || has('email_address_invalid')) return 'That email address doesn\'t look right.';
  if (has('weak') || has('at least') || has('weak_password')) return 'Please choose a password with at least 8 characters.';
  if (has('rate') || has('too many') || has('over_email_send_rate_limit')) return 'Too many attempts. Please wait a few minutes and try again.';
  if (has('requires-recent-login') || has('reauthentication')) return 'For your security, please sign in again and then retry.';
  if (has('fetch') || has('network')) return 'No connection. Check your internet and try again.';
  return (e as Error)?.message || 'Something went wrong. Please try again.';
}
