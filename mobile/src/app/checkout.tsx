import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AddressForm, type AddressRow } from '@/components/address-form';
import { Button, Eyebrow, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { lineKey, useCart } from '@/lib/cart';
import { formatRupees } from '@/lib/format';
import { deliveryFeeFor, friendlyError, shortOfMinimum } from '@/lib/orders';
import { useSession } from '@/lib/session';
import { useShopTerms } from '@/lib/use-shop-terms';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

/**
 * Cash on delivery checkout: where to deliver, a note for the shop, and the total to keep ready.
 * Places one order per shop through the same /v1/checkout the website uses, with payOnline false.
 */
export default function Checkout() {
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const { groups, subtotal, setQuantity } = useCart();
  const { terms, loaded } = useShopTerms(groups.map((g) => g.sellerId));
  const addresses = useLoad(session ? () => api<{ addresses: AddressRow[] }>('/v1/addresses') : null, [session?.user.id]);
  const [addressId, setAddressId] = useState('');
  const [adding, setAdding] = useState(false);
  const [note, setNote] = useState('');
  const [placing, setPlacing] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);

  const list = addresses.data?.addresses ?? [];
  useEffect(() => {
    if (!addresses.data) return;
    if (!list.length) setAdding(true);
    setAddressId((current) => (list.some((a) => a.id === current) ? current : list[0]?.id ?? ''));
  }, [addresses.data]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!session) return <Redirect href={{ pathname: '/sign-in', params: { mode: 'customer' } }} />;

  const fees = groups.map((g) => (terms[g.sellerId] ? deliveryFeeFor(terms[g.sellerId]!, g.subtotal) : 0));
  const delivery = fees.reduce((sum, fee) => sum + fee, 0);
  const total = subtotal + delivery;
  const below = groups.filter((g) => terms[g.sellerId] && shortOfMinimum(terms[g.sellerId]!, g.subtotal) !== null);
  const noCash = groups.filter((g) => terms[g.sellerId] && !terms[g.sellerId]!.cod_available);
  const canPlace = Boolean(addressId) && !adding && !placing && loaded && below.length === 0 && noCash.length === 0 && groups.length > 0;

  async function place() {
    if (!canPlace) return;
    setPlacing(true);
    setProblems([]);
    try {
      const result = await api<{ placed: string[]; failed: Array<{ sellerId: string; message: string }> }>('/v1/checkout', {
        body: {
          addressId,
          payOnline: false,
          note: note.trim(),
          shops: groups.map((group) => ({
            sellerId: group.sellerId,
            lines: group.lines.map((line) => ({
              productId: line.productId,
              variantId: line.variantId ?? '',
              extraIds: (line.extras ?? []).map((extra) => extra.id),
              quantity: line.quantity,
            })),
          })),
        },
      });
      const nameOf = (id: string) => groups.find((g) => g.sellerId === id)?.sellerName ?? 'A shop';
      const failedIds = new Set(result.failed.map((f) => f.sellerId));
      // Shops whose order went through leave the cart; the others stay so the customer can fix them.
      for (const group of groups) {
        if (!failedIds.has(group.sellerId)) for (const line of group.lines) setQuantity(lineKey(line), 0);
      }
      const reasons = result.failed.map((f) => `${nameOf(f.sellerId)}: ${friendlyError(f.message)}`);
      if (result.placed.length && !result.failed.length) {
        router.dismissTo(result.placed.length === 1 ? { pathname: '/order/[id]', params: { id: result.placed[0]! } } : '/customer/orders');
        return;
      }
      setProblems(result.placed.length ? [...reasons, `${result.placed.length} order${result.placed.length > 1 ? 's were' : ' was'} placed. See Orders.`] : reasons);
    } catch (failed) {
      setProblems([friendlyError(failed instanceof Error ? failed.message : null)]);
    }
    setPlacing(false);
  }

  if (groups.length === 0 && !placing) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <Text style={styles.title}>Nothing to check out</Text>
        <Button label="Browse shops" onPress={() => router.dismissTo('/customer')} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: insets.bottom + 32, gap: 18 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={color.text} />
        </Pressable>
        <View>
          <Eyebrow>Almost there</Eyebrow>
          <Text style={styles.title}>Checkout</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>Deliver to</Text>
          {addresses.loading ? (
            <ActivityIndicator color={color.leaf} />
          ) : addresses.error ? (
            <Notice tone="error">{addresses.error}</Notice>
          ) : (
            <>
              {list.map((address) => {
                const on = address.id === addressId && !adding;
                return (
                  <Pressable
                    key={address.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => {
                      setAddressId(address.id);
                      setAdding(false);
                    }}
                    style={[styles.address, on && styles.addressOn]}
                  >
                    <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? color.leaf : color.faint} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.addressLabel}>
                        {address.label}
                        {address.recipient ? <Text style={styles.small}>  · {address.recipient}</Text> : null}
                      </Text>
                      <Text style={styles.small}>
                        {[address.line1, address.line2, address.landmark, address.city, address.pincode].filter(Boolean).join(', ')}
                      </Text>
                      {address.phone ? <Text style={styles.small}>{address.phone}</Text> : null}
                      {!address.location ? <Text style={[styles.small, { color: color.warning }]}>No map pin on this address. Add it again with a pin.</Text> : null}
                    </View>
                  </Pressable>
                );
              })}
              {adding ? (
                <AddressForm
                  makeDefault={list.length === 0}
                  onSaved={(saved) => {
                    setAdding(false);
                    setAddressId(saved.id);
                    void addresses.retry();
                  }}
                  onCancel={list.length ? () => setAdding(false) : undefined}
                />
              ) : (
                <Button label="+ Add a new address" tone="outline" onPress={() => setAdding(true)} />
              )}
            </>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>Payment</Text>
          <View style={[styles.address, styles.addressOn]}>
            <Ionicons name="cash" size={22} color={color.leaf} />
            <View style={{ flex: 1 }}>
              <Text style={styles.addressLabel}>Cash on delivery</Text>
              <Text style={styles.small}>
                Keep {formatRupees(total)} ready{groups.length > 1 ? ' across your orders' : ''}. The shop confirms your order before it starts preparing it.
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>Anything the shop should know?</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Less spicy, no onion, ring the bell twice…"
            placeholderTextColor={color.faint}
            multiline
            maxLength={500}
            style={styles.note}
          />
        </View>

        <View style={styles.summary}>
          <Text style={styles.h2}>{groups.length === 1 ? 'Your order' : `${groups.length} orders`}</Text>
          {groups.map((group, index) => (
            <View key={group.sellerId} style={styles.row}>
              <Text style={[styles.small, { flex: 1 }]} numberOfLines={1}>
                {group.sellerName} · {group.lines.reduce((s, l) => s + l.quantity, 0)} items
              </Text>
              <Text style={styles.value}>{formatRupees(group.subtotal + (fees[index] ?? 0))}</Text>
            </View>
          ))}
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.small}>Items</Text>
            <Text style={styles.value}>{formatRupees(subtotal)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.small}>Delivery</Text>
            <Text style={styles.value}>{delivery > 0 ? formatRupees(delivery) : 'Free'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.totalLabel}>Total, cash on delivery</Text>
            <Text style={styles.total}>{formatRupees(total)}</Text>
          </View>
        </View>

        {below.length > 0 ? (
          <Notice tone="error">{below.map((g) => g.sellerName).join(', ')} {below.length === 1 ? 'needs' : 'need'} a bigger order. Go back to your cart to add more.</Notice>
        ) : null}
        {noCash.length > 0 ? <Notice tone="error">{noCash.map((g) => g.sellerName).join(', ')} only takes online payment, which the app does not support yet.</Notice> : null}
        {problems.length > 0 ? <Notice tone="error">{problems.join('\n')}</Notice> : null}

        <Button label={`Place ${groups.length > 1 ? `${groups.length} orders` : 'order'} · ${formatRupees(total)}`} tone="brand" busy={placing} disabled={!canPlace} onPress={place} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24, backgroundColor: color.paper },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 30, letterSpacing: -1.1, color: color.text },
  h2: { fontFamily: font.display, fontSize: 18, letterSpacing: -0.4, color: color.text },
  section: { gap: 10 },
  small: { fontFamily: font.regular, fontSize: 13, lineHeight: 19, color: color.muted },
  address: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', padding: 14, borderRadius: radius.md, borderWidth: 1.5, borderColor: color.line, backgroundColor: color.surface },
  addressOn: { borderColor: color.leaf, backgroundColor: color.leafSoft },
  addressLabel: { fontFamily: font.bold, fontSize: 15, color: color.text },
  note: { minHeight: 90, padding: 14, borderRadius: radius.md, borderWidth: 1.5, borderColor: color.line, backgroundColor: color.surface, fontFamily: font.regular, fontSize: 15, color: color.text, textAlignVertical: 'top' },
  summary: { padding: 16, gap: 8, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 },
  value: { fontFamily: font.bold, fontSize: 14, color: color.text },
  divider: { height: 1, backgroundColor: color.line, marginVertical: 4 },
  totalLabel: { fontFamily: font.bold, fontSize: 15, color: color.text },
  total: { fontFamily: font.display, fontSize: 21, letterSpacing: -0.5, color: color.text },
});
