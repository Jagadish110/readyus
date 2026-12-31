import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, SectionList, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CartPill } from '@/components/location-bits';
import { NoPhoto } from '@/components/product-bits';
import { ProductRow } from '@/components/product-row';
import { Button, Notice } from '@/components/ui';
import { getFssai, getProducts, getSeller } from '@/lib/catalogue';
import { deliveryMinutes, describeDelivery, formatDistance, formatRupees, opensAt, sectionName } from '@/lib/format';
import { usePlace } from '@/lib/location';
import { useSession } from '@/lib/session';
import { api } from '@/lib/api';
import type { NearbyProduct } from '@/lib/types';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

/** A shop and its menu, grouped by category with jump chips, like the website's /shop/[id]. */
export default function ShopScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const place = usePlace();
  const list = useRef<SectionList<NearbyProduct>>(null);
  const { session } = useSession();
  const [faved, setFaved] = useState(false);
  useEffect(() => {
    if (!session || !id) return;
    api<{ shops: Array<{ id: string }> }>('/v1/favourites')
      .then((r) => setFaved(r.shops.some((s) => s.id === id)))
      .catch(() => {});
  }, [session, id]);
  async function toggleFav() {
    if (!session) return router.push({ pathname: '/sign-in', params: { mode: 'customer' } });
    const next = !faved;
    setFaved(next);
    try {
      await api(`/v1/favourites/shops/${id}`, { body: { on: next } });
    } catch {
      setFaved(!next);
    }
  }

  const { data, error, loading, retry } = useLoad(
    place && id
      ? async () => {
          const [shop, products, fssai] = await Promise.all([
            getSeller(place, id),
            getProducts(place, { sellerId: id, limit: 100 }),
            getFssai(id),
          ]);
          return { shop, products, fssai };
        }
      : null,
    [place?.lat, place?.lng, place?.radiusKm, id]
  );

  const sections = useMemo(() => {
    const map = new Map<string, NearbyProduct[]>();
    for (const product of data?.products ?? []) {
      const key = product.category_key || 'Other';
      map.set(key, [...(map.get(key) ?? []), product]);
    }
    return [...map.entries()].map(([key, items]) => ({ key, title: sectionName(key), data: items }));
  }, [data?.products]);

  const back = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/customer'))}
      style={[styles.back, { top: insets.top + 8 }]}
    >
      <Ionicons name="chevron-back" size={22} color={color.text} />
    </Pressable>
  );

  if (!place) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        {back}
        <Text style={styles.muted}>Choose a delivery location to see this shop.</Text>
        <Button label="Choose location" onPress={() => router.replace('/customer')} />
      </View>
    );
  }
  if (loading) {
    return (
      <View style={styles.center}>
        {back}
        <ActivityIndicator color={color.leaf} size="large" />
      </View>
    );
  }
  if (error || !data?.shop) {
    return (
      <View style={[styles.center, { paddingHorizontal: 24 }]}>
        {back}
        <Notice tone="error">{error || 'This shop does not deliver to your location, or it is no longer on Localty.'}</Notice>
        {error ? <Button label="Try again" tone="outline" onPress={retry} /> : null}
      </View>
    );
  }

  const shop = data.shop;
  const closedNote = opensAt(shop.open_time, shop.close_time);
  const art = shop.banner_url || shop.photo_url;
  const icon = shop.photo_url || shop.banner_url;
  const ownBanner = Boolean(shop.banner_url) && shop.banner_url !== shop.photo_url;
  const facts = [
    { icon: 'location-outline' as const, text: `${formatDistance(shop.distance_km)} away` },
    { icon: 'time-outline' as const, text: `~${deliveryMinutes(shop.distance_km, shop.eta_minutes)} min` },
    { icon: null, text: Number(shop.min_order_amount) > 0 ? `Min ${formatRupees(Number(shop.min_order_amount))}` : 'No minimum' },
    { icon: null, text: describeDelivery(shop) },
  ];

  const header = (
    <View>
      <View style={[styles.banner, ownBanner && { height: 210 }]}>
        {art ? <Image source={art} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={ownBanner ? 0 : 2} /> : null}
        <View style={styles.bannerShade} />
        <View style={[styles.status, { top: insets.top + 12, backgroundColor: shop.business_open ? color.leaf : 'rgba(28,22,20,0.85)' }]}>
          <View style={[styles.dot, { backgroundColor: shop.business_open ? color.white : color.faint }]} />
          <Text style={styles.statusText}>{shop.business_open ? 'Open now' : closedNote ? `Closed · ${closedNote}` : 'Closed right now'}</Text>
        </View>
      </View>
      <View style={styles.info}>
        <View style={styles.logoRow}>
          <View style={styles.logo}>
            {icon ? <Image source={icon} style={StyleSheet.absoluteFill} contentFit="contain" /> : <NoPhoto name={shop.shop_name} />}
          </View>
          <View style={styles.rating}>
            <Ionicons name="star" size={14} color={color.saffron} />
            <Text style={styles.ratingText}>{Number(shop.rating) > 0 ? Number(shop.rating).toFixed(1) : 'New'}</Text>
            {shop.rating_count > 0 ? <Text style={styles.muted}>({shop.rating_count})</Text> : null}
          </View>
        </View>
        <Text style={styles.category}>{shop.category}</Text>
        <Text style={styles.name}>{shop.shop_name}</Text>
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
          <Ionicons name="location-outline" size={15} color={color.muted} style={{ marginTop: 2 }} />
          <Text style={[styles.muted, { flex: 1, textAlign: 'left' }]}>{shop.address}, {shop.city}</Text>
        </View>
        {shop.description ? <Text style={[styles.muted, { textAlign: 'left' }]}>{shop.description}</Text> : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
          {facts.map((fact) => (
            <View key={fact.text} style={styles.fact}>
              {fact.icon ? <Ionicons name={fact.icon} size={14} color={color.text} /> : null}
              <Text style={styles.factText}>{fact.text}</Text>
            </View>
          ))}
          <View style={[styles.fact, { backgroundColor: color.leafSoft }]}>
            <Text style={[styles.factText, { color: color.leafInk }]}>{shop.cod_available ? 'Cash on delivery' : 'Online payment only'}</Text>
          </View>
        </ScrollView>
        {!shop.business_open ? <Notice tone="error">This restaurant is closed right now. Please choose another.</Notice> : null}
        {!shop.cod_available ? (
          <Notice tone="error">This shop only takes online payment, which the app does not support yet. You can browse the menu, but not order.</Notice>
        ) : null}
        {data.fssai ? <Text style={styles.fssai}>FSSAI Lic. No. {data.fssai}</Text> : null}
      </View>
      {sections.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 6 }}>
          {sections.map((section, index) => (
            <Pressable
              key={section.key}
              accessibilityRole="button"
              onPress={() => list.current?.scrollToLocation({ sectionIndex: index, itemIndex: 0, viewOffset: 60 })}
              style={styles.jump}
            >
              <Text style={styles.jumpText}>{section.title}</Text>
              <Text style={styles.jumpCount}>{section.data.length}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <SectionList
        ref={list}
        sections={sections}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <Text style={styles.section}>
            {section.title} <Text style={styles.sectionCount}>({section.data.length})</Text>
          </Text>
        )}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
            <ProductRow product={item} showShop={false} />
          </View>
        )}
        ListEmptyComponent={<Text style={[styles.muted, { padding: 32 }]}>This shop has not listed anything yet.</Text>}
        contentContainerStyle={{ paddingBottom: insets.bottom + 96 }}
        onScrollToIndexFailed={() => {}}
      />
      {back}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={faved ? 'Remove from favourites' : 'Add to favourites'}
        onPress={toggleFav}
        style={[styles.back, { top: insets.top + 8, left: undefined, right: 14 }]}
      >
        <Ionicons name={faved ? 'heart' : 'heart-outline'} size={22} color={faved ? color.brand : color.text} />
      </Pressable>
      <CartPill bottom={insets.bottom + 16} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: color.paper },
  muted: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.muted, textAlign: 'center' },
  back: {
    position: 'absolute',
    left: 14,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: color.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  banner: { height: 170, backgroundColor: color.leafInk },
  bannerShade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(28,22,20,0.35)' },
  status: { position: 'absolute', right: 14, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  dot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontFamily: font.heavy, fontSize: 12, color: color.white },
  info: { paddingHorizontal: 16, paddingBottom: 14, gap: 8 },
  logoRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: -36 },
  logo: { width: 80, height: 80, borderRadius: 22, overflow: 'hidden', backgroundColor: color.tile, borderWidth: 4, borderColor: color.paper },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: color.tile, borderWidth: 1, borderColor: color.line },
  ratingText: { fontFamily: font.heavy, fontSize: 14, color: color.text },
  category: { marginTop: 4, fontFamily: font.heavy, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: color.leafInk },
  name: { fontFamily: font.display, fontSize: 28, lineHeight: 31, letterSpacing: -1, color: color.text },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 13, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: color.tile, borderWidth: 1, borderColor: color.line },
  factText: { fontFamily: font.bold, fontSize: 13, color: color.text },
  fssai: { fontFamily: font.semibold, fontSize: 12, color: color.muted },
  jump: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  jumpText: { fontFamily: font.bold, fontSize: 13.5, color: color.muted },
  jumpCount: { fontFamily: font.semibold, fontSize: 11.5, color: color.faint },
  section: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 10, fontFamily: font.display, fontSize: 20, letterSpacing: -0.6, color: color.text },
  sectionCount: { fontFamily: font.bold, fontSize: 15, color: color.muted },
});
