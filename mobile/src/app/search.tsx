import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CartPill, LocationPrompt } from '@/components/location-bits';
import { ProductRow } from '@/components/product-row';
import { Notice } from '@/components/ui';
import { getProducts, getSellers } from '@/lib/catalogue';
import { deliveryMinutes, formatDistance } from '@/lib/format';
import { useLocation, usePlace } from '@/lib/location';
import type { NearbyProduct, NearbySeller } from '@/lib/types';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

const IDEAS = ['Biryani', 'Dosa', 'Chai', 'Pizza', 'Chicken', 'Sweets', 'Milk', 'Rice'];

/** Search dishes and shops near the delivery location. Waits for a pause in typing before asking. */
export default function Search() {
  const insets = useSafeAreaInsets();
  // Its own page now, with no tab bar underneath: only the phone's bottom edge to keep clear.
  const space = insets.bottom + 4;
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/customer'));
  const { location } = useLocation();
  const place = usePlace();
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text]);

  const { data, error, loading } = useLoad(
    place && term.length >= 2
      ? async () => {
          const [shops, products] = await Promise.all([
            getSellers(place, { search: term, limit: 10 }),
            getProducts(place, { search: term, limit: 60 }),
          ]);
          return { shops, products };
        }
      : null,
    [place?.lat, place?.lng, place?.radiusKm, term]
  );

  if (!location)
    return (
      <View style={{ flex: 1, backgroundColor: color.paper }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} style={[styles.back, { marginTop: insets.top + 12, marginLeft: 16 }]}>
          <Ionicons name="chevron-back" size={22} color={color.text} />
        </Pressable>
        <LocationPrompt />
      </View>
    );

  const searching = term.length >= 2;
  const shops = searching ? data?.shops ?? [] : [];
  const products = searching ? data?.products ?? [] : [];

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <View style={[styles.top, { paddingTop: insets.top + 12 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} style={styles.back}>
            <Ionicons name="chevron-back" size={22} color={color.text} />
          </Pressable>
          <Text style={styles.title}>Search</Text>
        </View>
        <View style={styles.box}>
          <Ionicons name="search" size={18} color={color.muted} />
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Dishes, groceries or shops"
            placeholderTextColor={color.faint}
            style={styles.input}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Search"
            autoFocus
          />
          {text ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setText('')} hitSlop={10}>
              <Ionicons name="close-circle" size={20} color={color.faint} />
            </Pressable>
          ) : null}
        </View>
        <Text style={styles.small}>Near {location.label} · within {location.radiusKm} km</Text>
      </View>

      <FlatList<NearbyProduct>
        data={products}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: space + 84, gap: 10 }}
        ListHeaderComponent={
          !searching ? (
            <View style={{ gap: 12 }}>
              <Text style={styles.section}>Try searching for</Text>
              <View style={styles.ideas}>
                {IDEAS.map((idea) => (
                  <Pressable key={idea} accessibilityRole="button" onPress={() => setText(idea)} style={styles.idea}>
                    <Text style={styles.ideaText}>{idea}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {error ? <Notice tone="error">{error}</Notice> : null}
              {shops.length > 0 ? <Text style={styles.section}>Shops</Text> : null}
              {shops.map((shop) => (
                <ShopLine key={shop.id} shop={shop} />
              ))}
              {products.length > 0 ? <Text style={[styles.section, { marginTop: 6 }]}>Dishes and items</Text> : null}
            </View>
          )
        }
        ListEmptyComponent={
          searching && loading ? (
            <ActivityIndicator color={color.leaf} style={{ marginTop: 30 }} />
          ) : searching && data && shops.length === 0 ? (
            <Text style={[styles.small, { textAlign: 'center', marginTop: 30 }]}>Nothing called “{term}” near you. Try another word.</Text>
          ) : undefined
        }
        renderItem={({ item }) => <ProductRow product={item} />}
      />
      <CartPill bottom={space + 6} />
    </View>
  );
}

function ShopLine({ shop }: { shop: NearbySeller }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/shop/[id]', params: { id: shop.id } })}
      style={({ pressed }) => [styles.shop, pressed && { backgroundColor: color.surfaceSubtle }]}
    >
      <View style={styles.shopIcon}>
        <Ionicons name="storefront" size={20} color={color.leafInk} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.shopName} numberOfLines={1}>{shop.shop_name}</Text>
        <Text style={styles.small} numberOfLines={1}>
          {shop.category} · {formatDistance(shop.distance_km)} · ~{deliveryMinutes(shop.distance_km, shop.eta_minutes)} min · {shop.business_open ? 'Open' : 'Closed'}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={color.faint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 16, paddingBottom: 12, gap: 10, backgroundColor: color.paper, borderBottomWidth: 1, borderBottomColor: color.line },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 30, letterSpacing: -1.1, color: color.text },
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: color.surface, borderWidth: 1.5, borderColor: color.line },
  input: { flex: 1, fontFamily: font.medium, fontSize: 16, color: color.text, height: '100%' },
  small: { fontFamily: font.regular, fontSize: 13, color: color.muted },
  section: { fontFamily: font.display, fontSize: 19, letterSpacing: -0.5, color: color.text },
  ideas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  idea: { height: 40, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: color.surface, borderWidth: 1.5, borderColor: color.line, justifyContent: 'center' },
  ideaText: { fontFamily: font.bold, fontSize: 14, color: color.text },
  shop: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  shopIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: color.leafSoft, alignItems: 'center', justifyContent: 'center' },
  shopName: { fontFamily: font.bold, fontSize: 15.5, color: color.text },
});
