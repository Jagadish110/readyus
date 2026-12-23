import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { CartPill } from '@/components/location-bits';
import { Showcase } from '@/components/showcase';
import { useTabBarSpace } from '@/components/mode-tabs';
import { CategoryTiles, HeroCarousel, FloatingTop, MenuGrid, RestaurantCard, HomeTop, SectionHeader, type Mode, type Slide, type Tile } from '@/components/home-design';
import { foodCategoryPhoto, ProductTile } from '@/components/product-tile';
import { Button, Notice } from '@/components/ui';
import { getCategories, getProducts, getSellers } from '@/lib/catalogue';
import { deliveryMinutes, foodCategoryRail, opensAt } from '@/lib/format';
import { useLocation, usePlace } from '@/lib/location';
import type { NearbySeller } from '@/lib/types';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

const FOOD_SLIDES: Slide[] = [
  { tag: 'Craving something?', title: 'Delicious food', highlight: 'near you!', body: 'Explore top restaurants & order your favourite dishes', cta: 'Explore restaurants', image: require('../../../assets/food/biryani-chicken.jpg') },
  { tag: 'Zero commission', title: 'Counter prices,', highlight: 'no mark-up', body: 'No platform fee. Pay what the shop charges.', cta: 'See restaurants', image: require('../../../assets/food/dosa.jpg') },
  { tag: 'Pay on delivery', title: 'Order now,', highlight: 'pay in cash', body: 'Pay the rider when your food arrives.', cta: 'Explore restaurants', image: require('../../../assets/food/kebab.jpg') },
];

const ITEM_SLIDES: Slide[] = [
  { tag: 'Daily essentials', title: 'Groceries from', highlight: 'your kirana', body: 'Milk, rice, dal and more from shops nearby', cta: 'Explore stores', image: require('../../../assets/food/kirana.jpg') },
  { tag: 'Zero commission', title: 'Shop prices,', highlight: 'no mark-up', body: 'No platform fee on your order.', cta: 'See stores', image: require('../../../assets/grocery/rice.jpg') },
  { tag: 'Pay on delivery', title: 'Order now,', highlight: 'pay in cash', body: 'Pay when your items arrive.', cta: 'Explore stores', image: require('../../../assets/grocery/tomatoes.jpg') },
];

/** How a shop's delivery reads on its card: "Free Delivery" only when the shop really charges nothing. */
function deliveryLabel(shop: NearbySeller) {
  const fee = Number(shop.delivery_fee) || 0;
  if (fee <= 0) return { text: 'Free Delivery', free: true };
  return { text: `₹${fee} delivery`, free: false };
}

function ShopCardItem({ shop, full }: { shop: NearbySeller; full?: boolean }) {
  const minutes = deliveryMinutes(shop.distance_km, shop.eta_minutes);
  const delivery = deliveryLabel(shop);
  const opens = opensAt(shop.open_time, shop.close_time);
  const closedNote = shop.business_open ? null : opens ? `Closed · ${opens}` : 'Closed';
  return (
    <RestaurantCard
      name={shop.shop_name}
      image={shop.banner_url || shop.photo_url}
      rating={Number(shop.rating) > 0 ? Number(shop.rating) : null}
      meta={`${Math.max(5, minutes - 5)}–${minutes + 5} min`}
      delivery={delivery.text}
      freeDelivery={delivery.free}
      closedNote={closedNote}
      width={full ? null : 236}
      onPress={() => router.push({ pathname: '/shop/[id]', params: { id: shop.id } })}
    />
  );
}

/**
 * Customer Home: location, search with Food / Items, a hero carousel, category tiles, top restaurants (open first)
 * and a grid of popular dishes from shops in range. "See all" lists every restaurant top to bottom; a category tile
 * shows just its dishes. Guests see the same design with the sample menu until location is on.
 */
