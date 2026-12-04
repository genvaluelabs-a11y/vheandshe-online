'use client';
import dynamic from 'next/dynamic';
import { EXTERIOR_BY_PHASE, storeDayPhase } from '@/lib/localTimeOfDay';

const WalkIn = dynamic(() => import('./WalkIn'), {
  ssr: false,
  loading: () => (
    <div className="h-[calc(100svh-72px)]" style={{ backgroundColor: EXTERIOR_BY_PHASE[storeDayPhase()].sectionBg }} />
  ),
});

export default function WalkInLazy() {
  return <WalkIn />;
}
