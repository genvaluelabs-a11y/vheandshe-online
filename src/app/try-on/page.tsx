import type { Metadata } from 'next';
import TryOn from '@/components/TryOn';

export const metadata: Metadata = {
  title: 'Virtual try-on',
  description: 'Try dresses and outerwear on our model in 3D, build your look, and reserve it in your size.',
};

export default function TryOnPage() {
  return <TryOn />;
}
