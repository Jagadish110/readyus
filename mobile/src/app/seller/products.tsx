import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Switch, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTabBarSpace } from '@/components/mode-tabs';
import { NoPhoto, VegMark } from '@/components/product-bits';
import { Button, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { formatRupees } from '@/lib/format';
import { friendlyError } from '@/lib/orders';
import type { ProductRow } from '@/lib/seller';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

/** The shop's menu: a sold-out switch per dish (hides it without deleting), and Add or edit. */
export default function SellerProducts() {
  const insets = useSafeAreaInsets();
  const space = useTabBarSpace();
  const { data, error, loading, refreshing, refresh } = useLoad(() => api<{ products: ProductRow[] }>('/v1/seller/products'), []);
  const [stock, setStock] = useState<Record<string, boolean>>({});
  const [problem, setProblem] = useState('');

  useFocusEffect(
    useCallback(() => {
      void refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  async function setInStock(product: ProductRow, inStock: boolean) {
    setProblem('');
    setStock((current) => ({ ...current, [product.id]: inStock }));
    try {
      await api(`/v1/seller/products/${product.id}/stock`, { body: { inStock } });
      await refresh();
    } catch (failed) {
      setProblem(friendlyError(failed instanceof Error ? failed.message : null));
    }
    setStock((current) => {
      const next = { ...current };
      delete next[product.id];
      return next;
    });
  }

  const products = data?.products ?? [];
  return (
    <FlatList
      style={{ flex: 1, backgroundColor: color.paper }}
      data={products}
      keyExtractor={(p) => p.id}
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: space + 24, gap: 10 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.brand} colors={[color.brand]} />}
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={styles.title}>Products</Text>
            <Button label="Add" tone="brand" icon={<Ionicons name="add" size={18} color={color.white} />} onPress={() => router.push({ pathname: '/manage-product/[id]', params: { id: 'new' } })} style={{ minHeight: 44, paddingHorizontal: 18 }} />
          </View>
          {error ? <Notice tone="error">{error}</Notice> : null}
          {problem ? <Notice tone="error">{problem}</Notice> : null}
        </View>
      }
      ListEmptyComponent={
        loading ? (
          <ActivityIndicator color={color.brand} style={{ marginTop: 40 }} />
        ) : (
          <View style={styles.empty}>
            <Ionicons name="fast-food-outline" size={40} color={color.brand} />
            <Text style={styles.emptyTitle}>No products yet</Text>
            <Text style={styles.muted}>Add your first dish or item. It goes live for nearby customers as soon as you save it.</Text>
          </View>
        )
      }
      renderItem={({ item }) => {
        const inStock = stock[item.id] ?? item.stock > 0;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit ${item.name}`}
            onPress={() => router.push({ pathname: '/manage-product/[id]', params: { id: item.id } })}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: color.surfaceSubtle }]}
          >
            <View style={styles.photo}>{item.images?.[0] ? <Image source={item.images[0]} style={StyleSheet.absoluteFill} contentFit="contain" /> : <NoPhoto name={item.name} />}</View>
            <View style={{ flex: 1, gap: 3 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <VegMark type={item.veg_type} size={13} />
                <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
              </View>
              <Text style={styles.price}>
                {item.variants?.length ? 'from ' : ''}{formatRupees(Number(item.price))}
                <Text style={styles.muted}>  {item.variants?.length ? `${item.variants.length} sizes` : item.unit}</Text>
              </Text>
              {item.approval_status !== 'approved' ? (
                <Text style={[styles.badge, item.approval_status === 'rejected' && { color: color.danger, backgroundColor: '#fdecef' }]}>
                  {item.approval_status === 'pending' ? 'Awaiting review' : 'Declined'}
                </Text>
              ) : null}
            </View>
            <View style={{ alignItems: 'center', gap: 2 }}>
              <Switch accessibilityLabel={`${item.name} in stock`} value={inStock} onValueChange={(value) => setInStock(item, value)} trackColor={{ true: color.leaf, false: color.line }} thumbColor={color.white} />
              <Text style={styles.stockText}>{inStock ? 'In stock' : 'Sold out'}</Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.display, fontSize: 30, letterSpacing: -1.1, color: color.text },
  muted: { fontFamily: font.regular, fontSize: 13, lineHeight: 19, color: color.muted, textAlign: 'center' },
  empty: { alignItems: 'center', gap: 10, padding: 28, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  emptyTitle: { fontFamily: font.display, fontSize: 19, letterSpacing: -0.5, color: color.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  photo: { width: 64, height: 64, borderRadius: 14, overflow: 'hidden', backgroundColor: color.tile },
  name: { flex: 1, fontFamily: font.bold, fontSize: 15, color: color.text },
  price: { fontFamily: font.display, fontSize: 15, color: color.brandDark },
  badge: { alignSelf: 'flex-start', fontFamily: font.heavy, fontSize: 11, color: color.warning, backgroundColor: color.warningSoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  stockText: { fontFamily: font.semibold, fontSize: 11, color: color.muted },
});
