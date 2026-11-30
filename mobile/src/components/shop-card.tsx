import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { NoPhoto } from '@/components/product-bits';
import { deliveryMinutes, describeDelivery, formatDistance, opensAt } from '@/lib/format';
import type { NearbySeller } from '@/lib/types';
import { color, font, radius, shadow } from '@/lib/theme';

/** A shop in the "Kitchens near you" row: photo, open or closed, rating, distance and delivery time. */
export function ShopCard({ shop, width }: { shop: NearbySeller; width?: number }) {
  const art = shop.banner_url || shop.photo_url;
  const closedNote = opensAt(shop.open_time, shop.close_time);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${shop.shop_name}, ${shop.business_open ? 'open now' : 'closed'}`}
      onPress={() => router.push({ pathname: '/shop/[id]', params: { id: shop.id } })}
      style={({ pressed }) => [styles.card, width ? { width } : null, pressed && { transform: [{ scale: 0.985 }] }]}
    >
      <View style={styles.art}>
        {art ? (
          <Image source={art} style={[StyleSheet.absoluteFill, !shop.business_open && { opacity: 0.55 }]} contentFit="cover" transition={150} />
        ) : (
          <NoPhoto name={shop.shop_name} />
        )}
        <View style={[styles.badge, { backgroundColor: shop.business_open ? color.leaf : 'rgba(28,22,20,0.85)' }]}>
          <View style={[styles.dot, { backgroundColor: shop.business_open ? color.white : color.faint }]} />
          <Text style={styles.badgeText}>{shop.business_open ? 'Open now' : closedNote ? `Closed · ${closedNote}` : 'Closed'}</Text>
        </View>
      </View>
      <View style={styles.body}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={styles.name} numberOfLines={1}>{shop.shop_name}</Text>
          <View style={styles.rating}>
            <Ionicons name="star" size={12} color={color.saffron} />
            <Text style={styles.ratingText}>{Number(shop.rating) > 0 ? Number(shop.rating).toFixed(1) : 'New'}</Text>
          </View>
        </View>
        <Text style={styles.muted} numberOfLines={1}>{shop.category}</Text>
        <Text style={styles.meta} numberOfLines={1}>
          {formatDistance(shop.distance_km)} · ~{deliveryMinutes(shop.distance_km, shop.eta_minutes)} min · {describeDelivery(shop)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, overflow: 'hidden', ...shadow.card },
  art: { height: 120, backgroundColor: color.tile },
  badge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  badgeText: { fontFamily: font.heavy, fontSize: 11.5, color: color.white },
  body: { padding: 12, gap: 2 },
  name: { flex: 1, fontFamily: font.displayBold, fontSize: 17, letterSpacing: -0.3, color: color.text },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: color.tile },
  ratingText: { fontFamily: font.heavy, fontSize: 12, color: color.text },
  muted: { fontFamily: font.regular, fontSize: 13, color: color.muted },
  meta: { marginTop: 4, fontFamily: font.semibold, fontSize: 12.5, color: color.text },
});
