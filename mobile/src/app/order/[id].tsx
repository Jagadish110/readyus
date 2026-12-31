import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AcceptTimer, ProgressBar, StatusBadge, useServerClock } from '@/components/order-bits';
import { Button, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { deliveryMinutes, extrasSummary } from '@/lib/format';
import {
  canCancel,
  cancelClosed,
  formatClock,
  formatPaise,
  formatWhen,
  friendlyError,
  isActive,
  isEnded,
  ISSUE_KINDS,
  PAID_BY,
  STATUS_LABEL,
  TIMELINE,
  stepOf,
  type OrderStatus,
  type PaymentMode,
} from '@/lib/orders';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

type OrderView = {
  order: {
    id: string;
    order_code: string;
    status: OrderStatus;
    payment_mode: PaymentMode;
    subtotal_paise: number;
    delivery_fee_paise: number;
    platform_fee_paise: number;
    total_paise: number;
    delivery_address: { label?: string; recipient?: string; phone?: string; line1?: string; line2?: string; landmark?: string; city?: string; pincode?: string } | null;
    distance_km: number | string | null;
    customer_note: string | null;
    accepted_at: string | null;
    accept_deadline_at: string | null;
    delivered_at: string | null;
    cancel_reason: string | null;
    created_at: string;
    seller: { id: string; shop_name: string; phone: string | null; eta_minutes: number; address: string | null } | null;
  };
  items: Array<{ id: string; product_id: string; name: string; variant_label: string | null; extras: Array<{ label: string }> | null; quantity: number; line_total_paise: number }>;
  events: Array<{ status: OrderStatus; created_at: string; note: string | null }>;
  map: {
    shop_lat: number | null;
    shop_lng: number | null;
    dest_lat: number | null;
    dest_lng: number | null;
    rider_lat: number | null;
    rider_lng: number | null;
    rider_name: string | null;
    rider_phone: string | null;
    rider_updated_at: string | null;
  } | null;
  code: string | null;
  reviews: Array<{ product_id: string | null; rating: number }>;
  server_now: string;
};

/** Following one order: where it is, the shop's 5 minutes, the rider, the delivery code, and help. */
export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data, error, loading, refreshing, refresh } = useLoad(id ? () => api<OrderView>(`/v1/orders/${id}`) : null, [id]);
  const now = useServerClock(data?.server_now);
  const active = data ? isActive(data.order.status) : false;

  // Every 10 seconds while the order is still moving, so a shop's accept shows without a pull.
  useFocusEffect(
    useCallback(() => {
      if (!active) return;
      const timer = setInterval(() => void refresh(), 10_000);
      return () => clearInterval(timer);
    }, [active, refresh])
  );

  const back = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/customer/orders'))}
      style={styles.back}
    >
      <Ionicons name="chevron-back" size={22} color={color.text} />
    </Pressable>
  );

  if (loading) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator color={color.leaf} size="large" />
      </View>
    );
  }
  if (error || !data) {
    return (
      <View style={[styles.center, { paddingTop: insets.top, paddingHorizontal: 24 }]}>
        {back}
        <Notice tone="error">{error || 'We could not find that order.'}</Notice>
        <Button label="Try again" tone="outline" onPress={refresh} />
      </View>
    );
  }

  const { order, items, map, code, events } = data;
  const shopName = order.seller?.shop_name ?? 'The shop';
  const eta = deliveryMinutes(Number(order.distance_km ?? 0), order.seller?.eta_minutes ?? 20);
  const etaAt = new Date(new Date(order.accepted_at ?? order.created_at).getTime() + eta * 60_000);
  const hero = heroCopy(order, shopName, map?.rider_name ?? null, eta);
  const address = order.delivery_address ?? {};
  const addressLine = [address.line1, address.line2, address.landmark, address.city, address.pincode].filter(Boolean).join(', ');
  const reviewed = data.reviews.length > 0;
  const rider = map?.rider_name && ['assigned', 'out_for_delivery'].includes(order.status) ? map : null;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const lastEvent = events[events.length - 1];
  const live = !isEnded(order.status) && order.status !== 'delivered';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.paper }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: insets.bottom + 32, gap: 10 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.leaf} colors={[color.leaf]} />}
    >
      <View style={styles.topRow}>
        {back}
        <StatusBadge status={order.status} />
      </View>

      <View style={styles.hero}>
        <Text style={styles.heroTitle}>{hero.title}</Text>
        {hero.detail ? <Text style={styles.heroDetail}>{hero.detail}</Text> : null}
        {!isEnded(order.status) ? <ProgressBar status={order.status} /> : null}
        {live ? <Text style={styles.small}>{TIMELINE[stepOf(order.status)]?.label} · arriving around {formatClock(etaAt)}</Text> : null}
        {order.status === 'pending' ? <AcceptTimer deadline={order.accept_deadline_at} now={now} /> : null}
        {order.cancel_reason && isEnded(order.status) ? <Text style={[styles.small, { color: color.danger }]}>{order.cancel_reason}</Text> : null}
        {code && order.status === 'out_for_delivery' ? (
          <View style={styles.codeStrip}>
            <View style={{ flex: 1 }}>
              <Text style={styles.codeLabel}>Delivery code</Text>
              <Text style={styles.small}>Tell your rider this when they arrive</Text>
            </View>
            <Text accessibilityLabel={`Delivery code ${code.split('').join(' ')}`} style={styles.codeDigits}>{code}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.card}>
        {rider ? (
          <>
            <View style={styles.personRow}>
              <View style={[styles.avatar, { backgroundColor: color.warningSoft }]}>
                <Ionicons name="bicycle" size={20} color={color.saffron} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.strong} numberOfLines={1}>{rider.rider_name}</Text>
                <Text style={styles.small} numberOfLines={1}>
                  {rider.rider_updated_at ? `Your rider · seen ${formatClock(new Date(rider.rider_updated_at))}` : 'Your rider'}
                </Text>
              </View>
              {rider.rider_lat !== null && rider.rider_lng !== null && order.status === 'out_for_delivery' ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="See the rider on Google Maps"
                  onPress={() => void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${rider.rider_lat},${rider.rider_lng}`)}
                  style={styles.iconBtn}
                >
                  <Ionicons name="map-outline" size={19} color={color.leafInk} />
                </Pressable>
              ) : null}
              {rider.rider_phone ? <CallButton phone={rider.rider_phone} label={`Call ${rider.rider_name}`} /> : null}
            </View>
            <View style={styles.divider} />
          </>
        ) : null}
        <View style={styles.personRow}>
          <View style={[styles.avatar, { backgroundColor: color.leafSoft }]}>
            <Ionicons name="storefront" size={19} color={color.leafInk} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.strong} numberOfLines={1}>{shopName}</Text>
            <Text style={styles.small}>Placed {formatWhen(order.created_at)}</Text>
          </View>
          {order.seller?.phone && !isEnded(order.status) ? <CallButton phone={order.seller.phone} label={`Call ${shopName}`} /> : null}
        </View>
      </View>

      <Collapsible title="Order details" summary={`${itemCount} ${itemCount === 1 ? 'item' : 'items'} · ${formatPaise(order.total_paise)}`}>
        {items.map((item) => (
          <View key={item.id} style={styles.itemRow}>
            <Text style={styles.qty}>{item.quantity} ×</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName}>{item.name}{item.variant_label ? ` (${item.variant_label})` : ''}</Text>
              {extrasSummary(item.extras) ? <Text style={styles.small}>{extrasSummary(item.extras)}</Text> : null}
            </View>
            <Text style={styles.value}>{formatPaise(item.line_total_paise)}</Text>
          </View>
        ))}
        <View style={styles.divider} />
        <Row label="Items" value={formatPaise(order.subtotal_paise)} />
        <Row label="Delivery" value={order.delivery_fee_paise > 0 ? formatPaise(order.delivery_fee_paise) : 'Free'} />
        {order.platform_fee_paise > 0 ? <Row label="Platform fee" value={formatPaise(order.platform_fee_paise)} /> : null}
        <View style={styles.row}>
          <Text style={styles.strong}>{order.payment_mode === 'normal_cod' ? 'Pay in cash' : 'Total'}</Text>
          <Text style={styles.total}>{formatPaise(order.total_paise)}</Text>
        </View>
        <Text style={styles.small}>{PAID_BY[order.payment_mode]}</Text>
      </Collapsible>

      <View style={styles.card}>
        <View style={styles.personRow}>
          <View style={[styles.avatar, { backgroundColor: color.tile }]}>
            <Ionicons name="location" size={19} color={color.text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.strong} numberOfLines={1}>Delivering to {address.label ?? 'your address'}</Text>
            <Text style={styles.small} numberOfLines={2}>{addressLine}</Text>
          </View>
        </View>
        {order.customer_note ? <Text style={[styles.small, { marginTop: 8 }]}>Note: {order.customer_note}</Text> : null}
      </View>

      {events.length > 0 ? (
        <Collapsible title="What happened" summary={lastEvent ? `${STATUS_LABEL[lastEvent.status] ?? lastEvent.status} · ${formatClock(new Date(lastEvent.created_at))}` : ''}>
          {events.map((event, index) => (
            <View key={index} style={styles.event}>
              <View style={[styles.dot, index === events.length - 1 && { backgroundColor: color.leaf }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{STATUS_LABEL[event.status] ?? event.status}</Text>
                {event.note ? <Text style={styles.small}>{event.note}</Text> : null}
              </View>
              <Text style={styles.small}>{formatClock(new Date(event.created_at))}</Text>
            </View>
          ))}
        </Collapsible>
      ) : null}

      {order.status === 'delivered' && !reviewed ? <RateOrder orderId={order.id} shopName={shopName} onDone={refresh} /> : null}
      {order.status === 'delivered' && reviewed ? <Notice tone="info">Thanks for rating this order.</Notice> : null}

      {canCancel(order.status, order.accepted_at) ? (
        <View style={{ gap: 6 }}>
          <CancelOrder orderId={order.id} onDone={refresh} />
          <Text style={[styles.small, { textAlign: 'center' }]}>You can cancel until the shop accepts your order.</Text>
        </View>
      ) : null}
      {cancelClosed(order.status, order.accepted_at) ? (
        <Notice tone="info">This order can’t be cancelled now, because {shopName} has already accepted it. If something is wrong, please call the shop.</Notice>
      ) : null}
      {/* The shop must have accepted before a problem can be reported (ORDER_NOT_STARTED). */}
      {order.status !== 'pending' && !isEnded(order.status) ? <ReportProblem orderId={order.id} /> : null}
    </ScrollView>
  );
}

/** A card whose body opens and closes, so a long order stays one screen tall until the person asks for more. */
function Collapsible({ title, summary, children }: { title: string; summary: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.card}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen((v) => !v)} style={styles.accHead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.h2}>{title}</Text>
          {!open && summary ? <Text style={styles.small} numberOfLines={1}>{summary}</Text> : null}
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={color.muted} />
      </Pressable>
      {open ? <View style={{ gap: 10, marginTop: 12 }}>{children}</View> : null}
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.small}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

function CallButton({ phone, label }: { phone: string; label: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => void Linking.openURL(`tel:${phone}`)} style={styles.call}>
      <Ionicons name="call" size={18} color={color.white} />
    </Pressable>
  );
}

function CancelOrder({ orderId, onDone }: { orderId: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  function confirm() {
    Alert.alert('Cancel this order?', 'The shop will be told straight away.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Cancel order',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await api(`/v1/orders/${orderId}/cancel`, { body: {} });
          } catch (failed) {
            Alert.alert('Could not cancel', friendlyError(failed instanceof Error ? failed.message : null));
          }
          setBusy(false);
          onDone();
        },
      },
    ]);
  }
  return <Button label="Cancel order" tone="outline" busy={busy} onPress={confirm} />;
}

function ReportProblem({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);

  async function send() {
    if (!kind) return setResult({ tone: 'error', text: 'Choose what went wrong.' });
    setBusy(true);
    try {
      await api(`/v1/orders/${orderId}/issue`, { body: { kind, message: message.trim() } });
      setResult({ tone: 'info', text: 'Sent. The shop and Localty can see it and will get back to you.' });
      setOpen(false);
      setKind('');
      setMessage('');
    } catch (failed) {
      setResult({ tone: 'error', text: friendlyError(failed instanceof Error ? failed.message : null) });
    }
    setBusy(false);
  }

  if (!open) {
    return (
      <View style={{ gap: 10 }}>
        {result ? <Notice tone={result.tone}>{result.text}</Notice> : null}
        <Button label="Something wrong with this order?" tone="ghost" onPress={() => setOpen(true)} />
      </View>
    );
  }
  return (
    <View style={styles.card}>
      <Text style={styles.h2}>What went wrong?</Text>
      {ISSUE_KINDS.map(([key, label]) => {
        const on = kind === key;
        return (
          <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setKind(key)} style={styles.radio}>
            <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={20} color={on ? color.leaf : color.faint} />
            <Text style={styles.text}>{label}</Text>
          </Pressable>
        );
      })}
      <TextInput value={message} onChangeText={setMessage} placeholder="Tell us more (optional)" placeholderTextColor={color.faint} multiline maxLength={500} style={styles.input} />
      {result?.tone === 'error' ? <Notice tone="error">{result.text}</Notice> : null}
      <Button label="Send" busy={busy} onPress={send} />
      <Button label="Close" tone="ghost" onPress={() => setOpen(false)} />
    </View>
  );
}

function RateOrder({ orderId, shopName, onDone }: { orderId: string; shopName: string; onDone: () => void }) {
  const [stars, setStars] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function send() {
    if (!stars) return setError('Tap the stars to rate.');
    setBusy(true);
    try {
      await api(`/v1/orders/${orderId}/review`, { body: { shopRating: stars, items: [] } });
      onDone();
    } catch (failed) {
      setError(friendlyError(failed instanceof Error ? failed.message : null));
    }
    setBusy(false);
  }
  return (
    <View style={styles.card}>
      <Text style={styles.h2}>How was {shopName}?</Text>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`} onPress={() => setStars(n)} hitSlop={4}>
            <Ionicons name={n <= stars ? 'star' : 'star-outline'} size={34} color={color.saffron} />
          </Pressable>
        ))}
      </View>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <Button label="Send rating" busy={busy} onPress={send} />
    </View>
  );
}

