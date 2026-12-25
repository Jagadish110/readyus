import Link from 'next/link';
import type { ListingMode } from '@/lib/database.types';
import { readLocation } from '@/lib/data/location';
import { getNearbyCategories, getNearbyProducts, getNearbySellers, usingFixtures } from '@/lib/data/marketplace';
import { LocationGate } from '@/components/shell/location-gate';
import { DietFilter } from '@/components/marketplace/diet-filter';
import { CategoryTilesNav, HeroCarousel, SearchAndMode, SectionHead, ShopRow } from '@/components/marketplace/home-design';
import { Showcase } from '@/components/marketplace/showcase';
import { ProductCard } from '@/components/marketplace/product-card';
import { foodCategoryRail } from '@/lib/data/food-categories';
import { Reveal } from '@/components/motion/reveal';
import { ButtonLink } from '@/components/ui/button';
import { AppStrip } from '@/components/home/get-app';

const DIET_LABEL: Record<string, string> = { veg: 'Veg', non_veg: 'Non-veg', egg: 'Egg' };

type SearchParams = Promise<{
  mode?: string;
  category?: string;
  diet?: string;
}>;

export default async function BrowsePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const mode: ListingMode = params.mode === 'items' ? 'items' : 'food';
  const category = params.category;
  const diet = mode === 'food' && ['veg', 'non_veg', 'egg'].includes(params.diet ?? '') ? params.diet : undefined;

  // No Suspense placeholder here on purpose: a page that shows a fallback while a page transition runs
  // makes the browser abandon the slide. Like the shop and dish pages, browse arrives complete; a filter
  // change keeps the current results on screen and crossfades to the new ones (see RouteTransition).
  return (
    <>
      <AppStrip className="mb-4" />
      <LocationGate showcase={<Showcase mode={mode} />}>
        <BrowseContent mode={mode} category={category} diet={diet} />
      </LocationGate>
    </>
  );
}

