'use client';
import { useEffect, useRef, useState } from 'react';
import { photo } from '@/data/site';

type Props = {
  id: string;
  alt: string;
  w?: number;
  opts?: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
};

/** Photo with responsive srcset and a soft placeholder if a photo fails to load. */
export default function Img({ id, alt, w = 1200, opts = '', className = '', sizes = '100vw', priority }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (el && el.complete) {
      if (el.naturalWidth === 0) setFailed(true);
      else setLoaded(true);
    }
  }, []);

  if (failed) {
    return <div role="img" aria-label={alt} className={`bg-gradient-to-br from-sand via-clay to-sand ${className}`} />;
  }
  const half = Math.round(w / 2);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={photo(id, w, opts)}
      srcSet={`${photo(id, half, opts)} ${half}w, ${photo(id, w, opts)} ${w}w`}
      sizes={sizes}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`${className} bg-sand transition-opacity duration-700 ${loaded ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}
