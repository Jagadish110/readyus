import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTabBarSpace } from '@/components/mode-tabs';
import { AcceptTimer, StatusBadge, useServerClock } from '@/components/order-bits';
import { Button, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { extrasSummary } from '@/lib/format';
import { formatClock, formatPaise, friendlyError, isEnded, PAID_BY, type OrderStatus } from '@/lib/orders';
import {
  addressLine,
  cashAtDoor,
  DECLINE_REASONS,
  fullyPaidOnline,
  needsDecision,
  type Partner,
  type SellerOrder,
} from '@/lib/seller';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

const SELLER_ERRORS: Record<string, string> = {
  ORDER_NOT_DECIDABLE: 'This order has already been handled.',
  ORDER_TIMED_OUT: 'Too late: the 5-minute window to accept this order has passed, so the customer has been told it was cancelled.',
  NO_CLAIM_TO_VERIFY: 'There is no payment waiting to be checked.',
  ORDER_NOT_READY: 'This order is not ready for pickup yet.',
  RIDER_NOT_IN_TEAM: 'That rider is not on your delivery team. Add them with a rider code first.',
  ORDER_ALREADY_PICKED_UP: 'The rider has already picked this order up, so it cannot be reassigned.',
  SELLER_PROFILE_REQUIRED: 'Only the shop can do that.',
  ONLINE_PAYMENT_NOT_VERIFIED: 'The online payment for this order has not been confirmed yet.',
};
const explain = (failed: unknown) => {
  const message = failed instanceof Error ? failed.message : '';
  const code = Object.keys(SELLER_ERRORS).find((key) => message.includes(key));
  return code ? SELLER_ERRORS[code]! : friendlyError(message);
};

/**
 * The shop's order board, like the website's: orders to decide on, then the kitchen, then ready for a rider,
 * then on the road, then the last few that ended. Refreshes every 6 seconds while it is open.
 */
export default function SellerOrders() {
  const insets = useSafeAreaInsets();
  const space = useTabBarSpace();
  const { data, error, loading, refreshing, refresh } = useLoad(() => api<{ orders: SellerOrder[]; server_now: string }>('/v1/seller/orders'), []);
  const team = useLoad(() => api<{ partners: Partner[] }>('/v1/seller/fleet'), []);
  const now = useServerClock(data?.server_now);
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const [declining, setDeclining] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      void team.refresh();
      const timer = setInterval(() => void refresh(), 6_000);
      return () => clearInterval(timer);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  async function act(key: string, path: string, body: unknown) {
    setBusy(key);
    setProblem('');
    try {
      await api(path, { body });
    } catch (failed) {
      setProblem(explain(failed));
    }
    setBusy('');
    await refresh();
  }

  const groups = useMemo(() => {
    const orders = data?.orders ?? [];
    const in_ = (...statuses: OrderStatus[]) => orders.filter((o) => statuses.includes(o.status));
    return {
      decide: orders.filter(needsDecision),
      verify: in_('customer_claimed_paid'),
      waitingPay: in_('payment_required', 'payment_rejected'),
      kitchen: in_('accepted', 'preparing'),
      ready: in_('packed'),
      onWay: in_('assigned', 'out_for_delivery'),
      recent: orders.filter((o) => isEnded(o.status) || o.status === 'delivered').slice(0, 8),
    };
  }, [data?.orders]);
  const partners = team.data?.partners ?? [];
  const nothing = !groups.decide.length && !groups.verify.length && !groups.waitingPay.length && !groups.kitchen.length && !groups.ready.length && !groups.onWay.length;

  function cancel(order: SellerOrder) {
    Alert.alert(`Cancel order #${order.order_code}?`, fullyPaidOnline(order) ? 'The customer’s online payment is refunded. The rider, if any, is freed.' : 'The customer is told, and the rider, if any, is freed.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Cancel order', style: 'destructive', onPress: () => void act(`cancel-${order.id}`, `/v1/seller/orders/${order.id}/cancel`, { reason: 'The shop could not make this order' }) },
    ]);
  }

  if (loading && !data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={color.brand} size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.paper }}
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: space + 24, gap: 18 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { void refresh(); void team.refresh(); }} tintColor={color.brand} colors={[color.brand]} />}
    >
      <Text style={styles.title}>Orders</Text>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {problem ? <Notice tone="error">{problem}</Notice> : null}
      {nothing && !error ? <Text style={styles.empty}>No orders in progress. New orders appear here the moment a customer places one, and the phone rings.</Text> : null}

      <Group title="Needs your decision" count={groups.decide.length} hot>
        {groups.decide.map((order) => (
          <OrderCard key={order.id} order={order} now={now}>
            <AcceptTimer deadline={order.accept_deadline_at} now={now} />
            {declining === order.id ? (
              <View style={{ gap: 8 }}>
                <Text style={styles.strong}>Why are you declining? The customer sees this.</Text>
                {DECLINE_REASONS.map((reason) => (
                  <Button
                    key={reason}
                    label={reason}
                    tone="outline"
                    busy={busy === `dec-${order.id}`}
                    onPress={() => {
                      setDeclining(null);
                      void act(`dec-${order.id}`, `/v1/seller/orders/${order.id}/decide`, { accept: false, reason });
                    }}
                  />
                ))}
                <Button label="Back" tone="ghost" onPress={() => setDeclining(null)} />
              </View>
            ) : (
              <View style={styles.actions}>
                <Button label="Accept order" tone="brand" busy={busy === `acc-${order.id}`} onPress={() => act(`acc-${order.id}`, `/v1/seller/orders/${order.id}/decide`, { accept: true, reason: '' })} style={{ flex: 1 }} />
                <Button label="Decline" tone="outline" onPress={() => setDeclining(order.id)} />
              </View>
            )}
          </OrderCard>
        ))}
      </Group>

      <Group title="Check the payment" count={groups.verify.length}>
        {groups.verify.map((order) => (
          <OrderCard key={order.id} order={order} now={now} note={`Customer says they paid ${formatPaise(order.required_online_paise)} by UPI. Check your UPI app before confirming.`}>
            <View style={styles.actions}>
              <Button label="Payment received" busy={busy === `pay-${order.id}`} onPress={() => act(`pay-${order.id}`, `/v1/seller/orders/${order.id}/verify-payment`, { accept: true })} style={{ flex: 1 }} />
              <Button label="Not received" tone="outline" busy={busy === `nopay-${order.id}`} onPress={() => act(`nopay-${order.id}`, `/v1/seller/orders/${order.id}/verify-payment`, { accept: false })} />
            </View>
          </OrderCard>
        ))}
      </Group>

      <Group title="Waiting for the customer to pay" count={groups.waitingPay.length}>
        {groups.waitingPay.map((order) => (
          <OrderCard key={order.id} order={order} now={now} note="Accepted. They start once the customer pays; if the timer runs out the order is cancelled." compact />
        ))}
      </Group>

      <Group title="Preparing" count={groups.kitchen.length}>
        {groups.kitchen.map((order) => (
          <OrderCard key={order.id} order={order} now={now}>
            <View style={styles.actions}>
              {order.status === 'accepted' ? (
                <Button label="Start preparing" busy={busy === `prep-${order.id}`} onPress={() => act(`prep-${order.id}`, `/v1/seller/orders/${order.id}/stage`, { stage: 'preparing' })} style={{ flex: 1 }} />
              ) : (
                <Button label="Mark ready for pickup" busy={busy === `ready-${order.id}`} onPress={() => act(`ready-${order.id}`, `/v1/seller/orders/${order.id}/stage`, { stage: 'packed' })} style={{ flex: 1 }} />
              )}
              <Button label="Cancel" tone="outline" onPress={() => cancel(order)} />
            </View>
          </OrderCard>
        ))}
      </Group>

      <Group title="Ready: choose who delivers" count={groups.ready.length}>
        {groups.ready.map((order) => (
          <OrderCard key={order.id} order={order} now={now} note="Packed. Choose a rider from your team to take it.">
            <RiderPicker partners={partners} busy={busy === `assign-${order.id}`} onAssign={(agentId) => act(`assign-${order.id}`, `/v1/seller/orders/${order.id}/assign`, { agentId })} />
            <Button label="Cancel order" tone="ghost" onPress={() => cancel(order)} />
          </OrderCard>
        ))}
      </Group>

      <Group title="On the road" count={groups.onWay.length}>
        {groups.onWay.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            now={now}
            note={
              order.status === 'assigned'
                ? `${order.delivery?.name ?? 'A rider'} is on the way to collect it. You can still change the rider until it is picked up.`
                : `${order.delivery?.name ?? 'A rider'} has it and is delivering. They hand over cash at the door.`
            }
          >
            {order.status === 'assigned' ? (
              <>
                <RiderPicker partners={partners} current={order.delivery?.agent_id} busy={busy === `assign-${order.id}`} onAssign={(agentId) => act(`assign-${order.id}`, `/v1/seller/orders/${order.id}/assign`, { agentId })} />
                <Button label="Cancel order" tone="ghost" onPress={() => cancel(order)} />
              </>
            ) : null}
            {order.delivery?.phone ? <Button label={`Call ${order.delivery.name}`} tone="outline" icon={<Ionicons name="call-outline" size={17} color={color.text} />} onPress={() => void Linking.openURL(`tel:${order.delivery!.phone}`)} /> : null}
          </OrderCard>
        ))}
      </Group>

      {groups.recent.length > 0 ? (
        <Group title="Recently finished" count={groups.recent.length}>
          {groups.recent.map((order) => (
            <OrderCard key={order.id} order={order} now={now} compact />
          ))}
        </Group>
      ) : null}
    </ScrollView>
  );
}

