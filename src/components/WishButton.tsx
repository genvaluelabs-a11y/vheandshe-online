'use client';
import gsap from 'gsap';
import { useRef } from 'react';
import { useAccount } from '@/lib/account';

/** Heart toggle. Works for guests too; their wishlist merges into the account at sign-in. */
export default function WishButton({ slug, name, className = '', withLabel = false }: { slug: string; name: string; className?: string; withLabel?: boolean }) {
  const { data, toggleWish } = useAccount();
  const on = data.wishlist.includes(slug);
  const ref = useRef<SVGSVGElement>(null);
  return (
    <button
      type="button"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWish(slug); if (!on && ref.current) gsap.fromTo(ref.current, { scale: 1.5 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1,0.4)' }); }}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      className={`inline-flex items-center justify-center gap-2 ${className}`}
    >
      <svg ref={ref} width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill={on ? '#6b1322' : 'none'} stroke={on ? '#6b1322' : 'currentColor'} strokeWidth="1.6">
        <path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 4 4.5 7.3 4.5c2 0 3.6 1.1 4.7 2.8 1.1-1.7 2.7-2.8 4.7-2.8 3.3 0 5.7 3.1 4.5 6.6-1.7 4.8-9.2 9.4-9.2 9.4Z" />
      </svg>
      {withLabel && <span>{on ? 'Saved' : 'Save'}</span>}
    </button>
  );
}
