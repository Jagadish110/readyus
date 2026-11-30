import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CartPill, LocationBar } from '@/components/location-bits';
import { Showcase } from '@/components/showcase';
import { useTabBarSpace } from '@/components/mode-tabs';
import { ProductRow } from '@/components/product-row';
import { ShopCard } from '@/components/shop-card';
import { Button, Notice } from '@/components/ui';
import { getCategories, getProducts, getSellers } from '@/lib/catalogue';
import { foodCategoryRail, mealPrompt } from '@/lib/format';
import { useLocation, usePlace } from '@/lib/location';
import type { ListingMode, NearbyProduct, NearbySeller } from '@/lib/types';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

const DIETS = [
  { key: 'veg', label: 'Veg' },
  { key: 'non_veg', label: 'Non-veg' },
  { key: 'egg', label: 'Egg' },
] as const;

/**
 * Customer Home, like the website's /browse: meal-time headline, Food / Items switch, category rail with
 * a veg filter, open shops first, then every dish nearby.
 */
export default function Home() {
  const { location } = useLocation();
  const space = useTabBarSpace();
  const { width } = useWindowDimensions();
  const place = usePlace();
  const [mode, setMode] = useState<ListingMode>('food');
  const [category, setCategory] = useState<string | undefined>();
  const [diet, setDiet] = useState<string | undefined>();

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
    () => [...(data?.shops ?? [])].sort((a, b) => Number(b.business_open) - Number(a.business_open)),
    [data?.shops]
  );
  const products = useMemo(
    () => (diet && food ? (data?.products ?? []).filter((p) => p.veg_type === diet) : data?.products ?? []),
    [data?.products, diet, food]
  );
  const rail = food ? foodCategoryRail(data?.categories ?? []) : data?.categories ?? [];
  // A grocery category has no picture of its own: use a photo of something shops actually list in it. Kept across
  // filters, since a filtered list only holds one category's products.
  const thumbs = useRef<Record<string, string>>({});
  if (!food) {
    for (const p of data?.products ?? []) {
      if (p.images?.[0] && !thumbs.current[p.category_key]) thumbs.current[p.category_key] = p.images[0];
    }
  }
  const focused = Boolean(category || (food && diet));
  // Food with "All" picked (no category, no diet): every restaurant nearby, top to bottom; tapping one opens its menu.
  const allRestaurants = food && !focused;
  const openCount = shops.filter((s) => s.business_open).length;
  const place2 = food ? 'kitchens' : 'shops';

  // No location yet: show the showcase menu. With a location, everyone (guests too) sees the real shops in range;
  // logging in is asked only at checkout.
  if (!location) return <Showcase />;

  function switchMode(next: ListingMode) {
    setMode(next);
    setCategory(undefined);
    setDiet(undefined);
  }

  const header = (
    <View style={{ gap: 16 }}>
      <View style={styles.hero}>
        {/* Decoration lives in its own clipped layer, so nothing overflows the card and it can never scroll sideways. */}
        <View pointerEvents="none" style={styles.heroArt}>
          <View style={styles.heroGlow} />
        </View>
        <View style={styles.heroTop}>
          <Text style={styles.heroEyebrow}>Within {location.radiusKm} km</Text>
          <View style={styles.switch} accessibilityRole="tablist">
            {(['food', 'items'] as const).map((key) => (
              <Pressable
                key={key}
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === key }}
                onPress={() => switchMode(key)}
                style={[styles.switchTab, mode === key && styles.switchOn]}
              >
                <Text style={[styles.switchText, mode === key && { color: color.leafInk }]}>{key === 'food' ? 'Food' : 'Items'}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <Text style={styles.heroTitle}>{food ? mealPrompt() : 'Everyday essentials'}</Text>
        <Text style={styles.heroStatus}>
          {loading && !data
            ? 'Looking for shops near you…'
            : shops.length === 0
              ? `No ${place2} in range yet`
              : openCount > 0
                ? `${openCount} open now, ${shops.length} nearby`
                : `${shops.length} nearby, all closed right now`}
        </Text>
        <Pressable accessibilityRole="search" onPress={() => router.push('/customer/search')} style={styles.search}>
          <Ionicons name="search" size={18} color={color.muted} />
          <Text style={styles.searchText}>{food ? 'Search biryani, dosa, chai…' : 'Search rice, milk, soap…'}</Text>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
        {food
          ? DIETS.map((d) => {
              const on = diet === d.key;
              return (
                <Pressable
                  key={d.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => setDiet(on ? undefined : d.key)}
                  style={[styles.chip, on && styles.chipOn]}
                >
                  <Text style={[styles.chipText, on && { color: color.white }]}>{d.label}</Text>
                </Pressable>
              );
            })
          : null}
        {food ? <View style={styles.divider} /> : null}
        {food ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: !focused }}
            onPress={() => { setCategory(undefined); setDiet(undefined); }}
            style={[styles.chip, !focused && styles.chipOn]}
          >
            <Text style={[styles.chipText, !focused && { color: color.white }]}>All</Text>
            {shops.length > 0 ? <Text style={[styles.chipCount, !focused && { color: 'rgba(255,255,255,0.8)' }]}>{shops.length}</Text> : null}
          </Pressable>
        ) : null}
        {rail.map((c) => {
          const on = category === c.category_key;
          return (
            <Pressable
              key={c.category_key}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setCategory(on ? undefined : c.category_key)}
              style={[styles.chip, on && styles.chipOn, c.product_count === 0 && !on && { opacity: 0.55 }]}
            >
              {!food ? (
                <View style={styles.chipThumb}>
                  {thumbs.current[c.category_key] ? (
                    <Image source={thumbs.current[c.category_key]} style={StyleSheet.absoluteFill} contentFit="cover" />
                  ) : (
                    <Ionicons name={groceryIcon(c.name)} size={15} color={color.leafInk} />
                  )}
                </View>
              ) : null}
              <Text style={[styles.chipText, on && { color: color.white }]}>{c.name}</Text>
              {c.product_count > 0 ? <Text style={[styles.chipCount, on && { color: 'rgba(255,255,255,0.8)' }]}>{c.product_count}</Text> : null}
            </Pressable>
          );
        })}
      </ScrollView>

      {error ? (
        <View style={{ paddingHorizontal: 16, gap: 10 }}>
          <Notice tone="error">{error}</Notice>
          <Button label="Try again" tone="outline" onPress={retry} />
        </View>
      ) : null}

      {!focused && !food && shops.length > 0 ? (
        <View style={{ gap: 10 }}>
          <View style={styles.sectionHead}>
            <Text style={styles.section}>{food ? 'Kitchens near you' : 'Shops near you'}</Text>
            <Text style={styles.count}>{shops.length} {place2}</Text>
          </View>
          <FlatList
            horizontal
            data={shops}
            keyExtractor={(s) => s.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 6 }}
            renderItem={({ item }) => <ShopCard shop={item} width={shops.length === 1 ? 340 : 290} />}
          />
        </View>
      ) : null}

      {allRestaurants && data && !loading && shops.length > 0 ? (
        <View style={styles.sectionHead}>
          <Text style={styles.section}>Restaurants near you</Text>
          <Text style={styles.count}>{openCount > 0 ? `${openCount} open · ${shops.length} total` : `${shops.length} restaurants`}</Text>
        </View>
      ) : null}

      {!allRestaurants && data && !loading && (products.length > 0 || focused) ? (
        <View style={styles.sectionHead}>
          <Text style={styles.section}>
            {focused ? (rail.find((c) => c.category_key === category)?.name ?? DIETS.find((d) => d.key === diet)?.label ?? 'Matching') : food ? 'On the menu today' : 'In stock near you'}
          </Text>
          {focused ? (
            <Pressable onPress={() => { setCategory(undefined); setDiet(undefined); }} hitSlop={8}>
              <Text style={styles.clear}>Clear filters</Text>
            </Pressable>
          ) : (
            <Text style={styles.count}>{products.length} {food ? 'dishes' : 'items'}</Text>
          )}
        </View>
      ) : null}
    </View>
  );

  const empty = loading ? (
    <View style={{ padding: 40 }}>
      <ActivityIndicator color={color.leaf} />
    </View>
  ) : data && shops.length === 0 && !focused ? (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyTitle}>No {food ? 'restaurants' : 'shops'} near you yet</Text>
      <Text style={styles.muted}>
        There are no {food ? 'restaurants' : 'shops'} on Localty within {location.radiusKm} km right now. Try a wider radius from the location bar, or check back soon.
      </Text>
    </View>
  ) : data ? (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyTitle}>{focused ? 'Nothing matches that nearby' : 'Nothing listed yet'}</Text>
      <Text style={styles.muted}>
        {focused ? `Try another filter, or see everything these ${place2} have.` : `These shops have not listed any ${food ? 'food' : 'items'} yet.`}
      </Text>
    </View>
  ) : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <LocationBar />
      <FlatList<NearbyProduct | NearbySeller>
        data={loading && !refreshing ? [] : allRestaurants ? shops : products}
        keyExtractor={(row) => row.id}
        ListHeaderComponent={header}
        ListHeaderComponentStyle={{ marginBottom: 12 }}
        ListEmptyComponent={empty}
        renderItem={({ item }) =>
          allRestaurants ? (
            <View style={{ paddingHorizontal: 16, paddingBottom: 14 }}>
              <ShopCard shop={item as NearbySeller} width={width - 32} />
            </View>
          ) : (
            <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
              <ProductRow product={item as NearbyProduct} />
            </View>
          )
        }
        contentContainerStyle={{ paddingTop: 16, paddingBottom: space + 84 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.leaf} colors={[color.leaf]} />}
        initialNumToRender={8}
      />
      <CartPill bottom={space + 6} />
    </View>
  );
}