function Group({ title, count, hot, children }: { title: string; count: number; hot?: boolean; children: ReactNode }) {
  if (count === 0) return null;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={styles.h2}>{title}</Text>
        <View style={[styles.count, hot && { backgroundColor: color.brand }]}>
          <Text style={[styles.countText, hot && { color: color.white }]}>{count}</Text>
        </View>
      </View>
      {children}
    </View>
  );
}

/** Where the order goes, right under the customer's name, with a button that opens the pin in Maps. */
function DeliverTo({ order }: { order: SellerOrder }) {
  const line = addressLine(order.delivery_address);
  const pin = order.customer_pin;
  const hasPin = pin?.lat != null && pin?.lng != null;
  function openMap() {
    const url = hasPin
      ? `https://www.google.com/maps/search/?api=1&query=${pin!.lat},${pin!.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(line)}`;
    void Linking.openURL(url);
  }
  if (!line && !hasPin) return null;
  return (
    <View style={styles.deliverTo}>
      <Ionicons name="location" size={18} color={color.brandDark} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.deliverLabel}>Deliver to</Text>
        <Text style={styles.deliverText}>{line || 'Pinned location'}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Open the customer's location in Maps" onPress={openMap} style={styles.mapButton}>
        <Ionicons name="map-outline" size={15} color={color.leafInk} />
        <Text style={styles.mapText}>Map</Text>
      </Pressable>
    </View>
  );
}

