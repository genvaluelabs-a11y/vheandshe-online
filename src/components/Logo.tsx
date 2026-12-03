import { site } from '@/data/site';

/** The wordmark. Edit the name in src/data/site.ts. */
export default function Logo({ accent = 'text-wine' }: { accent?: string }) {
  const [a, mid, b] = site.logo;
  return (
    <>
      {a} <em className={accent}>{mid}</em> {b}
    </>
  );
}