export default function Home() {
  const { location } = useLocation();
  const space = useTabBarSpace();
  // Height of the pinned top bar, so the page starts just below it (a guess until it is measured).
  const [topHeight, setTopHeight] = useState(80);
  const place = usePlace();
  const [mode, setMode] = useState<Mode>('food');
  const [category, setCategory] = useState<string | undefined>();
  const [allShops, setAllShops] = useState(false);
  const [allDishes, setAllDishes] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const shopsY = useRef(0);

  const { data, error, loading, refreshing, refresh, retry } = useLoad(
    place
      ? async () => {
          const query = { ...place };
          const [shops, products, categories] = await Promise.all([
            getSellers(query, { mode }),
            getProducts(query, { mode, category, limit: 200 }),
            getCategories(query, mode),
          ]);
          return { shops, products, categories };
        }
      : null,
    [place?.lat, place?.lng, place?.radiusKm, mode, category]
  );

  const food = mode === 'food';
  const shops = useMemo(
    () =>
      [...(data?.shops ?? [])].sort(
        (a, b) => Number(b.business_open) - Number(a.business_open) || Number(b.rating) - Number(a.rating) || a.distance_km - b.distance_km
      ),
    [data?.shops]
  );
  // Dishes from open shops first, so the top of the grid can be ordered now.
  const products = useMemo(
    () => [...(data?.products ?? [])].sort((a, b) => Number(b.business_open) - Number(a.business_open)),
    [data?.products]
  );

  // A grocery category has no picture of its own: use a photo of something shops actually list in it.
  const thumbs = useRef<Record<string, string>>({});
  if (!food) {
    for (const p of data?.products ?? []) {
      if (p.images?.[0] && !thumbs.current[p.category_key]) thumbs.current[p.category_key] = p.images[0];
    }
  }
  const rail = food ? foodCategoryRail(data?.categories ?? []) : data?.categories ?? [];
  const tiles: Tile[] = rail.map((c) => ({
    key: c.category_key,
    name: c.name,
    photo: food ? foodCategoryPhoto(c.name) : thumbs.current[c.category_key] ?? null,
    icon: food ? 'restaurant-outline' : 'basket-outline',
  }));
  const categoryName = rail.find((c) => c.category_key === category)?.name;
  const openCount = shops.filter((s) => s.business_open).length;
  const noun = food ? 'restaurants' : 'stores';

  // No location yet: the same design with the sample menu. With a location, everyone (guests too) sees real shops.
  if (!location) return <Showcase />;

  function switchMode(next: Mode) {
    setMode(next);
    setCategory(undefined);
    setAllShops(false);
    setAllDishes(false);
  }

  const showShops = () => {
    setCategory(undefined);
    setAllShops(true);
    setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, shopsY.current - topHeight - 8), animated: true }), 50);
  };

  const dishes = allDishes || category ? products : products.slice(0, 12);

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={{ paddingTop: topHeight + 16, paddingBottom: space + 84, gap: 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.brand} colors={[color.brand]} progressViewOffset={topHeight} />}
      >
        <HeroCarousel slides={food ? FOOD_SLIDES : ITEM_SLIDES} onAction={showShops} />

        {tiles.length > 0 ? <CategoryTiles tiles={tiles} active={category ?? null} onPick={(key) => setCategory(key ?? undefined)} /> : null}

        {error ? (
          <View style={{ paddingHorizontal: 16, gap: 10 }}>
            <Notice tone="error">{error}</Notice>
            <Button label="Try again" tone="outline" onPress={retry} />
          </View>
        ) : null}

        {loading && !data ? (
          <View style={{ padding: 40 }}>
            <ActivityIndicator color={color.brand} />
          </View>
        ) : null}

        {data && shops.length === 0 && !category ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No {noun} near you yet</Text>
            <Text style={styles.muted}>
              There are no {noun} on Localty within {location.radiusKm} km right now. Try a wider radius from the location bar, or check back soon.
            </Text>
          </View>
        ) : null}

        {!category && shops.length > 0 ? (
          <View style={{ gap: 12 }} onLayout={(e) => (shopsY.current = e.nativeEvent.layout.y)}>
            <SectionHeader
              icon="storefront"
              title={allShops ? `All ${noun}` : food ? 'Top Restaurants' : 'Top Stores'}
              onSeeAll={() => setAllShops((v) => !v)}
              seeAllLabel={allShops ? 'Less' : 'See all'}
            />
            {allShops ? (
              <View style={{ paddingHorizontal: 16, gap: 12 }}>
                <Text style={styles.muted2}>{openCount > 0 ? `${openCount} open now · ${shops.length} nearby` : `${shops.length} nearby, all closed right now`}</Text>
                {shops.map((shop) => (
                  <ShopCardItem key={shop.id} shop={shop} full />
                ))}
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
                {shops.slice(0, 12).map((shop) => (
                  <ShopCardItem key={shop.id} shop={shop} />
                ))}
              </ScrollView>
            )}
          </View>
        ) : null}

        {data && !loading && !allShops && (products.length > 0 || category) ? (
          <View style={{ gap: 12 }}>
            <SectionHeader
              icon={category ? 'pricetag' : 'flame'}
              title={category ? categoryName ?? 'Menu' : food ? 'Popular Menu Items' : 'Popular Items'}
              onSeeAll={category ? () => setCategory(undefined) : products.length > 12 ? () => setAllDishes((v) => !v) : undefined}
              seeAllLabel={category ? 'Clear' : allDishes ? 'Less' : 'See all'}
            />
            {products.length > 0 ? (
              <MenuGrid>
                {dishes.map((product) => (
                  <ProductTile key={product.id} product={product} />
                ))}
              </MenuGrid>
            ) : (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>Nothing in {categoryName ?? 'this category'} nearby</Text>
                <Text style={styles.muted}>Try another category, or see everything these {noun} have.</Text>
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>

      {/* Pinned over the page: the dishes show through as they scroll underneath. */}
      <FloatingTop onHeight={setTopHeight}>
        <HomeTop place={location.label} onLocation={() => router.push('/location')} mode={mode} onMode={switchMode} />
      </FloatingTop>
      <CartPill bottom={space + 6} />
    </View>
  );
}

const styles = StyleSheet.create({
  muted: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.muted, textAlign: 'center' },
  muted2: { fontFamily: font.semibold, fontSize: 13, color: color.muted },
  emptyBox: { marginHorizontal: 16, padding: 24, gap: 8, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  emptyTitle: { fontFamily: font.display, fontSize: 19, letterSpacing: -0.5, color: color.text, textAlign: 'center' },
});