function OrderCard({ order, now, note, compact, children }: { order: SellerOrder; now: number; note?: string; compact?: boolean; children?: ReactNode }) {
  const items = order.order_items ?? [];
  const cash = cashAtDoor(order);
  const paid = fullyPaidOnline(order);
  const live = !isEnded(order.status) && order.status !== 'delivered';
  return (
    <View style={[styles.card, needsDecision(order) && { borderColor: color.brand, borderWidth: 1.5 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>{order.customer_name || order.delivery_address?.recipient || 'Customer'}</Text>
          <Text style={styles.muted}>#{order.order_code} · {formatClock(new Date(order.created_at))}</Text>
        </View>
        <StatusBadge status={order.status} />
      </View>

      {live && order.delivery_address ? <DeliverTo order={order} /> : null}

      {!compact ? (
        <>
          <View style={{ gap: 6 }}>
            {items.map((item, index) => (
              <View key={index} style={styles.itemRow}>
                <Text style={styles.qty}>{item.quantity} ×</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{item.name}{item.variant_label ? ` (${item.variant_label})` : ''}</Text>
                  {extrasSummary(item.extras) ? <Text style={styles.muted}>{extrasSummary(item.extras)}</Text> : null}
                  {item.combo_items?.length ? <Text style={styles.muted}>{item.combo_items.map((c) => (c.qty > 1 ? `${c.qty} × ${c.name}` : c.name)).join(' + ')}</Text> : null}
                </View>
                <Text style={styles.value}>{formatPaise(item.line_total_paise)}</Text>
              </View>
            ))}
          </View>
          {order.customer_note ? (
            <View style={styles.noteBox}>
              <Text style={styles.noteLabel}>Customer note</Text>
              <Text style={styles.text}>{order.customer_note}</Text>
            </View>
          ) : null}
          {live && order.customer_phone ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Call the customer on ${order.customer_phone}`} onPress={() => void Linking.openURL(`tel:${order.customer_phone}`)} style={styles.call}>
              <Ionicons name="call" size={16} color={color.leafInk} />
              <Text style={styles.callText}>Call customer · {order.customer_phone}</Text>
            </Pressable>
          ) : null}
        </>
      ) : null}

      <View style={styles.totalRow}>
        <Text style={styles.muted}>{PAID_BY[order.payment_mode]}</Text>
        <Text style={styles.total}>{formatPaise(order.total_paise)}</Text>
      </View>
      {live ? (
        <Text style={[styles.cash, paid && { color: color.leafInk, backgroundColor: color.leafSoft }]}>
          {paid ? 'Paid online. Nothing to collect at the door.' : `Rider collects ${formatPaise(cash)} in cash at the door.`}
        </Text>
      ) : null}
      {note ? <Text style={styles.muted}>{note}</Text> : null}
      {children}
    </View>
  );
}

function RiderPicker({ partners, current, busy, onAssign }: { partners: Partner[]; current?: string; busy: boolean; onAssign: (agentId: string) => void }) {
  if (partners.length === 0) {
    return <Notice tone="error">You have no riders on your team yet. Create a rider code on the website (Business → Delivery team), have your rider enter it in the Rider mode of this app, then come back to assign this order.</Notice>;
  }
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.strong}>{current ? 'Change rider' : 'Assign a rider'}</Text>
      {partners.map((partner) => {
        const isCurrent = partner.agent_id === current;
        return (
          <Pressable
            key={partner.id}
            accessibilityRole="button"
            disabled={busy || isCurrent}
            onPress={() => onAssign(partner.agent_id)}
            style={({ pressed }) => [styles.rider, isCurrent && { borderColor: color.leaf, backgroundColor: color.leafSoft }, pressed && { opacity: 0.8 }]}
          >
            <View style={styles.riderIcon}>
              <Ionicons name="bicycle" size={20} color={color.saffron} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.strong}>{partner.agent?.full_name ?? 'Rider'}</Text>
              <Text style={styles.muted}>{[partner.agent?.vehicle, partner.agent?.phone].filter(Boolean).join(' · ')}</Text>
            </View>
            {busy ? <ActivityIndicator color={color.brand} /> : <Text style={styles.pick}>{isCurrent ? 'Assigned' : 'Assign'}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.paper },
  title: { fontFamily: font.display, fontSize: 30, letterSpacing: -1.1, color: color.text },
  empty: { fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, color: color.muted, padding: 18, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  h2: { fontFamily: font.display, fontSize: 19, letterSpacing: -0.5, color: color.text },
  count: { minWidth: 24, height: 24, paddingHorizontal: 7, borderRadius: 12, backgroundColor: color.tile, alignItems: 'center', justifyContent: 'center' },
  countText: { fontFamily: font.heavy, fontSize: 12.5, color: color.text },
  card: { padding: 14, gap: 12, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  name: { fontFamily: font.displayBold, fontSize: 17, letterSpacing: -0.3, color: color.text },
  strong: { fontFamily: font.bold, fontSize: 14.5, color: color.text },
  text: { fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, color: color.text },
  muted: { fontFamily: font.regular, fontSize: 13, lineHeight: 19, color: color.muted },
  itemRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  qty: { fontFamily: font.heavy, fontSize: 14, color: color.brandDark, minWidth: 30 },
  itemName: { fontFamily: font.semibold, fontSize: 14.5, color: color.text },
  value: { fontFamily: font.bold, fontSize: 13.5, color: color.text },
  noteBox: { padding: 10, gap: 2, borderRadius: radius.md, backgroundColor: color.warningSoft },
  noteLabel: { fontFamily: font.heavy, fontSize: 10.5, letterSpacing: 1.2, textTransform: 'uppercase', color: color.warning },
  deliverTo: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 10, borderRadius: radius.md, backgroundColor: color.paper },
  deliverLabel: { fontFamily: font.bold, fontSize: 11.5, letterSpacing: 0.6, color: color.muted, textTransform: 'uppercase' },
  deliverText: { fontFamily: font.semibold, fontSize: 14, lineHeight: 19, color: color.text },
  mapButton: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: color.leafSoft },
  mapText: { fontFamily: font.bold, fontSize: 13, color: color.leafInk },
  call: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.pill, backgroundColor: color.leafSoft },
  callText: { fontFamily: font.bold, fontSize: 13.5, color: color.leafInk },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: 10, borderTopWidth: 1, borderTopColor: color.line },
  total: { fontFamily: font.display, fontSize: 19, color: color.text },
  cash: { fontFamily: font.semibold, fontSize: 13, color: color.brandDark, backgroundColor: color.brandSoft, padding: 10, borderRadius: radius.md, overflow: 'hidden' },
  actions: { flexDirection: 'row', gap: 10 },
  rider: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md, borderWidth: 1.5, borderColor: color.line, backgroundColor: color.surface },
  riderIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.warningSoft, alignItems: 'center', justifyContent: 'center' },
  pick: { fontFamily: font.heavy, fontSize: 13.5, color: color.brandDark },
});
