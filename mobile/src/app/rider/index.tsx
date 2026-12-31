import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Bell } from '@/components/bell';
import { useTabBarSpace } from '@/components/mode-tabs';
import { Button, Eyebrow, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { formatPaise, friendlyError } from '@/lib/orders';
import { addressLine } from '@/lib/seller';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

type Agent = { id: string; full_name: string; status: string };
type Delivery = {
  order_id: string;
  status: 'claimed' | 'picked_up' | 'delivered';
  cash_due_paise: number;
  claimed_at: string;
  order: {
    order_code: string;
    delivery_address: { recipient?: string; phone?: string; line1?: string; line2?: string; landmark?: string; city?: string; pincode?: string } | null;
    seller: { shop_name: string; address: string | null; phone: string | null };
    items?: Array<{ name: string; variant: string | null; quantity: number; image: string | null }>;
  };
};
type MapRow = { shop_lat: number | null; shop_lng: number | null; dest_lat: number | null; dest_lng: number | null };

const FAIL_CAUSES: Array<[string, string]> = [
  ['customer_unreachable', 'Customer did not pick up the phone'],
  ['customer_refused', 'Customer refused the order'],
  ['wrong_address', 'The address is wrong'],
  ['rider_problem', 'I had a problem (vehicle, accident)'],
];

const SERVER_TEXT: Record<string, string> = {
  INVALID_DELIVERY_CODE: 'That code is not right. Ask the customer to read it again.',
  CODE_LOCKED: 'Too many wrong codes. Wait 15 minutes, then ask the customer for the code again.',
  ASSIGNMENT_NOT_FOUND: 'This delivery is no longer assigned to you.',
  DELIVERY_PROFILE_REQUIRED: 'Set up your delivery profile first.',
  NOT_IN_SELLER_FLEET: 'You are not part of this shop’s delivery team.',
  INVITE_NOT_FOUND: 'That code does not exist. Check it and try again.',
  INVITE_ALREADY_USED: 'That code has already been used.',
  INVITE_EXPIRED: 'That code has expired. Ask the shop for a new one.',
  ORDER_ALREADY_PICKED_UP: 'You have already picked this order up.',
  ORDER_NOT_DELIVERABLE: 'This order is not out for delivery, so it cannot be marked as failed.',
};
const explain = (failed: unknown) => {
  const message = failed instanceof Error ? failed.message : '';
  const code = Object.keys(SERVER_TEXT).find((key) => message.includes(key));
  return code ? SERVER_TEXT[code]! : friendlyError(message);
};

const navigateTo = (lat: number | null, lng: number | null, fallback: string) =>
  void Linking.openURL(lat != null && lng != null ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fallback)}`);

/** The rider's day: join a shop's team, then collect and deliver what the shop assigns, handing back the cash. */
export default function RiderHome() {
  const insets = useSafeAreaInsets();
  const space = useTabBarSpace();
  const me = useLoad(() => api<{ agent: Agent | null; fleets: string[] }>('/v1/rider/me'), []);
  const deliveries = useLoad(() => api<{ active: Delivery[]; history: Delivery[]; maps: Record<string, MapRow>; cash: Array<{ shop_name: string; orders: number; cash_paise: number }> }>('/v1/rider/deliveries'), []);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [failing, setFailing] = useState<string | null>(null);

  const active = deliveries.data?.active ?? [];
  const activeRef = useRef(active.length);
  activeRef.current = active.length;

  // Fresh on every visit, then every 8 seconds, so a new assignment appears without pulling.
  useFocusEffect(
    useCallback(() => {
      void me.refresh();
      void deliveries.refresh();
      const timer = setInterval(() => void deliveries.refresh(), 8_000);
      return () => clearInterval(timer);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  // While carrying an order, tell the customer where the rider is (the backend only accepts it during a delivery).
  useEffect(() => {
    if (active.length === 0) return;
    let stopped = false;
    const send = async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.status !== 'granted' || stopped) return;
        const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (!stopped) await api('/v1/rider/location', { body: { lat: position.coords.latitude, lng: position.coords.longitude } });
      } catch {
        // Missing one position update is fine.
      }
    };
    void send();
    const timer = setInterval(() => void send(), 15_000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [active.length]);

  async function act(key: string, path: string, body: unknown, done?: string) {
    setBusy(key);
    setMessage(null);
    try {
      await api(path, { body });
      if (done) setMessage({ tone: 'info', text: done });
    } catch (failed) {
      setMessage({ tone: 'error', text: explain(failed) });
    }
    setBusy('');
    await deliveries.refresh();
  }

  async function join() {
    if (code.trim().length < 4) return setMessage({ tone: 'error', text: 'Type the code the shop gave you.' });
    setBusy('join');
    setMessage(null);
    try {
      await api('/v1/rider/join', { body: { code: code.trim().toUpperCase() } });
      setCode('');
      setMessage({ tone: 'info', text: 'You joined the shop’s team. They can now assign you orders.' });
      await me.refresh();
    } catch (failed) {
      setMessage({ tone: 'error', text: explain(failed) });
    }
    setBusy('');
  }

  function release(order: Delivery) {
    Alert.alert(`Cannot take order #${order.order.order_code}?`, 'The shop is told and picks another rider.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Give it back', style: 'destructive', onPress: () => void act(`rel-${order.order_id}`, `/v1/rider/deliveries/${order.order_id}/release`, { reason: 'Rider cannot take it' }) },
    ]);
  }

  if (me.loading && !me.data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={color.saffron} size="large" />
      </View>
    );
  }

  const agent = me.data?.agent;
  const fleets = me.data?.fleets ?? [];
  const cashRows = deliveries.data?.cash ?? [];
  const cashTotal = cashRows.reduce((sum, r) => sum + r.cash_paise, 0);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.paper }}
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: space + 24, gap: 14 }}
      refreshControl={<RefreshControl refreshing={deliveries.refreshing} onRefresh={() => { void me.refresh(); void deliveries.refresh(); }} tintColor={color.saffron} colors={[color.saffron]} />}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Eyebrow tint={color.saffron}>Rider</Eyebrow>
          <Text style={styles.title}>{agent ? `Hi, ${agent.full_name.split(' ')[0]}` : 'Deliveries'}</Text>
        </View>
        <Bell />
      </View>
      {me.error ? <Notice tone="error">{me.error}</Notice> : null}
      {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}

      {agent && agent.status !== 'approved' && agent.status !== 'active' ? (
        <View style={styles.card}>
          <Text style={styles.h2}>Application {agent.status === 'rejected' ? 'declined' : 'under review'}</Text>
          <Text style={styles.muted}>{agent.status === 'rejected' ? 'Your application was declined. Contact Localty for help.' : 'We are reviewing your application. You can still join a shop’s team with a code.'}</Text>
        </View>
      ) : null}

      <View style={styles.status}>
        <View style={[styles.dot, { backgroundColor: active.length ? color.brand : fleets.length ? color.success : color.faint }]} />
        <Text style={styles.statusText}>
          {active.length ? `${active.length} ${active.length === 1 ? 'delivery' : 'deliveries'} in hand` : fleets.length ? 'Waiting for an order' : 'Not on any shop’s team yet'}
        </Text>
      </View>

      {fleets.length > 0 ? <Text style={styles.muted}>On the team of: {fleets.join(', ')}</Text> : null}

      {cashTotal > 0 ? (
        <View style={[styles.card, { backgroundColor: color.brandSoft, borderColor: '#ffd3c5' }]}>
          <Text style={styles.h2}>Cash to hand back: {formatPaise(cashTotal)}</Text>
          {cashRows.map((row) => (
            <Text key={row.shop_name} style={styles.muted}>{row.shop_name} · {row.orders} {row.orders === 1 ? 'order' : 'orders'} · {formatPaise(row.cash_paise)}</Text>
          ))}
          <Text style={styles.small}>Give this cash to the shop. The shop marks it received.</Text>
        </View>
      ) : null}

      {active.map((delivery) => {
        const map = deliveries.data?.maps[delivery.order_id];
        const address = delivery.order.delivery_address;
        const collected = delivery.status === 'picked_up';
        return (
          <View key={delivery.order_id} style={[styles.card, { borderColor: collected ? color.leaf : color.saffron, borderWidth: 1.5 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={styles.code}>#{delivery.order.order_code}</Text>
              <Text style={[styles.pill, collected && { backgroundColor: color.leafSoft, color: color.leafInk }]}>{collected ? 'Deliver to the customer' : 'Collect from the shop'}</Text>
            </View>

            <OrderItems delivery={delivery} showCustomer={!collected} />

            {!collected ? (
              <>
                <Text style={styles.h2}>{delivery.order.seller.shop_name}</Text>
                {delivery.order.seller.address ? <Text style={styles.muted}>{delivery.order.seller.address}</Text> : null}
                <View style={styles.actions}>
                  <Button label="Navigate" tone="outline" icon={<Ionicons name="navigate-outline" size={17} color={color.text} />} onPress={() => navigateTo(map?.shop_lat ?? null, map?.shop_lng ?? null, `${delivery.order.seller.shop_name} ${delivery.order.seller.address ?? ''}`)} style={{ flex: 1 }} />
                  {delivery.order.seller.phone ? <Button label="Call shop" tone="outline" icon={<Ionicons name="call-outline" size={17} color={color.text} />} onPress={() => void Linking.openURL(`tel:${delivery.order.seller.phone}`)} style={{ flex: 1 }} /> : null}
                </View>
                <Button label="I have the food: picked up" tone="brand" busy={busy === `pick-${delivery.order_id}`} onPress={() => act(`pick-${delivery.order_id}`, `/v1/rider/deliveries/${delivery.order_id}/pickup`, {})} />
                <Button label="I cannot take this order" tone="ghost" onPress={() => release(delivery)} />
              </>
            ) : (
              <>
                <Text style={styles.h2}>{address?.recipient || 'Customer'}</Text>
                <Text style={styles.muted}>{addressLine(address)}</Text>
                <View style={styles.cash}>
                  <Ionicons name="cash-outline" size={20} color={color.brandDark} />
                  <Text style={styles.cashText}>{delivery.cash_due_paise > 0 ? `Collect ${formatPaise(delivery.cash_due_paise)} in cash` : 'Already paid. Nothing to collect.'}</Text>
                </View>
                <View style={styles.actions}>
                  <Button label="Navigate" tone="outline" icon={<Ionicons name="navigate-outline" size={17} color={color.text} />} onPress={() => navigateTo(map?.dest_lat ?? null, map?.dest_lng ?? null, addressLine(address))} style={{ flex: 1 }} />
                  {address?.phone ? <Button label="Call customer" tone="outline" icon={<Ionicons name="call-outline" size={17} color={color.text} />} onPress={() => void Linking.openURL(`tel:${address.phone}`)} style={{ flex: 1 }} /> : null}
                </View>
                {failing === delivery.order_id ? (
                  <View style={{ gap: 8 }}>
                    <Text style={styles.strong}>What happened?</Text>
                    {FAIL_CAUSES.map(([cause, label]) => (
                      <Button key={cause} label={label} tone="outline" busy={busy === `fail-${delivery.order_id}`} onPress={() => { setFailing(null); void act(`fail-${delivery.order_id}`, `/v1/rider/deliveries/${delivery.order_id}/failed`, { cause, note: '' }, 'Reported. The shop and customer can see what happened.'); }} />
                    ))}
                    <Button label="Back" tone="ghost" onPress={() => setFailing(null)} />
                  </View>
                ) : (
                  <>
                    <Text style={styles.label}>Ask the customer for their 6-digit code</Text>
                    <TextInput
                      value={codes[delivery.order_id] ?? ''}
                      onChangeText={(t) => setCodes((c) => ({ ...c, [delivery.order_id]: t.replace(/\D/g, '').slice(0, 6) }))}
                      placeholder="000000"
                      placeholderTextColor={color.faint}
                      keyboardType="number-pad"
                      maxLength={6}
                      style={styles.codeInput}
                      accessibilityLabel="Delivery code"
                    />
                    <Button label="Complete delivery" busy={busy === `done-${delivery.order_id}`} onPress={() => act(`done-${delivery.order_id}`, `/v1/rider/deliveries/${delivery.order_id}/complete`, { code: (codes[delivery.order_id] ?? '').trim() }, 'Delivered. Nice work!')} disabled={(codes[delivery.order_id] ?? '').length < 6} />
                    <Button label="Could not deliver" tone="ghost" onPress={() => setFailing(delivery.order_id)} />
                  </>
                )}
              </>
            )}
          </View>
        );
      })}

      {active.length === 0 && fleets.length > 0 ? (
        <Text style={[styles.muted, { textAlign: 'center', paddingVertical: 20 }]}>No deliveries right now. When a shop assigns you an order it appears here.</Text>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.h2}>Join a shop’s team</Text>
        <Text style={styles.muted}>Ask the shop for its rider code and type it here.</Text>
        <TextInput value={code} onChangeText={(t) => setCode(t.toUpperCase())} placeholder="ABC123" placeholderTextColor={color.faint} autoCapitalize="characters" autoCorrect={false} maxLength={12} style={styles.codeInput} accessibilityLabel="Rider code" />
        <Button label="Join team" busy={busy === 'join'} onPress={join} />
      </View>
    </ScrollView>
  );
}

/** Who the order is for and what is in it, so the rider can check the bag at the shop and at the door. */
function OrderItems({ delivery, showCustomer }: { delivery: Delivery; showCustomer: boolean }) {
  const items = delivery.order.items ?? [];
  const customer = delivery.order.delivery_address?.recipient;
  const place = addressLine(delivery.order.delivery_address);
  if (!items.length && !(showCustomer && (customer || place))) return null;
  return (
    <View style={styles.items}>
      {showCustomer && customer ? (
        <View style={styles.forRow}>
          <Ionicons name="person-outline" size={15} color={color.muted} />
          <Text style={styles.forText} numberOfLines={1}>
            For <Text style={{ fontFamily: font.bold, color: color.text }}>{customer}</Text>
          </Text>
        </View>
      ) : null}
      {showCustomer && place ? (
        <View style={[styles.forRow, { alignItems: 'flex-start' }]}>
          <Ionicons name="location-outline" size={15} color={color.muted} style={{ marginTop: 2 }} />
          <Text style={styles.forText}>{place}</Text>
        </View>
      ) : null}
      {items.map((item, i) => (
        <View key={`${item.name}-${i}`} style={styles.itemRow}>
          <View style={styles.thumb}>
            {item.image ? (
              <Image source={item.image} style={StyleSheet.absoluteFill} contentFit="contain" />
            ) : (
              <Ionicons name="fast-food-outline" size={18} color={color.faint} />
            )}
          </View>
          <Text style={styles.itemText} numberOfLines={2}>
            <Text style={{ fontFamily: font.heavy }}>{item.quantity} × </Text>
            {item.name}
            {item.variant ? <Text style={{ color: color.muted }}> · {item.variant}</Text> : null}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  items: { gap: 8, padding: 10, borderRadius: radius.md, backgroundColor: color.paper },
  forRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  forText: { flex: 1, fontFamily: font.regular, fontSize: 14, color: color.muted },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: 40, height: 40, borderRadius: 10, overflow: 'hidden', backgroundColor: color.tile, alignItems: 'center', justifyContent: 'center' },
  itemText: { flex: 1, fontFamily: font.semibold, fontSize: 14, lineHeight: 19, color: color.text },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.paper },
  title: { fontFamily: font.display, fontSize: 30, letterSpacing: -1.1, color: color.text, marginTop: 4 },
  card: { padding: 16, gap: 12, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  h2: { fontFamily: font.display, fontSize: 18, letterSpacing: -0.4, color: color.text },
  strong: { fontFamily: font.bold, fontSize: 14.5, color: color.text },
  label: { fontFamily: font.semibold, fontSize: 13.5, color: color.text },
  muted: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.muted },
  small: { fontFamily: font.regular, fontSize: 12.5, lineHeight: 18, color: color.muted },
  code: { fontFamily: font.heavy, fontSize: 13, letterSpacing: 1, color: color.muted },
  pill: { fontFamily: font.heavy, fontSize: 11.5, color: color.warning, backgroundColor: color.warningSoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, overflow: 'hidden' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: radius.pill, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  dot: { width: 12, height: 12, borderRadius: 6 },
  statusText: { fontFamily: font.bold, fontSize: 15, color: color.text },
  actions: { flexDirection: 'row', gap: 10 },
  cash: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: radius.md, backgroundColor: color.brandSoft },
  cashText: { fontFamily: font.heavy, fontSize: 15, color: color.brandDark, flex: 1 },
  codeInput: { height: 58, borderRadius: radius.md, borderWidth: 1.5, borderColor: color.line, backgroundColor: color.surface, textAlign: 'center', fontFamily: font.display, fontSize: 26, letterSpacing: 8, color: color.text },
});
