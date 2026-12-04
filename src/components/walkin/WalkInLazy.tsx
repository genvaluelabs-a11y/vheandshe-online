'use client';
import dynamic from 'next/dynamic';
import { exteriorForStoreTime } from '@/lib/localTimeOfDay';

const WalkIn = dynamic(() => import('./WalkIn'), {
  ssr: false,
  loading: () => (
    <div className="h-[calc(100svh-72px)]" style={{ backgroundColor: exteriorForStoreTime().sectionBg }} />
  ),
});

export default function WalkInLazy() {
  return <WalkIn />;
}