/** An icon for a grocery category that has no product photo yet. */
function groceryIcon(name: string): keyof typeof Ionicons.glyphMap {
  const n = name.toLowerCase();
  if (/fruit|veg/.test(n)) return 'nutrition-outline';
  if (/dairy|milk|egg/.test(n)) return 'egg-outline';
  if (/meat|fish|chicken/.test(n)) return 'fish-outline';
  if (/pharm|medic|health/.test(n)) return 'medkit-outline';
  if (/station|book|pen/.test(n)) return 'pencil-outline';
  if (/bake|bread/.test(n)) return 'cafe-outline';
  if (/clean|home|house/.test(n)) return 'sparkles-outline';
  return 'basket-outline';
}

const styles = StyleSheet.create({
  chipThumb: { width: 26, height: 26, borderRadius: 13, marginLeft: -8, overflow: 'hidden', backgroundColor: color.leafSoft, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: color.paper },
  muted: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.muted, textAlign: 'center' },
  hero: { marginHorizontal: 16, padding: 18, borderRadius: 28, backgroundColor: color.leafInk, overflow: 'hidden', gap: 8 },
  heroArt: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', borderRadius: 28 },
  heroGlow: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,176,32,0.18)', top: -90, right: -70 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroEyebrow: { fontFamily: font.heavy, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: '#bfe0cb' },
  switch: { flexDirection: 'row', padding: 3, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.14)' },
  switchTab: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.pill },
  switchOn: { backgroundColor: color.white },
  switchText: { fontFamily: font.bold, fontSize: 13, color: color.white },
  heroTitle: { fontFamily: font.display, fontSize: 30, lineHeight: 33, letterSpacing: -1.2, color: color.white, marginTop: 4 },
  heroStatus: { fontFamily: font.medium, fontSize: 14, color: 'rgba(255,255,255,0.85)' },
  search: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    backgroundColor: color.white,
  },
  searchText: { fontFamily: font.medium, fontSize: 15, color: color.faint },
  rail: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: color.surface,
    borderWidth: 1.5,
    borderColor: color.line,
  },
  chipOn: { backgroundColor: color.leaf, borderColor: color.leaf },
  chipText: { fontFamily: font.bold, fontSize: 13.5, color: color.text },
  chipCount: { fontFamily: font.semibold, fontSize: 11.5, color: color.faint },
  divider: { width: 1, height: 24, backgroundColor: color.line },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 16 },
  section: { fontFamily: font.display, fontSize: 21, letterSpacing: -0.7, color: color.text },
  count: { fontFamily: font.bold, fontSize: 12.5, color: color.muted },
  clear: { fontFamily: font.bold, fontSize: 14, color: color.leafInk },
  emptyBox: { marginHorizontal: 16, padding: 24, gap: 8, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  emptyTitle: { fontFamily: font.display, fontSize: 19, letterSpacing: -0.5, color: color.text, textAlign: 'center' },
});
