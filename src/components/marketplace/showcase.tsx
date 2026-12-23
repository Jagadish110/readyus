'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useLocation } from '@/lib/state/location';
import { Button } from '@/components/ui/button';
import { PinIcon } from '@/components/shell/icons';
import { CategoryTiles, HeroCarousel, SearchAndMode, SectionHead, seeAllClass, type Mode } from './home-design';

/**
 * What a visitor sees before location is on (the same as the Android app). Nothing on it is made up: no shop
 * names, prices or ratings, only categories and dish photos, and a prompt to turn on location. Every shop, price
 * and rating comes from the real shops in range, which replace this page as soon as location is on.
 */

const photo = (name: string) => `/food/sample/${name}.jpg`;

type Dish = { name: string; category: string; photo: string };

const CATEGORIES: Record<Mode, Array<{ key: string; name: string; photo: string }>> = {
  food: [
    ['biryani', 'Biryani', 'biryani'], ['chicken', 'Chicken', 'fried-chicken'], ['burgers', 'Burgers', 'burger'],
    ['pizza', 'Pizza', 'pizza'], ['tiffins', 'Tiffins', 'dosa'], ['cold', 'Cold drinks', 'cola'],
    ['kebabs', 'Kebabs', 'kebab'], ['icecream', 'Ice cream', 'ice-cream'], ['sweets', 'Sweets', 'sweet'], ['drinks', 'Chai', 'chai']
  ].map(([key, name, p]) => ({ key: key!, name: name!, photo: photo(p!) })),
  items: [
    ['veggies', 'Vegetables', 'tomatoes'], ['dairy', 'Milk & eggs', 'milk'], ['staples', 'Rice & atta', 'rice'],
    ['bakery', 'Bread', 'bread'], ['care', 'Personal care', 'soap']
  ].map(([key, name, p]) => ({ key: key!, name: name!, photo: photo(p!) }))
};

const dish = (name: string, category: string, p: string): Dish => ({ name, category, photo: photo(p) });
const DISHES: Record<Mode, Dish[]> = {
  food: [
    dish('Crispy Fried Chicken (4 pcs)', 'chicken', 'fried-chicken'),
    dish('Chicken Dum Biryani', 'biryani', 'biryani-chicken'),
    dish('Chicken Burger Meal', 'burgers', 'burger'),
    dish('Cheese Pizza', 'pizza', 'pizza'),
    dish('Salted French Fries', 'burgers', 'fries'),
    dish('Chilled Cola (500 ml)', 'cold', 'cola'),
    dish('Masala Dosa', 'tiffins', 'dosa'),
    dish('Ice Cream Cone', 'icecream', 'ice-cream'),
    dish('Seekh Kebab', 'kebabs', 'kebab'),
    dish('Mutton Curry', 'biryani', 'biryani-mutton'),
    dish('Idli Sambar (3 pcs)', 'tiffins', 'idli'),
    dish('Veg Pulao', 'biryani', 'biryani-veg'),
    dish('Veg Meals Plate', 'tiffins', 'pesarattu'),
    dish('Gulab Jamun (4 pcs)', 'sweets', 'meetha'),
    dish('Irani Chai', 'drinks', 'chai')
  ],
  items: [
    dish('Fresh tomatoes · 1 kg', 'veggies', 'tomatoes'),
    dish('Onions · 1 kg', 'veggies', 'onions'),
    dish('Toned milk · 1 litre', 'dairy', 'milk'),
    dish('Farm eggs · 12 pcs', 'dairy', 'eggs'),
    dish('Sona masoori rice · 5 kg', 'staples', 'rice'),
    dish('Whole wheat atta · 5 kg', 'staples', 'atta'),
    dish('Toor dal · 1 kg', 'staples', 'dal'),
    dish('Sugar · 1 kg', 'staples', 'sugar'),
    dish('Sunflower oil · 1 litre', 'staples', 'oil'),
    dish('Fresh bread loaf · 400 g', 'bakery', 'bread'),
    dish('Bath soap · 4 × 100 g', 'care', 'soap'),
    dish('Toothpaste · 150 g', 'care', 'toothpaste')
  ]
};

