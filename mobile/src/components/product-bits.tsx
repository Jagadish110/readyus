import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { lineKey, useCart } from '@/lib/cart';
import { extraPrice } from '@/lib/format';
import type { NearbyProduct, ProductVariant, ShopExtra } from '@/lib/types';
import { color, font, radius } from '@/lib/theme';

/** Veg (green dot), non-veg (red triangle) or egg (amber dot) in a square, as Indian menus mark them. */
export function VegMark({ type, size = 16 }: { type: string; size?: number }) {
  if (!['veg', 'non_veg', 'egg'].includes(type)) return null;
  const tint = type === 'veg' ? '#13a463' : type === 'egg' ? '#d97706' : '#c0262d';
  const label = type === 'veg' ? 'Veg' : type === 'egg' ? 'Contains egg' : 'Non-veg';
  return (
    <View accessibilityLabel={label} style={[styles.vegBox, { width: size, height: size, borderColor: tint }]}>
      {type === 'non_veg' ? (
        <View style={[styles.triangle, { borderBottomColor: tint, borderLeftWidth: size * 0.26, borderRightWidth: size * 0.26, borderBottomWidth: size * 0.44 }]} />
      ) : (
        <View style={{ width: size * 0.45, height: size * 0.45, borderRadius: size, backgroundColor: tint }} />
      )}
    </View>
  );
}

/** A tile with the dish's first letter, for products listed without a photo. */
export function NoPhoto({ name, size, big }: { name: string; size?: number; big?: boolean }) {
  return (
    <View style={[styles.noPhoto, size ? { width: size, height: size } : { flex: 1 }]}>
      <Text style={[styles.noPhotoText, size ? { fontSize: size * 0.38 } : null, big ? { fontSize: 110 } : null]}>{name.trim().charAt(0).toUpperCase() || '?'}</Text>
    </View>
  );
}

/**
 * The cart line for one product, one size of it, or one size with a set of extras, priced like the
 * website (and like place_order): the size's price plus each extra's price for that size.
 */
export function useProductInCart(product: NearbyProduct, variant?: ProductVariant, extras?: ShopExtra[]) {
  const { add, setQuantity, quantityOf } = useCart();
  const chosen = (extras ?? []).map((extra) => ({ id: extra.id, label: extra.label, price: extraPrice(extra, variant?.label) }));
  const quantity = extras
    ? quantityOf(product.id, variant?.id, chosen.map((extra) => extra.id))
    : quantityOf(product.id, variant ? variant.id : product.variants?.length ? '' : undefined);
  const key = lineKey({ productId: product.id, variantId: variant?.id, extras: chosen });
  const unitPrice = (variant ? Number(variant.price) : Number(product.price)) + chosen.reduce((total, extra) => total + extra.price, 0);
  const line = {
    productId: product.id,
    sellerId: product.seller_id,
    sellerName: product.seller_name,
    name: product.name,
    unit: variant ? variant.label : product.unit,
    price: unitPrice,
    mrp: variant ? (variant.mrp ?? null) : product.mrp,
    vegType: product.veg_type,
    image: product.images?.[0] ?? null,
    ...(variant ? { variantId: variant.id, variantLabel: variant.label } : {}),
    ...(chosen.length ? { extras: chosen } : {}),
  };
  return {
    quantity,
    unitPrice,
    soldOut: product.stock <= 0,
    addFirst: () => add(line, Math.max(1, product.min_order_qty || 1)),
    less: () => setQuantity(key, quantity - 1),
    more: () => setQuantity(key, quantity + 1),
    atMax: quantity >= product.stock,
  };
}

/** − count + in vermillion, the one colour for the order action. */
export function Stepper({
  quantity,
  onLess,
  onMore,
  atMax,
  label,
  size = 'sm',
}: {
  quantity: number;
  onLess: () => void;
  onMore: () => void;
  atMax?: boolean;
  label: string;
  size?: 'sm' | 'lg';
}) {
  const height = size === 'lg' ? 52 : 38;
  return (
    <View style={[styles.stepper, { height }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Remove one ${label}`} onPress={onLess} hitSlop={6} style={[styles.stepBtn, { width: height }]}>
        <Ionicons name="remove" size={size === 'lg' ? 22 : 18} color={color.white} />
      </Pressable>
      <Text accessibilityLiveRegion="polite" style={[styles.stepCount, size === 'lg' && { fontSize: 18 }]}>{quantity}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Add one ${label}`}
        onPress={onMore}
        disabled={atMax}
        hitSlop={6}
        style={[styles.stepBtn, { width: height }, atMax && { opacity: 0.4 }]}
      >
        <Ionicons name="add" size={size === 'lg' ? 22 : 18} color={color.white} />
      </Pressable>
    </View>
  );
}

export function AddButton({ onPress, label, disabled }: { onPress: () => void; label: string; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.add, disabled && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.95 }] }]}
    >
      <Text style={styles.addText}>ADD</Text>
      <Ionicons name="add" size={16} color={color.brand} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  vegBox: { borderWidth: 1.5, borderRadius: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: color.white },
  triangle: { width: 0, height: 0, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderStyle: 'solid' },
  noPhoto: { backgroundColor: color.tile, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
  noPhotoText: { fontFamily: font.display, fontSize: 30, color: color.faint },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    backgroundColor: color.brand,
    shadowColor: color.brand,
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  stepBtn: { height: '100%', alignItems: 'center', justifyContent: 'center' },
  stepCount: { minWidth: 22, textAlign: 'center', fontFamily: font.heavy, fontSize: 15, color: color.white },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 38,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    backgroundColor: color.white,
    borderWidth: 1.5,
    borderColor: color.brand,
    shadowColor: '#1c1614',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  addText: { fontFamily: font.heavy, fontSize: 14, color: color.brand, letterSpacing: 0.5 },
});
