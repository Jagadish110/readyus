'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { NearbyCategory, NearbySeller } from '@/lib/database.types';
import { cn, deliveryMinutes, formatRupees, opensAt } from '@/lib/utils';
import { ClockIcon, SearchIcon, StarIcon, StoreIcon } from '@/components/shell/icons';
import { ModeSwitch } from './mode-switch';
import { NoPhoto } from './no-photo';

/**
 * The browse design shared with the Android app (mobile/src/components/home-design.tsx): search beside a Food / Items
 * switch, a sliding banner, square category tiles, restaurant cards and section headings. The sample showcase and the
 * real shops both use these pieces, so turning location on changes the content, not the look.
 */

export type Mode = 'food' | 'items';

const sample = (name: string) => `/food/sample/${name}.jpg`;

// ---------------------------------------------------------------- search + Food / Items

export function SearchAndMode({ mode }: { mode: Mode }) {
  return (
    <div className="flex items-center gap-2.5 sm:gap-3">
      <Link
        href="/search"
        transitionTypes={['nav-forward']}
        className="flex h-13 min-w-0 flex-1 items-center gap-3 rounded-full bg-[var(--surface)] px-4 text-[0.95rem] font-medium text-[var(--text-muted)] shadow-sm ring-1 ring-[var(--line)] transition-shadow hover:ring-brand-500 sm:px-5"
      >
        <SearchIcon className="size-5 shrink-0 text-[var(--text)]" />
        <span className="truncate">{mode === 'food' ? 'Search for restaurants or dishes…' : 'Search rice, milk, soap…'}</span>
      </Link>
      <ModeSwitch active={mode} tone="brand" />
    </div>
  );
}

// ---------------------------------------------------------------- banner carousel

// Each banner names a real, popular dish or grocery and shows a real photograph of it (public/food/CREDITS.md).
// `photos` makes a three-photo strip instead of one large photo.
type Slide = { tag: string; title: string; body: string; cta: string; image: string; photos?: string[] };

const SLIDES: Record<Mode, Slide[]> = {
  food: [
    { tag: 'Popular dish', title: 'Hyderabadi Biryani', body: 'Dum biryani from kitchens a few km from you.', cta: 'Order biryani', image: '/food/biryani.jpg' },
    { tag: 'South Indian', title: 'Masala Dosa', body: 'Crisp dosa with chutney and sambar, morning to night.', cta: 'Order dosa', image: '/food/dosa.jpg' },
    { tag: 'From the grill', title: 'Seekh Kebab', body: 'Charcoal-grilled kebabs, packed hot for the ride.', cta: 'Order kebabs', image: '/food/kebab.jpg' }
  ],
  items: [
    { tag: 'Kirana', title: 'Daily groceries', body: 'Rice, dal, atta and oil from the kirana down the road.', cta: 'Shop groceries', image: '/food/kirana.jpg' },
    { tag: 'Fresh today', title: 'Fresh vegetables', body: 'Onions, tomatoes and greens from shops near you.', cta: 'Shop vegetables', image: '/food/veg.jpg' },
    { tag: 'Staples', title: 'Rice, dal & oil', body: 'Monthly staples at the shop’s own price, no mark-up.', cta: 'Shop staples', image: sample('rice'), photos: [sample('rice'), sample('dal'), sample('oil')] }
  ]
};

