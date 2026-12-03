'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useLocation } from '@/lib/state/location';
import { formatRupees } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { PinIcon } from '@/components/shell/icons';
import { CardRow, CategoryTiles, HeroCarousel, SearchAndMode, SectionHead, seeAllClass, type Mode } from './home-design';

/**
 * What a visitor sees before location is on: the same page as the real marketplace, filled with a sample menu
 * (the same one the Android app shows). No ratings and no delivery promises, and nothing can be ordered: choosing
 * anything asks for location, and the real shops in range replace this.
 */

const photo = (name: string) => `/food/sample/${name}.jpg`;

type Dish = { name: string; from: string; price: number; category: string; photo: string };
type Shop = { name: string; kind: string; photo: string };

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

const shop = (name: string, kind: string, p: string): Shop => ({ name, kind, photo: photo(p) });
const SHOPS: Record<Mode, Shop[]> = {
  food: [
    shop('Crunchy Coop', 'Fried chicken · Fries', 'fried-chicken'), shop('Saffron Handi', 'Biryani · Kebabs', 'biryani'),
    shop('Bun Republic', 'Burgers · Combos', 'burger'), shop('Cheesy Crust Co.', 'Pizza · Sides', 'pizza'),
    shop('Ghee Roast Corner', 'South Indian · Breakfast', 'dosa'), shop('Frosty Spoon', 'Ice cream · Cold drinks', 'ice-cream'),
    shop('Green Plate Meals', 'Meals · Curries', 'pesarattu'), shop('Mithai Mahal', 'Sweets · Snacks', 'sweet')
  ],
  items: [
    shop('Daily Basket', 'Groceries · Staples', 'kirana'), shop('Green Leaf Veggies', 'Vegetables · Fruits', 'onions'),
    shop('Morning Dairy', 'Milk · Eggs · Curd', 'eggs'), shop('Annapurna Kirana', 'Rice · Atta · Dal', 'dal'),
    shop('Fresh Bake House', 'Bread · Buns', 'bread'), shop('Sri Sai Super Mart', 'Daily needs', 'atta')
  ]
};

