import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AddSheet } from '@/components/add-sheet';
import { PhotoGallery } from '@/components/photo-gallery';
import { NoPhoto, Stepper, useProductInCart, VegMark } from '@/components/product-bits';
import { Button, Notice } from '@/components/ui';
import { useCart } from '@/lib/cart';
import { getProduct } from '@/lib/catalogue';
import { comboSummary, deliveryMinutes, discountPercent, formatDistance, formatRupees, variantCount } from '@/lib/format';
import { usePlace } from '@/lib/location';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

/** One dish: big photo, what it is, price, the shop it comes from, and Add pinned to the bottom. */
export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const place = usePlace();
  const { data: product, error, loading, retry } = useLoad(place && id ? () => getProduct(place, id) : null, [place?.lat, place?.lng, place?.radiusKm, id]);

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

  if (loading) {
    return (
      <View style={styles.center}>
        {back}
        <ActivityIndicator color={color.leaf} size="large" />
      </View>
    );
  }
  if (error || !product) {
    return (
      <View style={[styles.center, { paddingHorizontal: 24 }]}>
        {back}
        <Notice tone="error">{error || 'This item is not available at your location any more.'}</Notice>
        {error ? <Button label="Try again" tone="outline" onPress={retry} /> : null}
      </View>
    );
  }

  return <ProductDetail product={product} back={back} />;
}

function ProductDetail({ product, back }: { product: NonNullable<Awaited<ReturnType<typeof getProduct>>>; back: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [sheet, setSheet] = useState(false);
  const { count, quantityOf } = useCart();
  const sized = product.variants.length > 0;
  const customisable = (product.extras?.length ?? 0) > 0;
  const needsSheet = sized || customisable;
  const single = useProductInCart(product);
  const inCart = needsSheet ? quantityOf(product.id) : single.quantity;
  const off = sized ? null : discountPercent(product.price, product.mrp);
  const combo = comboSummary(product.combo_items);
  const soldOut = product.stock <= 0;

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}>
        <PhotoGallery images={product.images ?? []} name={product.name} />
        <View style={styles.body}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <VegMark type={product.veg_type} />
            {combo ? <Text style={styles.combo}>COMBO</Text> : null}
            {Number(product.rating) > 0 ? (
              <View style={styles.rating}>
                <Ionicons name="star" size={12} color={color.saffron} />
                <Text style={styles.ratingText}>{Number(product.rating).toFixed(1)}</Text>
                <Text style={styles.small}>({product.rating_count})</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.name}>{product.name}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
            {sized ? <Text style={styles.small}>from</Text> : null}
            <Text style={styles.price}>{formatRupees(product.price)}</Text>
            {off ? <Text style={styles.mrp}>{formatRupees(Number(product.mrp))}</Text> : null}
            {off ? <Text style={styles.off}>{off}% off</Text> : null}
          </View>
          <Text style={styles.small}>
            {[sized ? variantCount(product.variants.length, product.variant_name) : product.unit, customisable ? 'customisable' : ''].filter(Boolean).join(' · ')}
          </Text>
          {combo ? <Text style={styles.text}>Comes with {combo}</Text> : null}
          {product.description ? <Text style={styles.text}>{product.description}</Text> : null}

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/shop/[id]', params: { id: product.seller_id } })}
            style={styles.shop}
          >
            <View style={styles.shopIcon}>
              <Ionicons name="storefront" size={20} color={color.leafInk} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.shopName}>{product.seller_name}</Text>
              <Text style={styles.small}>
                {formatDistance(product.distance_km)} away · ~{deliveryMinutes(product.distance_km, product.eta_minutes)} min · {product.business_open ? 'Open now' : 'Closed'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={color.faint} />
          </Pressable>
          {product.min_order_qty > 1 ? <Text style={styles.small}>Minimum {product.min_order_qty} per order.</Text> : null}
        </View>
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
        {soldOut ? (
          <Text style={styles.soldOut}>Sold out right now</Text>
        ) : !product.business_open ? (
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={[styles.soldOut, { flex: 0, paddingVertical: 0 }]}>This restaurant is closed. Please choose another.</Text>
            <Button label="See other restaurants" onPress={() => router.dismissTo('/customer')} />
          </View>
        ) : inCart > 0 ? (
          <View style={{ flex: 1, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            {needsSheet ? (
              <Button label={`${inCart} in cart · Change`} tone="outline" onPress={() => setSheet(true)} style={{ flex: 1 }} />
            ) : (
              <Stepper quantity={inCart} onLess={single.less} onMore={single.more} atMax={single.atMax} label={product.name} size="lg" />
            )}
            <Button label={`Go to cart (${count})`} onPress={() => router.push('/customer/cart')} style={{ flex: 1 }} />
          </View>
        ) : (
          <Button
            label={needsSheet ? (customisable ? 'Customise and add' : 'Choose and add') : `Add to cart · ${formatRupees(single.unitPrice)}`}
            tone="brand"
            onPress={() => (needsSheet ? setSheet(true) : single.addFirst())}
            style={{ flex: 1 }}
          />
        )}
      </View>
      {back}
      {needsSheet ? <AddSheet product={product} visible={sheet} onClose={() => setSheet(false)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: color.paper },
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
  photo: { height: 300, backgroundColor: color.tile },
  body: { padding: 18, gap: 8 },
  name: { fontFamily: font.display, fontSize: 28, lineHeight: 31, letterSpacing: -1, color: color.text },
  price: { fontFamily: font.display, fontSize: 24, color: color.brandDark, letterSpacing: -0.6 },
  mrp: { fontFamily: font.semibold, fontSize: 14, color: color.faint, textDecorationLine: 'line-through' },
  off: { fontFamily: font.heavy, fontSize: 13, color: color.success },
  small: { fontFamily: font.regular, fontSize: 13, color: color.muted },
  text: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: color.text },
  combo: { fontFamily: font.heavy, fontSize: 10.5, color: color.leafInk, backgroundColor: color.leafSoft, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingText: { fontFamily: font.heavy, fontSize: 13, color: color.text },
  shop: { marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  shopIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: color.leafSoft, alignItems: 'center', justifyContent: 'center' },
  shopName: { fontFamily: font.bold, fontSize: 15.5, color: color.text },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: color.surface,
    borderTopWidth: 1,
    borderTopColor: color.line,
  },
  soldOut: { flex: 1, textAlign: 'center', paddingVertical: 14, fontFamily: font.bold, fontSize: 15, color: color.danger },
});
