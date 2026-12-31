import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { AddSheet } from '@/components/add-sheet';
import { AddButton, NoPhoto, Stepper, useProductInCart, VegMark } from '@/components/product-bits';
import { useCart } from '@/lib/cart';
import { showClosed } from '@/lib/closed';
import { comboSummary, deliveryMinutes, discountPercent, formatDistance, formatRupees, variantCount } from '@/lib/format';
import type { NearbyProduct } from '@/lib/types';
import { color, font, radius } from '@/lib/theme';

/**
 * A menu line, as the website's ProductCard row layout and the wireframe's "Shop and menu":
 * name and price on the left, photo with Add on the right. Tapping the line opens the dish.
 */
export function ProductRow({ product, showShop = true }: { product: NearbyProduct; showShop?: boolean }) {
  const [sheet, setSheet] = useState(false);
  const sized = (product.variants?.length ?? 0) > 0;
  const customisable = (product.extras?.length ?? 0) > 0;
  const needsSheet = sized || customisable;
  const off = sized ? null : discountPercent(product.price, product.mrp);
  const soldOut = product.stock <= 0;
  const unit = [sized ? variantCount(product.variants.length, product.variant_name) : product.unit, customisable ? 'customisable' : '']
    .filter(Boolean)
    .join(' · ');
  const combo = comboSummary(product.combo_items);
  const { quantityOf } = useCart();
  const single = useProductInCart(product);
  const inCart = needsSheet ? quantityOf(product.id) : single.quantity;

  const closed = !product.business_open;
  const open = () => (closed ? showClosed(product.seller_name) : router.push({ pathname: '/product/[id]', params: { id: product.id } }));

  // The row is a plain View: the dish details and the photo each open the dish, and the Add button sits
  // beside them rather than inside them, so there is never a button within a button.
  return (
    <View style={[styles.row, (soldOut || closed) && { opacity: 0.6 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${product.name}, ${formatRupees(product.price)}. Open details`}
        onPress={open}
        style={({ pressed }) => [{ flex: 1, gap: 4 }, pressed && { opacity: 0.7 }]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <VegMark type={product.veg_type} size={14} />
          {combo ? <Text style={styles.combo}>COMBO</Text> : null}
        </View>
        <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
          {sized ? <Text style={styles.muted}>from</Text> : null}
          <Text style={styles.price}>{formatRupees(product.price)}</Text>
          {off ? <Text style={styles.mrp}>{formatRupees(Number(product.mrp))}</Text> : null}
          {off ? <Text style={styles.off}>{off}% off</Text> : null}
        </View>
        {unit ? <Text style={styles.muted} numberOfLines={1}>{unit}</Text> : null}
        {combo ? <Text style={styles.muted} numberOfLines={2}>{combo}</Text> : null}
        {showShop ? (
          <Text style={styles.shop} numberOfLines={1}>
            {product.seller_name} · {formatDistance(product.distance_km)} · ~{deliveryMinutes(product.distance_km, product.eta_minutes)} min
          </Text>
        ) : null}
      </Pressable>

      <View style={styles.photoCol}>
        <Pressable accessibilityRole="imagebutton" accessibilityLabel={`Photo of ${product.name}`} onPress={open} style={styles.photo}>
          {product.images?.[0] ? (
            <Image source={product.images[0]} style={StyleSheet.absoluteFill} contentFit="contain" transition={150} accessibilityLabel={product.name} />
          ) : (
            <NoPhoto name={product.name} />
          )}
        </Pressable>
        <View style={styles.action}>
          {soldOut ? (
            <View style={styles.soldOut}>
              <Text style={styles.soldOutText}>Sold out</Text>
            </View>
          ) : closed ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`${product.seller_name} is closed`} onPress={() => showClosed(product.seller_name)} style={styles.soldOut}>
              <Text style={styles.soldOutText}>Closed</Text>
            </Pressable>
          ) : inCart > 0 && !needsSheet ? (
            <Stepper quantity={inCart} onLess={single.less} onMore={single.more} atMax={single.atMax} label={product.name} />
          ) : inCart > 0 ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Change ${product.name} in cart`} onPress={() => setSheet(true)} style={styles.inCart}>
              <Text style={styles.inCartText}>{inCart} in cart</Text>
            </Pressable>
          ) : (
            <AddButton label={`Add ${product.name}`} onPress={() => (needsSheet ? setSheet(true) : single.addFirst())} />
          )}
        </View>
        {needsSheet && !soldOut && !closed ? <Text style={styles.hint}>{customisable ? 'Customisable' : 'Choose'}</Text> : null}
      </View>
      {needsSheet && !closed ? <AddSheet product={product} visible={sheet} onClose={() => setSheet(false)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 14,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
  },
  name: { fontFamily: font.displayBold, fontSize: 16.5, lineHeight: 20, letterSpacing: -0.3, color: color.text },
  price: { fontFamily: font.display, fontSize: 17, color: color.brandDark, letterSpacing: -0.3 },
  mrp: { fontFamily: font.semibold, fontSize: 12.5, color: color.faint, textDecorationLine: 'line-through' },
  off: { fontFamily: font.heavy, fontSize: 11.5, color: color.success },
  muted: { fontFamily: font.regular, fontSize: 12.5, color: color.muted },
  shop: { fontFamily: font.semibold, fontSize: 12, color: color.muted, marginTop: 2 },
  combo: {
    fontFamily: font.heavy,
    fontSize: 10,
    letterSpacing: 0.6,
    color: color.leafInk,
    backgroundColor: color.leafSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  photoCol: { width: 112, alignItems: 'center' },
  photo: { width: 112, height: 104, borderRadius: radius.md, overflow: 'hidden', backgroundColor: color.tile },
  action: { marginTop: -8 },
  soldOut: { height: 34, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: color.text, justifyContent: 'center' },
  soldOutText: { fontFamily: font.bold, fontSize: 12.5, color: color.white },
  inCart: { height: 38, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: color.brand, justifyContent: 'center' },
  inCartText: { fontFamily: font.heavy, fontSize: 13.5, color: color.white },
  hint: { marginTop: 4, fontFamily: font.medium, fontSize: 11, color: color.faint },
});
