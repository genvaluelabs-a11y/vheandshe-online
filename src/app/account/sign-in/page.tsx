import type { Metadata } from 'next';
import SignIn from '@/components/account/SignIn';

export const metadata: Metadata = { title: 'Sign in or create an account', robots: { index: false } };

export default function SignInPage() {
  return <SignIn />;
}
