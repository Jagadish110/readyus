import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTabBarSpace } from '@/components/mode-tabs';
import { NoPhoto, Stepper, VegMark } from '@/components/product-bits';
import { Button, Notice } from '@/components/ui';
import { lineKey, useCart, type CartLine } from '@/lib/cart';
import { extrasSummary, formatRupees } from '@/lib/format';
import { deliveryFeeFor, moreForFreeDelivery, shortOfMinimum } from '@/lib/orders';
import { usePlace } from '@/lib/location';
import { useSession } from '@/lib/session';
import { useShopTerms } from '@/lib/use-shop-terms';
import { color, font, radius } from '@/lib/theme';

/** The cart, one card per shop (each shop becomes its own order), with totals before checkout. */
export default function Cart() {
  const insets = useSafeAreaInsets();
  const space = useTabBarSpace();
  const { groups, subtotal, count, setQuantity, removeSeller, refresh } = useCart();
  const { session } = useSession();
  const { terms, loaded, refresh: refreshTerms } = useShopTerms(groups.map((g) => g.sellerId));

  const fees = groups.map((group) => (terms[group.sellerId] ? deliveryFeeFor(terms[group.sellerId]!, group.subtotal) : 0));
  const delivery = fees.reduce((sum, fee) => sum + fee, 0);
  const below = groups.filter((group) => terms[group.sellerId] && shortOfMinimum(terms[group.sellerId]!, group.subtotal) !== null);
  const noCash = groups.filter((group) => terms[group.sellerId] && !terms[group.sellerId]!.cod_available);
  const closed = groups.filter((group) => terms[group.sellerId] && !terms[group.sellerId]!.business_open);
  const place = usePlace();
  // Without a delivery location nothing can be said about range; checkout gives the final word.
  const missing = loaded && place ? groups.filter((group) => !terms[group.sellerId]) : [];

  if (count === 0) {
    return (
      <View style={[styles.empty, { paddingTop: insets.top + 60 }]}>
        <View style={styles.emptyIcon}>
          <Ionicons name="bag-handle-outline" size={44} color={color.leaf} />
        </View>
        <Text style={styles.title}>Your cart is empty</Text>
        <Text style={styles.muted}>Add dishes or groceries from a shop near you. You pay cash when it arrives.</Text>
        <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 8 }}>
          <Button label="Browse shops" onPress={() => router.navigate('/customer')} />
          <Button label="Your orders" tone="outline" onPress={() => router.navigate('/customer/orders')} />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: space + 230, gap: 14 }}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => {
              void refresh();
              void refreshTerms();
            }}
            tintColor={color.leaf}
            colors={[color.leaf]}
          />
        }
      >
        <Text style={styles.title}>Cart</Text>
        <Text style={styles.muted}>
          {groups.length === 1 ? 'One shop, one order.' : `${groups.length} shops, so ${groups.length} separate orders.`}
        </Text>

        {groups.map((group, index) => {
          const shop = terms[group.sellerId];
          const short = shop ? shortOfMinimum(shop, group.subtotal) : null;
          const more = shop ? moreForFreeDelivery(shop, group.subtotal) : null;
          return (
            <View key={group.sellerId} style={styles.card}>
              <View style={styles.cardHead}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/shop/[id]', params: { id: group.sellerId } })}
                  style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}
                >
                  <View style={styles.shopIcon}>
                    <Ionicons name="storefront" size={18} color={color.leafInk} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.shopName} numberOfLines={1}>{group.sellerName}</Text>
                    <Text style={styles.small}>
                      {shop ? (fees[index]! > 0 ? `${formatRupees(fees[index]!)} delivery` : 'Free delivery') : loaded && place ? 'Not in range of your location' : 'Delivery charge shown at checkout'}
                    </Text>
                  </View>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove everything from ${group.sellerName}`} onPress={() => removeSeller(group.sellerId)} hitSlop={8}>
                  <Text style={styles.remove}>Remove</Text>
                </Pressable>
              </View>

              {group.lines.map((line) => (
                <Line key={lineKey(line)} line={line} onSet={(q) => setQuantity(lineKey(line), q)} />
              ))}

              {short !== null ? (
                <Text style={styles.warn}>Add {formatRupees(short)} more to reach this shop’s minimum order.</Text>
              ) : more !== null ? (
                <Text style={styles.tip}>Add {formatRupees(more)} more for free delivery.</Text>
              ) : null}
            </View>
          );
        })}

        {noCash.length > 0 ? (
          <Notice tone="error">
            {noCash.map((g) => g.sellerName).join(', ')} only {noCash.length === 1 ? 'takes' : 'take'} online payment, which the app does not support yet. Remove {noCash.length === 1 ? 'it' : 'them'} to check out.
          </Notice>
        ) : null}
        {closed.length > 0 ? (
          <Notice tone="error">
            {closed.map((g) => g.sellerName).join(', ')} {closed.length === 1 ? 'is' : 'are'} closed right now. Remove {closed.length === 1 ? 'it' : 'them'} or choose another restaurant.
          </Notice>
        ) : null}
        {missing.length > 0 ? (
          <Notice tone="error">
            {missing.map((g) => g.sellerName).join(', ')} {missing.length === 1 ? 'does' : 'do'} not deliver to your location, or {missing.length === 1 ? 'is' : 'are'} no longer on Localty.
          </Notice>
        ) : null}
      </ScrollView>

      <View style={[styles.bar, { bottom: space - 4 }]}>
        <View style={styles.row}>
          <Text style={styles.small}>Items</Text>
          <Text style={styles.value}>{formatRupees(subtotal)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.small}>Delivery</Text>
          <Text style={styles.value}>{delivery > 0 ? formatRupees(delivery) : 'Free'}</Text>
        </View>
        <View style={[styles.row, { marginTop: 2 }]}>
          <Text style={styles.totalLabel}>To pay in cash</Text>
          <Text style={styles.total}>{formatRupees(subtotal + delivery)}</Text>
        </View>
        <Button
          label={session ? 'Checkout' : 'Log in to check out'}
          tone="brand"
          disabled={!loaded || below.length > 0 || noCash.length > 0 || closed.length > 0}
          onPress={() => (session ? router.push('/checkout') : router.push({ pathname: '/sign-in', params: { mode: 'customer' } }))}
          style={{ marginTop: 6 }}
        />
      </View>
    </View>
  );
}

function Line({ line, onSet }: { line: CartLine; onSet: (quantity: number) => void }) {
  const extras = extrasSummary(line.extras);
  return (
    <View style={styles.line}>
      <View style={styles.photo}>
        {line.image ? <Image source={line.image} style={StyleSheet.absoluteFill} contentFit="contain" /> : <NoPhoto name={line.name} />}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <VegMark type={line.vegType} size={13} />
          <Text style={styles.lineName} numberOfLines={2}>{line.name}</Text>
        </View>
        <Text style={styles.small} numberOfLines={1}>{line.variantLabel ?? line.unit}</Text>
        {extras ? <Text style={styles.small} numberOfLines={2}>{extras}</Text> : null}
        <Text style={styles.linePrice}>{formatRupees(line.price * line.quantity)}</Text>
      </View>
      <Stepper quantity={line.quantity} onLess={() => onSet(line.quantity - 1)} onMore={() => onSet(line.quantity + 1)} label={line.name} />
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', paddingHorizontal: 24, gap: 10, backgroundColor: color.paper },
  emptyIcon: { width: 88, height: 88, borderRadius: 44, backgroundColor: color.leafSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  title: { fontFamily: font.display, fontSize: 30, letterSpacing: -1.1, color: color.text },
  muted: { fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, color: color.muted, textAlign: 'center' },
  small: { fontFamily: font.regular, fontSize: 13, color: color.muted },
  card: { padding: 14, gap: 12, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: color.line },
  shopIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: color.leafSoft, alignItems: 'center', justifyContent: 'center' },
  shopName: { fontFamily: font.bold, fontSize: 15.5, color: color.text },
  remove: { fontFamily: font.bold, fontSize: 13.5, color: color.danger },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photo: { width: 58, height: 58, borderRadius: 14, overflow: 'hidden', backgroundColor: color.tile },
  lineName: { flex: 1, fontFamily: font.bold, fontSize: 14.5, color: color.text },
  linePrice: { fontFamily: font.display, fontSize: 15, color: color.brandDark, marginTop: 2 },
  warn: { fontFamily: font.semibold, fontSize: 13, color: color.warning, backgroundColor: color.warningSoft, padding: 10, borderRadius: 12, overflow: 'hidden' },
  tip: { fontFamily: font.semibold, fontSize: 13, color: color.leafInk, backgroundColor: color.leafSoft, padding: 10, borderRadius: 12, overflow: 'hidden' },
  bar: {
    position: 'absolute',
    left: 14,
    right: 14,
    padding: 14,
    gap: 4,
    borderRadius: 24,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
    shadowColor: '#1c1614',
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  value: { fontFamily: font.bold, fontSize: 14, color: color.text },
  totalLabel: { fontFamily: font.bold, fontSize: 15.5, color: color.text },
  total: { fontFamily: font.display, fontSize: 21, color: color.text, letterSpacing: -0.5 },
});
