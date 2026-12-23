import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { NoPhoto } from '@/components/product-bits';
import { Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { formatRupees } from '@/lib/format';
import { useLiked } from '@/lib/liked';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

type LikedDish = { id: string; name: string; price: number; images: string[] | null; seller_name: string; available: boolean };
type Fav = { id: string; shop_name: string; category: string; city: string; photo_url: string | null; rating: number; rating_count: number; available: boolean; is_open: boolean };

/** Dishes and shops the customer has hearted. Tap a dish to open it, a shop to open its menu. */
export default function Favourites() {
  const insets = useSafeAreaInsets();
  const { data, error, loading, refreshing, refresh } = useLoad(() => api<{ shops: Fav[]; products?: LikedDish[] }>('/v1/favourites'), []);
  const { isLiked, toggle } = useLiked();
  // A dish un-hearted here disappears at once, without waiting for a reload.
  const dishes = (data?.products ?? []).filter((dish) => isLiked(dish.id));
  return (
    <FlatList
      style={{ flex: 1, backgroundColor: color.paper }}
      data={data?.shops ?? []}
      keyExtractor={(s) => s.id}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 40, gap: 10 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.leaf} colors={[color.leaf]} />}
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 6 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}>
            <Ionicons name="chevron-back" size={22} color={color.text} />
          </Pressable>
          <Text style={styles.title}>Favourites</Text>
          {error ? <Notice tone="error">{error}</Notice> : null}

          <Text style={styles.h2}>Dishes and items</Text>
          {dishes.length === 0 ? (
            loading ? null : <Text style={styles.muted}>No liked dishes yet. Tap the heart on a dish to keep it here.</Text>
          ) : (
            dishes.map((dish) => (
              <Pressable
                key={dish.id}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/product/[id]', params: { id: dish.id } })}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}
              >
                <View style={[styles.photo, { borderRadius: 30 }]}>{dish.images?.[0] ? <Image source={dish.images[0]} style={StyleSheet.absoluteFill} contentFit="cover" /> : <NoPhoto name={dish.name} />}</View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.name} numberOfLines={1}>{dish.name}</Text>
                  <Text style={styles.muted} numberOfLines={1}>{dish.seller_name}</Text>
                  <Text style={[styles.status, { color: dish.available ? color.text : color.muted }]}>{dish.available ? formatRupees(dish.price) : 'Not available now'}</Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${dish.name} from favourites`} onPress={() => toggle(dish.id)} hitSlop={10}>
                  <Ionicons name="heart" size={22} color={color.brand} />
                </Pressable>
              </Pressable>
            ))
          )}

          <Text style={[styles.h2, { marginTop: 8 }]}>Shops</Text>
        </View>
      }
      ListEmptyComponent={
        loading ? <ActivityIndicator color={color.leaf} style={{ marginTop: 30 }} /> : <Text style={styles.muted}>No favourite shops yet. Tap the heart on a shop’s page to keep it here.</Text>
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/shop/[id]', params: { id: item.id } })}
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}
        >
          <View style={styles.photo}>{item.photo_url ? <Image source={item.photo_url} style={StyleSheet.absoluteFill} contentFit="cover" /> : <NoPhoto name={item.shop_name} />}</View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.name} numberOfLines={1}>{item.shop_name}</Text>
            <Text style={styles.muted} numberOfLines={1}>{item.category} · {item.city}</Text>
            <Text style={[styles.status, { color: item.is_open ? color.leafInk : color.muted }]}>{item.is_open ? 'Open now' : 'Closed'}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={color.faint} />
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 30, letterSpacing: -1.1, color: color.text },
  h2: { fontFamily: font.bold, fontSize: 17, color: color.text },
  muted: { fontFamily: font.regular, fontSize: 13.5, lineHeight: 19, color: color.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  photo: { width: 60, height: 60, borderRadius: 14, overflow: 'hidden', backgroundColor: color.tile },
  name: { fontFamily: font.bold, fontSize: 15.5, color: color.text },
  status: { fontFamily: font.heavy, fontSize: 12 },
});
