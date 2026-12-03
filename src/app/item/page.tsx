import type { Metadata } from 'next';
import ItemPage from '@/components/ItemPage';

export const metadata: Metadata = { title: 'Dress' };

/** Product page for pieces added from the store dashboard (/item/?p=slug). */
export default function Item() {
  return <ItemPage />;
}
