'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import Img from './Img';

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.fromTo('.hero-main', { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.6, ease: 'expo.inOut' })
        .fromTo('.hero-main img, .hero-main [role=img]', { scale: 1.25 }, { scale: 1, duration: 2.2 }, '<')
        .from('.hero-line', { yPercent: 110, duration: 1.3, stagger: 0.09 }, '-=1.3')
        .from('.hero-fade', { y: 24, opacity: 0, duration: 1, stagger: 0.08 }, '-=0.9')
        .fromTo('.hero-inset', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.3, ease: 'expo.inOut' }, '-=1.2');

      const move = (e: PointerEvent) => {
        const x = e.clientX / window.innerWidth - 0.5;
        const y = e.clientY / window.innerHeight - 0.5;
        gsap.to('.hero-inset', { x: x * -24, y: y * -18, duration: 1.2, ease: 'power3.out' });
        gsap.to('.hero-main img', { x: x * 14, y: y * 10, duration: 1.6, ease: 'power3.out' });
      };
      window.addEventListener('pointermove', move);
      return () => window.removeEventListener('pointermove', move);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative overflow-hidden bg-sand">
      <div className="wrap grid min-h-[calc(100svh-110px)] grid-cols-1 items-center gap-10 py-10 lg:grid-cols-12 lg:gap-6 lg:py-0">
        <div className="relative z-10 lg:col-span-5 lg:py-20">
          <p className="hero-fade eyebrow mb-6 text-wine">New season · Shawnee, KS</p>
          <h1 className="h-display text-[clamp(56px,8.4vw,128px)]">
            <span className="block overflow-hidden pb-[0.06em]"><span className="hero-line block">Dresses</span></span>
            <span className="block overflow-hidden pb-[0.06em]"><span className="hero-line block">for every</span></span>
            <span className="block overflow-hidden pb-[0.1em]"><span className="hero-line block italic text-wine">after.</span></span>
          </h1>
          <p className="hero-fade mt-8 max-w-[38ch] text-[17px] leading-relaxed text-mute">
            From easy Sunday midis to the gown for the big night. Find it online, reserve it in your size, and try it on at our boutique.
          </p>
          <div className="hero-fade mt-10 flex flex-wrap gap-3">
            <Link href="/shop/?c=new" className="btn-dark">Shop new in</Link>
            <Link href="/#rack" className="btn-line">Flip the rack</Link>
          </div>
        </div>

        <div className="relative lg:col-span-7 lg:h-[calc(100svh-110px)] lg:py-8">
          <div className="hero-main relative ml-auto aspect-[4/5] w-full overflow-hidden lg:aspect-auto lg:h-full lg:w-[86%]">
            <Img id="1496747611176-843222e1e57c" alt="Woman in a floral wrap dress by the sea" w={1800} sizes="(min-width:1024px) 55vw, 100vw" priority className="h-full w-full scale-105 object-cover" />
          </div>
          <div className="hero-inset absolute -bottom-6 left-0 hidden w-[34%] overflow-hidden border-[10px] border-sand shadow-2xl md:block lg:bottom-16">
            <Img id="1532693490338-2f188ebd96c9" alt="Model in a flowing black maxi dress on the shore" w={700} sizes="20vw" priority className="aspect-[3/4] w-full object-cover" />
          </div>
          <p className="hero-fade absolute bottom-12 right-4 hidden origin-bottom-right -rotate-90 translate-x-full text-[12px] tracking-[0.2em] text-mute lg:block">
            MIDNIGHT TIDE MAXI · $124
          </p>
        </div>
      </div>
    </section>
  );
}
