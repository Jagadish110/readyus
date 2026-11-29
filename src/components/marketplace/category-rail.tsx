'use client';

import { useOptimistic, useTransition } from 'react';
import Image from 'next/image';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { NearbyCategory } from '@/lib/database.types';
import { cn } from '@/lib/utils';

export function CategoryRail({
  categories,
  active,
  leading,
  thumbs
}: {
  categories: NearbyCategory[];
  active?: string;
  /** A small photo per category key (groceries); a chip without one shows its first letter. Omitted for food. */
  thumbs?: Record<string, string>;
  /** Other filters that scroll along at the start of the strip. */
  leading?: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  // The tapped chip lights up at once; the results follow when they arrive.
  const [shown, setShown] = useOptimistic(active);

  if (!categories.length) return null;

  function select(key?: string) {
    const next = new URLSearchParams(params.toString());
    if (key) next.set('category', key);
    else next.delete('category');
    startTransition(() => {
      setShown(key);
      // 'nav-filter': same page, new content, so the results crossfade (see RouteTransition).
      router.replace(`${pathname}?${next.toString()}`, { scroll: false, transitionTypes: ['nav-filter'] });
    });
  }

  // The padding gives chips room to lift on hover and show their full border; the negative margins keep the
  // strip lined up with the page. A scrolling strip clips anything that sticks out of it. The right edge fades
  // to show there is more, and the end padding lets the last chip scroll clear of the fade.
  return (
    <div
      aria-busy={pending}
      className="no-scrollbar -mx-4 -my-1.5 flex min-w-0 items-center gap-2.5 overflow-x-auto py-1.5 pr-12 pl-4 [mask-image:linear-gradient(to_right,#000_calc(100%-3rem),transparent)] sm:-mx-1 sm:pl-1">
      {leading}
      <Chip label="All" active={!shown} loading={pending && !shown} onClick={() => select()} />
      {categories.map((category) => (
        <Chip
          key={category.category_key}
          label={category.name}
          thumb={thumbs ? (thumbs[category.category_key] ?? '') : undefined}
          active={shown === category.category_key}
          loading={pending && shown === category.category_key}
          onClick={() => select(category.category_key)}
        />
      ))}
    </div>
  );
}

function Chip({
  label,
  thumb,
  active,
  loading,
  onClick
}: {
  label: string;
  /** undefined: no picture at all (food). '': no photo yet, so the first letter stands in. */
  thumb?: string;
  active: boolean;
  loading: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-5 text-[0.92rem] font-bold whitespace-nowrap',
        thumb !== undefined && 'gap-2 pl-1.5',
        'transition-[transform,background-color,border-color,color,box-shadow] duration-200 active:scale-[0.96]',
        active
          ? 'animate-pop border-leaf-600 bg-leaf-600 text-white'
          : 'border-[var(--line)] bg-[var(--surface)] text-[var(--text-muted)] hover:-translate-y-0.5 hover:border-leaf-400 hover:text-[var(--leaf-ink)]',
        loading && 'animate-pulse'
      )}
    >
      {thumb !== undefined && (
        <span className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--leaf-soft)] text-xs font-extrabold text-[var(--leaf-ink)]">
          {thumb ? <Image src={thumb} alt="" fill sizes="32px" className="object-cover" /> : label.charAt(0).toUpperCase()}
        </span>
      )}
      {label}
    </button>
  );
}