const dish = (name: string, from: string, price: number, category: string, p: string): Dish => ({ name, from, price, category, photo: photo(p) });
const DISHES: Record<Mode, Dish[]> = {
  food: [
    dish('Crispy Fried Chicken (4 pcs)', 'Crunchy Coop', 249, 'chicken', 'fried-chicken'),
    dish('Chicken Dum Biryani', 'Saffron Handi', 220, 'biryani', 'biryani-chicken'),
    dish('Chicken Burger Meal', 'Bun Republic', 179, 'burgers', 'burger'),
    dish('Cheese Pizza', 'Cheesy Crust Co.', 199, 'pizza', 'pizza'),
    dish('Salted French Fries', 'Crunchy Coop', 99, 'burgers', 'fries'),
    dish('Chilled Cola (500 ml)', 'Frosty Spoon', 40, 'cold', 'cola'),
    dish('Masala Dosa', 'Ghee Roast Corner', 60, 'tiffins', 'dosa'),
    dish('Ice Cream Cone', 'Frosty Spoon', 60, 'icecream', 'ice-cream'),
    dish('Seekh Kebab', 'Saffron Handi', 190, 'kebabs', 'kebab'),
    dish('Mutton Curry', 'Saffron Handi', 280, 'biryani', 'biryani-mutton'),
    dish('Idli Sambar (3 pcs)', 'Ghee Roast Corner', 40, 'tiffins', 'idli'),
    dish('Veg Pulao', 'Green Plate Meals', 140, 'biryani', 'biryani-veg'),
    dish('Veg Meals Plate', 'Green Plate Meals', 120, 'tiffins', 'pesarattu'),
    dish('Gulab Jamun (4 pcs)', 'Mithai Mahal', 80, 'sweets', 'meetha'),
    dish('Irani Chai', 'Ghee Roast Corner', 20, 'drinks', 'chai')
  ],
  items: [
    dish('Fresh tomatoes · 1 kg', 'Green Leaf Veggies', 30, 'veggies', 'tomatoes'),
    dish('Onions · 1 kg', 'Green Leaf Veggies', 35, 'veggies', 'onions'),
    dish('Toned milk · 1 litre', 'Morning Dairy', 58, 'dairy', 'milk'),
    dish('Farm eggs · 12 pcs', 'Morning Dairy', 84, 'dairy', 'eggs'),
    dish('Sona masoori rice · 5 kg', 'Annapurna Kirana', 340, 'staples', 'rice'),
    dish('Whole wheat atta · 5 kg', 'Annapurna Kirana', 245, 'staples', 'atta'),
    dish('Toor dal · 1 kg', 'Annapurna Kirana', 160, 'staples', 'dal'),
    dish('Sugar · 1 kg', 'Daily Basket', 46, 'staples', 'sugar'),
    dish('Sunflower oil · 1 litre', 'Daily Basket', 155, 'staples', 'oil'),
    dish('Fresh bread loaf · 400 g', 'Fresh Bake House', 45, 'bakery', 'bread'),
    dish('Bath soap · 4 × 100 g', 'Sri Sai Super Mart', 120, 'care', 'soap'),
    dish('Toothpaste · 150 g', 'Sri Sai Super Mart', 95, 'care', 'toothpaste')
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

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-brand-500/10 px-4 py-3">
        <p className="text-sm font-semibold">Turn on location to see the real shops near you.</p>
        <Button size="sm" variant="primary" loading={locating} onClick={() => void requestLocation()}>
          <PinIcon className="size-4" /> Use my location
        </Button>
        {error && <p role="alert" className="w-full text-sm font-semibold text-danger">{error}</p>}
      </div>

      <HeroCarousel mode={mode} onAction={ask} />
      <CategoryTiles tiles={CATEGORIES[mode]} active={category} onPick={setCategory} />

      {!category && (
        <CardRow
          title={food ? 'Top Restaurants' : 'Top Stores'}
          cards={SHOPS[mode].map((s) => ({ name: s.name, image: s.photo, meta: s.kind, onClick: ask }))}
        />
      )}

      <section className="grid gap-4">
        <SectionHead
          title={category ? (CATEGORIES[mode].find((c) => c.key === category)?.name ?? 'Menu') : food ? 'Popular Menu Items' : 'Daily Essentials'}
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
              <button type="button" onClick={ask} aria-label={`Photo of ${d.name}`} className="relative block aspect-[4/3] w-full bg-[var(--tile)]">
                <Image src={d.photo} alt="" fill sizes="(max-width: 640px) 46vw, 270px" className="object-cover" />
              </button>
              <div className="flex flex-1 flex-col gap-2 p-3">
                <p className="truncate border-b border-[var(--line)] pb-2 text-xs font-medium text-[var(--text-muted)]">{d.from}</p>
                <h3 className="line-clamp-2 text-[0.95rem] leading-snug font-semibold">{d.name}</h3>
                <p className="mt-auto font-display text-lg font-extrabold tracking-[-0.02em]">{formatRupees(d.price)}</p>
                <button type="button" onClick={ask} className="h-11 rounded-full bg-brand-500 text-[0.8rem] font-bold tracking-wide text-white transition-transform hover:bg-brand-600 active:scale-95">
                  ADD TO CART
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {asking && !location && (
        <div className="fixed inset-0 z-50 grid place-items-end bg-ink-900/50 sm:place-items-center" onClick={() => setAsking(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="ask-location" className="animate-rise grid w-full max-w-md gap-3 rounded-t-[28px] bg-[var(--surface)] p-6 text-center sm:rounded-[28px]" onClick={(e) => e.stopPropagation()}>
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-500/10 text-brand-600">
              <PinIcon className="size-7" />
            </span>
            <h2 id="ask-location" className="font-display text-xl font-extrabold tracking-[-0.03em]">Turn on location to order</h2>
            <p className="text-sm text-[var(--text-muted)]">We show the shops that deliver to you, so you only see food that can reach you.</p>
            {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
            <Button size="lg" variant="primary" fullWidth loading={locating} onClick={() => void requestLocation()}>
              Use my current location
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
