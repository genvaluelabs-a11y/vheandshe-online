import type { Metadata } from 'next';
import Studio from '@/components/Studio';

export const metadata: Metadata = {
  title: 'Design studio',
  description: 'Design your dress in 3D: pick the length, fabric, color and print, then send it to the boutique.',
};

export default function StudioPage() {
  return <Studio />;
}
