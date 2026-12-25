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
 * (the same one the Android app shows). Dishes can be put in a cart; placing the order asks to turn location on,
 * since only a real shop in range can take it. These sample picks stay on this page: they are never sent anywhere
 * and never mix with the real cart.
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

const ALL_DISHES = [...DISHES.food, ...DISHES.items];
const BASKET_KEY = 'localty.sampleCart';

/** The sample picks, kept for this tab so switching Food / Items or reloading does not lose them. */
function useSampleCart() {
  const [basket, setBasket] = useState<Record<string, number>>({});
  useEffect(() => {
    try {
      setBasket(JSON.parse(sessionStorage.getItem(BASKET_KEY) ?? '{}') as Record<string, number>);
    } catch {
      // No storage (private window): the cart simply starts empty.
    }
  }, []);
  const change = (name: string, by: number) =>
    setBasket((current) => {
      const next = { ...current, [name]: Math.max(0, Math.min(20, (current[name] ?? 0) + by)) };
      if (!next[name]) delete next[name];
      try {
        sessionStorage.setItem(BASKET_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  const lines = ALL_DISHES.filter((d) => basket[d.name]).map((d) => ({ ...d, quantity: basket[d.name]! }));
  return {
    basket,
    change,
    lines,
    count: lines.reduce((n, line) => n + line.quantity, 0),
    total: lines.reduce((n, line) => n + line.quantity * line.price, 0)
  };
}

function Stepper({ name, quantity, change }: { name: string; quantity: number; change: (name: string, by: number) => void }) {
  return (
    <div className="flex h-11 w-full items-center justify-between rounded-full bg-brand-500 text-white">
      <button type="button" aria-label={`Remove one ${name}`} onClick={() => change(name, -1)} className="grid size-11 place-items-center rounded-full text-xl font-bold hover:bg-white/20 active:scale-90">
        −
      </button>
      <span className="text-sm font-bold tabular-nums" aria-live="polite">{quantity}</span>
      <button type="button" aria-label={`Add one ${name}`} onClick={() => change(name, 1)} className="grid size-11 place-items-center rounded-full text-xl font-bold hover:bg-white/20 active:scale-90">
        +
      </button>
    </div>
  );
}

export function Showcase({ mode }: { mode: Mode }) {
  const { location, locating, error, useCurrentLocation: requestLocation } = useLocation();
  const [category, setCategory] = useState<string | undefined>();
  const [tried, setTried] = useState(false);
  // Which sheet is open: the cart, the question after tapping a shop or photo, or the one after "Place order".
  const [sheet, setSheet] = useState<'cart' | 'location' | 'order' | null>(null);
  const cart = useSampleCart();
  const food = mode === 'food';
  const ask = () => setSheet('location');
  const dishes = category ? DISHES[mode].filter((d) => d.category === category) : DISHES[mode];

  useEffect(() => setCategory(undefined), [mode]);
  useEffect(() => {
    if (!sheet) return;
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setSheet(null);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [sheet]);

  return (
    <div className="flex min-w-0 flex-col gap-5 sm:gap-7">
      <SearchAndMode mode={mode} />

      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-brand-500/10 px-4 py-3">
        <PinIcon className="size-5 shrink-0 text-brand-600" />
        <p className="min-w-0 flex-1 text-sm font-semibold leading-snug">Sample menu. Turn on location for shops near you.</p>
        <Button size="sm" variant="primary" loading={locating} onClick={() => { setTried(true); void requestLocation(); }}>
          Turn on
        </Button>
        {/* How to unblock appears only after a tap, so a first visit sees one short line. */}
        {tried && error && <p role="alert" className="w-full text-xs leading-relaxed text-[var(--text-muted)]">{error}</p>}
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
                <p className="mt-auto font-display text-lg font-bold tracking-[-0.01em]">{formatRupees(d.price)}</p>
                {cart.basket[d.name] ? (
                  <Stepper name={d.name} quantity={cart.basket[d.name]!} change={cart.change} />
                ) : (
                  <button type="button" onClick={() => cart.change(d.name, 1)} className="h-11 rounded-full bg-brand-500 text-[0.8rem] font-bold tracking-wide text-white transition-transform hover:bg-brand-600 active:scale-95">
                    ADD TO CART
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Room so the cart bar never covers the last row. */}
      {cart.count > 0 && <div aria-hidden className="h-16" />}

      {cart.count > 0 && !sheet && !location && (
        <div className="fixed inset-x-0 bottom-[5.5rem] z-40 px-4 md:bottom-6">
          <button
            type="button"
            onClick={() => setSheet('cart')}
            className="animate-rise mx-auto flex h-14 w-full max-w-md items-center justify-between gap-3 rounded-full bg-ink-900 px-6 text-sm font-bold text-white shadow-[0_16px_38px_rgb(28_22_20/0.35)]"
          >
            <span>
              {cart.count} {cart.count === 1 ? 'item' : 'items'} · {formatRupees(cart.total)}
            </span>
            <span className="text-[#ff8a3d]">View cart →</span>
          </button>
        </div>
      )}

      {sheet && !location && (
        <div className="fixed inset-0 z-50 grid grid-cols-1 place-items-end bg-ink-900/50 sm:place-items-center" onClick={() => setSheet(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="sheet-title" className="animate-rise grid max-h-[85dvh] w-full max-w-md grid-cols-1 gap-3 overflow-y-auto rounded-t-[28px] bg-[var(--surface)] p-6 sm:rounded-[28px]" onClick={(e) => e.stopPropagation()}>
            {sheet === 'cart' ? (
              <>
                <h2 id="sheet-title" className="font-display text-xl font-bold tracking-[-0.015em]">Your cart</h2>
                {cart.lines.length === 0 && <p className="text-sm text-[var(--text-muted)]">Your cart is empty.</p>}
                <ul className="grid grid-cols-1 gap-3">
                  {cart.lines.map((line) => (
                    <li key={line.name} className="flex items-center gap-3">
                      <span className="relative size-12 shrink-0 overflow-hidden rounded-[14px] bg-[var(--tile)]">
                        <Image src={line.photo} alt="" fill sizes="48px" className="object-cover" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{line.name}</span>
                        <span className="block text-sm font-bold">{formatRupees(line.price * line.quantity)}</span>
                      </span>
                      <span className="w-32 shrink-0">
                        <Stepper name={line.name} quantity={line.quantity} change={cart.change} />
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="flex justify-between border-t border-[var(--line)] pt-3 text-base font-bold">
                  <span>Total</span>
                  <span>{formatRupees(cart.total)}</span>
                </p>
                <Button size="lg" variant="primary" fullWidth disabled={cart.count === 0} onClick={() => setSheet('order')}>
                  Place order
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSheet(null)}>
                  Add more
                </Button>
              </>
            ) : (
              <div className="grid gap-3 text-center">
                <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-500/10 text-brand-600">
                  <PinIcon className="size-7" />
                </span>
                <h2 id="sheet-title" className="font-display text-xl font-bold tracking-[-0.015em]">
                  {sheet === 'order' ? 'Turn on location to place your order' : 'Turn on location to order'}
                </h2>
                <p className="text-sm text-[var(--text-muted)]">
                  {sheet === 'order'
                    ? 'We need your location to find shops that deliver to you. We then show the real shops near you, and you pick your order from their menus.'
                    : 'We show the shops that deliver to you, so you only see food that can reach you.'}
                </p>
                {tried && error && <p role="alert" className="text-xs leading-relaxed text-[var(--text-muted)]">{error}</p>}
                <Button size="lg" variant="primary" fullWidth loading={locating} onClick={() => { setTried(true); void requestLocation(); }}>
                  Turn on location
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSheet(sheet === 'order' ? 'cart' : null)}>
                  Not now
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