async function BrowseContent({ mode, category, diet }: { mode: ListingMode; category?: string; diet?: string }) {
  const location = await readLocation();

  // The gate renders the picker; this only runs once a pin exists.
  if (!location) return <BrowseSkeleton />;

  const query = {
    lat: location.lat,
    lng: location.lng,
    radiusKm: location.radiusKm,
    mode
  };

  const [shops, allProducts, categories, unfiltered] = await Promise.all([
    getNearbySellers(query),
    // Every dish from every kitchen in range, listed one after another under the kitchens.
    getNearbyProducts({ ...query, category, limit: 200 }),
    getNearbyCategories(query),
    // Grocery chips show a photo of something listed in each category; a filtered list only has one category.
    mode === 'items' && category ? getNearbyProducts({ ...query, limit: 200 }) : null
  ]);

  // A grocery category has no picture of its own: use the first product photo listed in it.
  const thumbs: Record<string, string> = {};
  if (mode === 'items') {
    for (const product of unfiltered ?? allProducts) {
      const photo = product.images?.[0];
      if (photo && !thumbs[product.category_key]) thumbs[product.category_key] = photo;
    }
  }

  // Veg / non-veg is a property of each dish, so it narrows the menu, not the shops.
  const products = diet ? allProducts.filter((product) => product.veg_type === diet) : allProducts;

  // Picking a category or diet means the customer wants a dish, so the shop
  // list steps aside and only matching dishes remain.
  const focused = Boolean(category || diet);
  const nothingNearby = focused ? false : !shops.length && !products.length;

  const food = mode === 'food';
  const thing = (n: number) => (food ? (n === 1 ? 'dish' : 'dishes') : n === 1 ? 'item' : 'items');
  const rail = food ? foodCategoryRail(categories) : categories;
  const openCount = shops.filter((shop) => shop.business_open).length;
  // Open kitchens first; each group stays nearest first, as the server sorted it.
  const shopsOpenFirst = [...shops].sort((a, b) => Number(b.business_open) - Number(a.business_open));
  const filterTitle = [diet && DIET_LABEL[diet], rail.find((entry) => entry.category_key === category)?.name ?? (category && 'Matching items')]
    .filter(Boolean)
    .join(' · ');

  return (
    // A column of flex items, not a grid: a sticky grid item could only stick within its own row.
    <div className="flex min-w-0 flex-col gap-5 sm:gap-7">
      {usingFixtures() && (
        <p className="animate-rise rounded-[18px] bg-warning/12 px-4 py-2.5 text-sm font-medium text-[var(--text)] ring-1 ring-warning/35">
          Showing sample data. Connect a Supabase project to load real shops.
        </p>
      )}

      <SearchAndMode mode={mode} />
      <HeroCarousel mode={mode} targetId="restaurants" />
      <CategoryTilesNav categories={rail} active={category} thumbs={food ? undefined : thumbs} />
      {/* Veg / non-veg / egg sits under the tiles, for food only. */}
      {food && (
        <div className="no-scrollbar -mx-4 -my-2 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0">
          <DietFilter active={diet} />
        </div>
      )}

      {nothingNearby ? (
        <EmptyRadius radiusKm={location.radiusKm} food={food} />
      ) : (
        <>
          {!focused && shops.length > 0 && (
            <ShopRow
              title={food ? 'Top Restaurants' : 'Top Stores'}
              note={openCount > 0 ? `${openCount} open now · ${shops.length} within ${location.radiusKm} km` : `${shops.length} within ${location.radiusKm} km, all closed right now`}
              shops={shopsOpenFirst}
            />
          )}

          {products.length === 0 && !focused && (
            <p className="animate-rise rounded-[18px] bg-[var(--tile)] px-4 py-3 text-sm text-[var(--text-muted)]">
              These shops have not listed any {food ? 'food' : 'items'} for ordering yet. It will appear here as soon as they do.
            </p>
          )}

          {focused && products.length === 0 && (
            <div className="animate-rise mx-auto grid max-w-md justify-items-center gap-3 rounded-[26px] bg-[var(--surface)] p-7 text-center shadow-sm ring-1 ring-[var(--line)]">
              <h2 className="font-display text-lg font-bold tracking-[-0.015em]">Nothing matches that nearby</h2>
              <p className="text-sm text-[var(--text-muted)]">
                Try another filter, or see everything these {food ? 'kitchens are serving' : 'shops have'}.
              </p>
              <ClearFilters mode={mode} />
            </div>
          )}

          {products.length > 0 && (
            <section className="grid grid-cols-1 gap-4">
              <SectionHead
                title={focused ? filterTitle : food ? 'Popular Menu Items' : 'Popular Items'}
                note={`${products.length} ${thing(products.length)}`}
                action={focused ? <ClearFilters mode={mode} /> : undefined}
              />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                {products.map((product, index) => (
                  <Reveal key={product.id} delay={(index % 4) * 55}>
                    <ProductCard product={product} layout="tile" />
                  </Reveal>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function ClearFilters({ mode }: { mode: ListingMode }) {
  return (
    <Link
      href={`/browse?mode=${mode}`}
      scroll={false}
      transitionTypes={['nav-filter']}
      className="inline-flex h-11 shrink-0 items-center rounded-full bg-[var(--leaf-soft)] px-4 text-sm font-bold text-[var(--leaf-ink)] transition-transform active:scale-[0.96]"
    >
      Clear filters
    </Link>
  );
}

function EmptyRadius({ radiusKm, food }: { radiusKm: number; food: boolean }) {
  return (
    <div className="animate-rise mx-auto max-w-md rounded-[30px] bg-[var(--surface)] p-8 text-center shadow-sm ring-1 ring-[var(--line)]">
      <h2 className="font-display text-xl font-bold tracking-[-0.015em]">
        No {food ? 'restaurants' : 'shops'} near you yet
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
        There are no {food ? 'restaurants' : 'shops'} on Localty within {radiusKm} km of your location right now. Try a
        wider radius from the header, or check back soon as more shops join.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2.5">
        <ButtonLink href="/business/apply" variant="leaf-soft">
          Run a shop here? List it
        </ButtonLink>
      </div>
    </div>
  );
}

function BrowseSkeleton() {
  return (
    <div className="grid gap-7">
      <div className="grid gap-3">
        <div className="skeleton h-4 w-40 rounded-full" />
        <div className="skeleton h-9 w-72 rounded-full" />
      </div>
      <div className="skeleton h-12 w-56 rounded-full" />
      <div className="flex gap-2.5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="skeleton h-11 w-24 rounded-full" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="skeleton h-32 rounded-[26px]" />
        ))}
      </div>
    </div>
  );
}
