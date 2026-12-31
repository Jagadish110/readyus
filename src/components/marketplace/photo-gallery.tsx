'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { NoPhoto } from '@/components/marketplace/no-photo';
import { cn } from '@/lib/utils';

/**
 * A dish's photos as the seller added them. One photo is shown on its own; two or more swipe sideways (or use the
 * arrows on a computer), with dots and a "2 / 4" counter so the customer knows there are more.
 * The whole photo always shows, whatever its shape.
 */
export function PhotoGallery({ images, name }: { images: string[]; name: string }) {
  const photos = images.filter(Boolean);
  const strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  if (photos.length === 0) return <NoPhoto name={name} />;
  if (photos.length === 1) {
    return <Image src={photos[0]!} alt={name} fill preload sizes="(max-width: 768px) 100vw, 480px" className="object-contain" />;
  }

  function onScroll() {
    const el = strip.current;
    if (!el || !el.clientWidth) return;
    const next = Math.round(el.scrollLeft / el.clientWidth);
    if (next !== index) setIndex(Math.max(0, Math.min(photos.length - 1, next)));
  }

  function go(to: number) {
    const el = strip.current;
    if (!el) return;
    el.scrollTo({ left: to * el.clientWidth, behavior: 'smooth' });
  }

  const arrow =
    'absolute top-1/2 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-lg font-bold text-[var(--text)] shadow ring-1 ring-black/5 transition-opacity hover:bg-white disabled:opacity-0 sm:grid';

  return (
    <div className="absolute inset-0" aria-roledescription="carousel" aria-label={`${name} photos`}>
      <div
        ref={strip}
        onScroll={onScroll}
        className="flex h-full snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((url, i) => (
          <div key={`${url}-${i}`} className="relative h-full w-full shrink-0 snap-center" aria-roledescription="slide" aria-label={`Photo ${i + 1} of ${photos.length}`}>
            <Image src={url} alt={`${name}, photo ${i + 1} of ${photos.length}`} fill preload={i === 0} sizes="(max-width: 768px) 100vw, 480px" className="object-contain" />
          </div>
        ))}
      </div>

      <button type="button" aria-label="Previous photo" onClick={() => go(index - 1)} disabled={index === 0} className={cn(arrow, 'left-3')}>
        ‹
      </button>
      <button type="button" aria-label="Next photo" onClick={() => go(index + 1)} disabled={index === photos.length - 1} className={cn(arrow, 'right-3')}>
        ›
      </button>

      <span className="pointer-events-none absolute right-4 bottom-4 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-white tabular-nums">
        {index + 1} / {photos.length}
      </span>
      <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
        {photos.map((url, i) => (
          <button
            key={`${url}-dot-${i}`}
            type="button"
            aria-label={`Show photo ${i + 1}`}
            aria-current={i === index}
            onClick={() => go(i)}
            className={cn('h-1.5 rounded-full transition-all', i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/60')}
          />
        ))}
      </div>
    </div>
  );
}
