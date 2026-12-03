import WalkInLazy from '@/components/walkin/WalkInLazy';
import Marquee from '@/components/Marquee';
import Rack from '@/components/Rack';
import { InStore, Lookbook, NewArrivals, Newsletter, Occasions, Story, Visit } from '@/components/HomeSections';

export default function Home() {
  return (
    <>
      <WalkInLazy />
      <Marquee />
      <NewArrivals />
      <Rack />
      <Occasions />
      <Lookbook />
      <Story />
      <InStore />
      <Visit />
      <Newsletter />
    </>
  );
}