/** The headline and one line of detail, as the website's order page words it (cash on delivery). */
function heroCopy(order: OrderView['order'], shopName: string, riderName: string | null, eta: number) {
  switch (order.status) {
    case 'pending':
      return { title: `Waiting for ${shopName} to accept`, detail: `You will see it here the moment they accept. Delivery usually takes about ${eta} minutes after that.` };
    case 'accepted':
      return { title: 'Your order is accepted', detail: `${shopName} will start preparing it shortly.` };
    case 'preparing':
      return { title: 'Your order is being prepared', detail: `${shopName} is working on it now.` };
    case 'packed':
      return { title: 'Packed and ready', detail: 'Waiting for a delivery partner to pick it up.' };
    case 'assigned':
      return { title: `${riderName ?? 'A rider'} is heading to the shop`, detail: 'Keep your cash ready.' };
    case 'out_for_delivery':
      return { title: 'On the way to you', detail: `${riderName ?? 'Your rider'} has picked up your order. Pay them in cash when it arrives.` };
    case 'delivered':
      return { title: 'Delivered. Enjoy!', detail: order.delivered_at ? `Arrived at ${formatClock(new Date(order.delivered_at))}.` : 'Your order has arrived.' };
    case 'timed_out':
      return { title: `${shopName} did not respond in time`, detail: 'The order was cancelled. Nothing to pay.' };
    case 'rejected':
      return { title: `${shopName} could not take this order`, detail: 'Nothing to pay. Try another shop nearby.' };
    default:
      return { title: STATUS_LABEL[order.status], detail: '' };
  }
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  codeStrip: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md, backgroundColor: color.leafSoft },
  codeLabel: { fontFamily: font.bold, fontSize: 14.5, color: color.leafInk },
  codeDigits: { fontFamily: font.display, fontSize: 30, letterSpacing: 5, color: color.leafInk },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.leafSoft, alignItems: 'center', justifyContent: 'center' },
  accHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: color.paper },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  hero: { padding: 14, gap: 9, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1.5, borderColor: '#cfe6d7' },
  code: { fontFamily: font.heavy, fontSize: 12.5, letterSpacing: 1, color: color.muted },
  heroTitle: { fontFamily: font.display, fontSize: 22, lineHeight: 28, letterSpacing: -0.5, color: color.text },
  heroDetail: { fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, color: color.muted },
  codeCard: { padding: 16, gap: 6, borderRadius: radius.lg, backgroundColor: color.leafSoft, alignItems: 'center' },
  bigCode: { fontFamily: font.display, fontSize: 42, letterSpacing: 10, color: color.leafInk, marginTop: 4 },
  card: { padding: 14, gap: 10, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  call: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.leaf, alignItems: 'center', justifyContent: 'center' },
  strong: { fontFamily: font.bold, fontSize: 15.5, color: color.text },
  h2: { fontFamily: font.display, fontSize: 18, letterSpacing: -0.4, color: color.text },
  text: { fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, color: color.text },
  small: { fontFamily: font.regular, fontSize: 13, lineHeight: 19, color: color.muted },
  divider: { height: 1, backgroundColor: color.line },
  itemRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  qty: { fontFamily: font.bold, fontSize: 14, color: color.muted, minWidth: 28 },
  itemName: { fontFamily: font.semibold, fontSize: 14.5, color: color.text },
  value: { fontFamily: font.bold, fontSize: 14, color: color.text },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  total: { fontFamily: font.display, fontSize: 21, letterSpacing: -0.5, color: color.text },
  event: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.line, marginTop: 5 },
  radio: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  input: { minHeight: 80, padding: 12, borderRadius: radius.md, borderWidth: 1.5, borderColor: color.line, fontFamily: font.regular, fontSize: 15, color: color.text, textAlignVertical: 'top' },
});
