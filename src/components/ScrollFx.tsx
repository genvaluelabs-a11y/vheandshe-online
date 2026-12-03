'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Site-wide scroll effects:
 *  [data-reveal]  fades and rises into view
 *  [data-speed]   parallax (e.g. data-speed="0.15")
 *  [data-mask]    image wipes open from the bottom */
export default function ScrollFx() {
  const path = usePathname();
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          y: 48, opacity: 0, duration: 1.1, ease: 'expo.out',
          delay: Number(el.dataset.delay || 0),
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        });
      });
      gsap.utils.toArray<HTMLElement>('[data-mask]').forEach((el) => {
        gsap.fromTo(el, { clipPath: 'inset(100% 0 0 0)' }, {
          clipPath: 'inset(0% 0 0 0)', duration: 1.4, ease: 'expo.inOut',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        });
      });
      gsap.utils.toArray<HTMLElement>('[data-speed]').forEach((el) => {
        const s = Number(el.dataset.speed || 0.1);
        gsap.fromTo(el, { yPercent: s * 50 }, {
          yPercent: -s * 50, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
        });
      });
    });
    const t = setTimeout(() => ScrollTrigger.refresh(), 600);
    // Whenever the page height changes (lazy sections, images, fonts), re-measure
    // every pin so none of them is left with a stale start position.
    let last = document.body.scrollHeight;
    let deb: ReturnType<typeof setTimeout> | undefined;
    const ro = new ResizeObserver(() => {
      const h = document.body.scrollHeight;
      if (Math.abs(h - last) < 4) return;
      last = h;
      clearTimeout(deb);
      deb = setTimeout(() => { ScrollTrigger.sort(); ScrollTrigger.refresh(); }, 150);
    });
    ro.observe(document.body);
    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener('load', onLoad);
    return () => { clearTimeout(t); clearTimeout(deb); ro.disconnect(); window.removeEventListener('load', onLoad); ctx.revert(); };
  }, [path]);
  return null;
}