export function Showcase({ mode }: { mode: Mode }) {
  const { location, locating, error, useCurrentLocation: requestLocation } = useLocation();
  const [category, setCategory] = useState<string | undefined>();
  const [asking, setAsking] = useState(false);
  const food = mode === 'food';
  const ask = () => setAsking(true);
  const dishes = category ? DISHES[mode].filter((d) => d.category === category) : DISHES[mode];

  useEffect(() => setCategory(undefined), [mode]);
  useEffect(() => {
    if (!asking) return;
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setAsking(false);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [asking]);

  return (
    <div className="flex min-w-0 flex-col gap-5 sm:gap-7">
      <SearchAndMode mode={mode} />

      <HeroCarousel mode={mode} onAction={ask} />
      <CategoryTiles tiles={CATEGORIES[mode]} active={category} onPick={setCategory} />

      {!category && (
        <section className="flex flex-wrap items-center gap-4 rounded-[20px] bg-[var(--surface)] p-5 shadow-sm ring-1 ring-[var(--line)]">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-500/10 text-brand-600">
            <PinIcon className="size-6" />
          </span>
          <div className="min-w-[13rem] flex-1">
            <h2 className="font-display text-lg font-extrabold tracking-[-0.02em]">{food ? 'Restaurants near you' : 'Stores near you'}</h2>
            <p className="text-sm text-[var(--text-muted)]">
              {food ? 'Turn on location to see the kitchens that deliver to you, with their prices and ratings.' : 'Turn on location to see the shops that deliver to you, with their prices.'}
            </p>
            {error && <p role="alert" className="mt-1 text-sm font-semibold text-danger">{error}</p>}
          </div>
          <div className="w-full sm:w-auto">
            <Button size="md" variant="primary" fullWidth loading={locating} onClick={() => void requestLocation()}>
              <PinIcon className="size-4" /> Use my location
            </Button>
          </div>
        </section>
      )}

      <section className="grid gap-4">
        <SectionHead
          title={category ? (CATEGORIES[mode].find((c) => c.key === category)?.name ?? 'Menu') : food ? 'Popular dishes' : 'Daily essentials'}
          action={
            category ? (
              <button type="button" onClick={() => setCategory(undefined)} className={seeAllClass}>
                Clear
              </button>
            ) : undefined
          }
        />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {dishes.map((d) => (
            <li key={d.name} className="flex flex-col overflow-hidden rounded-[20px] bg-[var(--surface)] shadow-sm ring-1 ring-[var(--line)]">
              <button type="button" onClick={ask} aria-label={`See ${d.name} near you`} className="relative block aspect-[4/3] w-full bg-[var(--tile)]">
                <Image src={d.photo} alt="" fill sizes="(max-width: 640px) 46vw, 270px" className="object-cover" />
              </button>
              <div className="flex flex-1 flex-col gap-2 p-3">
                <h3 className="line-clamp-2 text-[0.95rem] leading-snug font-semibold">{d.name}</h3>
                <p className="mt-auto text-xs font-medium text-[var(--text-muted)]">See prices near you</p>
                <button type="button" onClick={ask} className="h-11 rounded-full bg-brand-500/10 text-[0.8rem] font-bold tracking-wide text-brand-600 transition-transform hover:bg-brand-500/15 active:scale-95">
                  FIND NEAR ME
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {asking && !location && (
        <div className="fixed inset-0 z-50 grid grid-cols-1 place-items-end bg-ink-900/50 sm:place-items-center" onClick={() => setAsking(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="sheet-title" className="animate-rise grid w-full max-w-md grid-cols-1 gap-3 rounded-t-[28px] bg-[var(--surface)] p-6 text-center sm:rounded-[28px]" onClick={(e) => e.stopPropagation()}>
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-500/10 text-brand-600">
              <PinIcon className="size-7" />
            </span>
            <h2 id="sheet-title" className="font-display text-xl font-extrabold tracking-[-0.03em]">Turn on location to order</h2>
            <p className="text-sm text-[var(--text-muted)]">We show the shops that deliver to you, with their own prices, so you only see food that can reach you.</p>
            {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
            <Button size="lg" variant="primary" fullWidth loading={locating} onClick={() => void requestLocation()}>
              Turn on location
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>
              Not now
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
