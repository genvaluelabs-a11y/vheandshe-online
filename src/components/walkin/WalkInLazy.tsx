'use client';
import dynamic from 'next/dynamic';

const WalkIn = dynamic(() => import('./WalkIn'), {
  ssr: false,
  loading: () => <div className="h-[calc(100svh-72px)] bg-[#2a2036]" />,
});

export default function WalkInLazy() {
  return <WalkIn />;
}