/** Three banners that slide on by themselves; swipe or use the dots. `onAction` or `targetId` is what the button does. */
export function HeroCarousel({ mode, targetId, onAction }: { mode: Mode; targetId?: string; onAction?: () => void }) {
  const slides = SLIDES[mode];
  const strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const paused = useRef(false);

  const go = (next: number) => {
    const el = strip.current;
    if (el) el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
    setIndex(next);
  };

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      const el = strip.current;
      if (!el || paused.current || document.visibilityState !== 'visible') return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % slides.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
    }, 4500);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const act = () => {
    if (onAction) return onAction();
    if (targetId) document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="relative" onPointerEnter={() => (paused.current = true)} onPointerLeave={() => (paused.current = false)}>
      <div
        ref={strip}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-2xl"
      >
        {slides.map((slide, i) => (
          <div key={slide.title} className="relative h-56 w-full shrink-0 snap-center overflow-hidden bg-ink-900 text-white sm:h-80">
            {slide.photos ? (
              <div className="absolute inset-y-0 right-0 grid w-[70%] grid-cols-3 sm:w-[62%]">
                {slide.photos.map((photo) => (
                  <div key={photo} className="relative">
                    <Image src={photo} alt="" fill sizes="(max-width: 640px) 24vw, 240px" className="object-cover" />
                  </div>
                ))}
              </div>
            ) : (
              <Image src={slide.image} alt={slide.title} fill preload={i === 0} sizes="(max-width: 1280px) 100vw, 1200px" className="object-cover object-[70%_50%]" />
            )}
            {/* Dark on the left so the words read; the photo shows on the right. */}
            <span aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgb(12_10_9/0.92)_0%,rgb(12_10_9/0.78)_38%,rgb(12_10_9/0.1)_72%,transparent_100%)]" />
            <div className="relative flex h-full max-w-[72%] flex-col justify-center gap-2 px-5 pb-6 sm:max-w-[48%] sm:gap-3 sm:px-10">
              <span className="w-fit rounded-md bg-brand-500 px-2.5 py-1 text-xs font-semibold">{slide.tag}</span>
              <p className="font-display text-[1.7rem] leading-[1.1] font-bold sm:text-[2.6rem]">{slide.title}</p>
              <p className="line-clamp-2 text-sm text-white/85 sm:text-base">{slide.body}</p>
              <button
                type="button"
                onClick={act}
                tabIndex={i === index ? 0 : -1}
                className="mt-1 inline-flex h-10 w-fit items-center gap-1.5 rounded-lg bg-brand-500 px-5 text-sm font-semibold transition-colors hover:bg-brand-600 active:scale-95 sm:h-11"
              >
                {slide.cta} <span aria-hidden>→</span>
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-2.5 flex justify-center gap-1.5">
        {slides.map((slide, i) => (
          <button
            key={slide.title}
            type="button"
            aria-label={`Show banner ${i + 1}`}
            aria-current={i === index}
            onClick={() => go(i)}
            className={cn('h-1.5 rounded-full transition-all', i === index ? 'w-5 bg-brand-500' : 'w-2 bg-white/50')}
          />
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- category tiles

export type Tile = { key: string; name: string; photo?: string | null };

/** A photo for a food category, matched by its name; categories with no match show their first letter. */
export function foodCategoryPhoto(name: string): string | null {
  const n = name.toLowerCase();
  // Most specific first: "Chicken noodles" is Chinese, "Chicken roll" is a roll, "Combo meal" is a combo.
  const match: Array<[RegExp, string]> = [
    [/fish|prawn|shrimp|seafood|crab/, 'seafood'], [/chinese|noodle|manchurian|hakka|fried rice/, 'noodles'],
    [/roll|wrap|shawarma|frankie/, 'wrap'], [/combo|thali/, 'thali'], [/curr|masala|gravy|paneer/, 'curry'],
    [/bakery|bread|puff|pastry/, 'puff'], [/biryani|pulao|rice/, 'biryani'], [/mutton|goat/, 'biryani-mutton'],
    [/chicken|fried|wings/, 'fried-chicken'], [/burger|sandwich/, 'burger'], [/pizza/, 'pizza'],
    [/dosa|tiffin|idli|breakfast|south/, 'dosa'], [/kebab|tandoor|grill|bbq/, 'kebab'], [/ice ?cream|dessert|shake/, 'ice-cream'],
    [/sweet|mithai|cake/, 'sweet'], [/chai|tea|coffee|beverage|drink|juice/, 'chai'], [/cola|cold|soft/, 'cola'],
    [/fries|snack|chaat|starter/, 'fries'], [/meal|north|veg/, 'pesarattu']
  ];
  const found = match.find(([pattern]) => pattern.test(n));
  return found ? sample(found[1]) : null;
}

export function CategoryTiles({ tiles, active, onPick }: { tiles: Tile[]; active?: string; onPick: (key?: string) => void }) {
  if (!tiles.length) return null;
  const all: Tile = { key: '', name: 'All' };
  return (
    <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 py-1 sm:mx-0 sm:gap-5 sm:px-0">
      {[all, ...tiles].map((tile) => {
        const on = (active ?? '') === tile.key;
        return (
          <button key={tile.key || 'all'} type="button" aria-pressed={on} onClick={() => onPick(tile.key && !on ? tile.key : undefined)} className="group flex w-[4.5rem] shrink-0 flex-col items-center gap-2 sm:w-24">
            <span
              className={cn(
                'relative grid size-[4.5rem] place-items-center overflow-hidden rounded-[20px] bg-brand-500/10 text-xl font-bold text-brand-600 ring-2 transition-transform group-hover:-translate-y-0.5 group-active:scale-95 sm:size-24 sm:rounded-[26px]',
                on ? 'ring-brand-500' : 'ring-transparent'
              )}
            >
              {tile.photo ? <Image src={tile.photo} alt="" fill sizes="96px" className="object-cover" /> : tile.key ? tile.name.charAt(0).toUpperCase() : <StoreIcon className="size-7" />}
            </span>
            <span className={cn('w-full truncate text-center text-xs font-semibold sm:text-sm', on ? 'text-brand-600' : 'text-[var(--text)]')}>{tile.name}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The tiles on the real marketplace: picking one filters by putting ?category= in the address. */
export function CategoryTilesNav({ categories, active, thumbs }: { categories: NearbyCategory[]; active?: string; thumbs?: Record<string, string> }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [, startTransition] = useTransition();
  const tiles = categories.map((c) => ({ key: c.category_key, name: c.name, photo: thumbs ? thumbs[c.category_key] : foodCategoryPhoto(c.name) }));

  return (
    <CategoryTiles
      tiles={tiles}
      active={active}
      onPick={(key) => {
        const next = new URLSearchParams(params.toString());
        if (key) next.set('category', key);
        else next.delete('category');
        startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false, transitionTypes: ['nav-filter'] }));
      }}
    />
  );
}

// ---------------------------------------------------------------- section heading

export function SectionHead({ title, note, action }: { title: string; note?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-500/10 text-brand-600">
        <StoreIcon className="size-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="truncate font-display text-[1.35rem] leading-tight font-bold tracking-[-0.015em] sm:text-2xl">{title}</h2>
        {note && <p className="truncate text-xs font-semibold text-[var(--text-muted)]">{note}</p>}
      </div>
      {action}
    </div>
  );
}

export const seeAllClass = 'inline-flex h-11 shrink-0 items-center gap-1 px-1 text-sm font-bold text-brand-600 hover:underline';

// ---------------------------------------------------------------- restaurant cards

type CardProps = {
  name: string;
  image?: string | null;
  meta: string;
  rating?: number | null;
  delivery?: string;
  freeDelivery?: boolean;
  closedNote?: string | null;
  href?: string;
  onClick?: () => void;
};

export function RestaurantCard({ name, image, meta, rating, delivery, freeDelivery, closedNote, href, onClick }: CardProps) {
  const body = (
    <>
      <span className="relative block aspect-[16/9] w-full overflow-hidden bg-[var(--tile)]">
        {image ? (
          <Image src={image} alt="" fill sizes="(max-width: 640px) 70vw, 340px" className={cn('object-cover transition-transform duration-500 group-hover:scale-105', closedNote && 'grayscale')} />
        ) : (
          <NoPhoto name={name} />
        )}
        {rating ? (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-ink-900/75 px-2.5 py-1 text-xs font-bold text-white">
            <StarIcon className="size-3.5 text-saffron-500" />
            {rating.toFixed(1)}
          </span>
        ) : null}
        {closedNote && <span className="absolute bottom-3 left-3 rounded-full bg-ink-900/85 px-2.5 py-1 text-[0.7rem] font-bold text-white">{closedNote}</span>}
      </span>
      <span className="flex flex-col gap-1.5 p-3.5 text-left">
        <strong className="truncate text-base font-bold">{name}</strong>
        <span className="flex items-center gap-2 text-[0.8rem] font-medium text-[var(--text-muted)]">
          <ClockIcon className="size-3.5 shrink-0" />
          <span className="truncate">{meta}</span>
          {delivery && (
            <span className={cn('ml-auto shrink-0 rounded-full px-2.5 py-1 text-[0.7rem] font-bold', freeDelivery ? 'bg-success/15 text-success' : 'bg-[var(--tile)] text-[var(--text-muted)]')}>
              {delivery}
            </span>
          )}
        </span>
      </span>
    </>
  );
  const cls = 'group flex w-full flex-col overflow-hidden rounded-[20px] bg-[var(--surface)] shadow-sm ring-1 ring-[var(--line)] transition-[transform,box-shadow] hover:-translate-y-1 hover:ring-brand-500 active:scale-[0.98]';
  return href ? (
    <Link href={href} transitionTypes={['nav-forward']} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

export function shopCardProps(shop: NearbySeller): CardProps {
  const minutes = deliveryMinutes(shop.distance_km, shop.eta_minutes);
  const fee = Number(shop.delivery_fee) || 0;
  const opens = opensAt(shop.open_time, shop.close_time);
  return {
    name: shop.shop_name,
    image: shop.banner_url || shop.photo_url,
    rating: Number(shop.rating) > 0 ? Number(shop.rating) : null,
    meta: `${Math.max(5, minutes - 5)}–${minutes + 5} min`,
    // "Free Delivery" only when the shop really charges nothing.
    delivery: fee <= 0 ? 'Free Delivery' : `${formatRupees(fee)} delivery`,
    freeDelivery: fee <= 0,
    closedNote: shop.business_open ? null : opens ? `Closed · ${opens}` : 'Closed',
    href: `/shop/${shop.id}`
  };
}

/** Cards in a sideways row, with "See all" turning them into a grid. */
export function CardRow({ title, note, cards }: { title: string; note?: string; cards: CardProps[] }) {
  const [all, setAll] = useState(false);
  return (
    <section id="restaurants" className="grid scroll-mt-28 gap-4">
      <SectionHead
        title={title}
        note={note}
        action={
          <button type="button" onClick={() => setAll((v) => !v)} className={seeAllClass}>
            {all ? 'Less' : 'See all'} <span aria-hidden>→</span>
          </button>
        }
      />
      <ul className={cn(all ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' : 'no-scrollbar -mx-4 -my-2 flex snap-x gap-3 overflow-x-auto px-4 py-2 sm:mx-0 sm:gap-4 sm:px-1')}>
        {cards.map((card) => (
          <li key={card.href ?? card.name} className={cn('flex', all ? '' : 'w-[16rem] shrink-0 snap-start sm:w-[19rem]')}>
            <RestaurantCard {...card} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Real shops, open ones first, as the page sorted them. */
export function ShopRow({ title, note, shops }: { title: string; note?: string; shops: NearbySeller[] }) {
  return <CardRow title={title} note={note} cards={shops.map(shopCardProps)} />;
}
