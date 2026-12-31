import { useCallback } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTabBarSpace } from '@/components/mode-tabs';
import { ProgressBar, StatusBadge, useServerClock } from '@/components/order-bits';
import { NoPhoto } from '@/components/product-bits';
import { Button, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { formatPaise, formatWhen, isActive, type OrderStatus, type PaymentMode } from '@/lib/orders';
import { useSession } from '@/lib/session';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

type ListedOrder = {
  id: string;
  status: OrderStatus;
  payment_mode: PaymentMode;
  total_paise: number;
  accept_deadline_at: string | null;
  created_at: string;
  seller: { shop_name: string } | null;
  order_items: Array<{ name: string; quantity: number; variant_label: string | null; image_url: string | null }>;
};

/** The customer's orders as slim rows: active ones first, refreshed every 15 seconds while one is still moving. */
export default function Orders() {
  const insets = useSafeAreaInsets();
  const space = useTabBarSpace();
  const { session } = useSession();
  const { data, error, loading, refreshing, refresh } = useLoad(
    session ? () => api<{ orders: ListedOrder[]; server_now: string }>('/v1/orders') : null,
    [session?.user.id]
  );
  const now = useServerClock(data?.server_now);
  const anyActive = (data?.orders ?? []).some((o) => isActive(o.status));

  // Fresh on every visit, and every 15 seconds while an order is active.
  useFocusEffect(
    useCallback(() => {
      if (!session) return;
      void refresh();
      if (!anyActive) return;
      const timer = setInterval(() => void refresh(), 15_000);
      return () => clearInterval(timer);
    }, [session, anyActive, refresh])
  );

  if (!session) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <Ionicons name="receipt-outline" size={44} color={color.leaf} />
        <Text style={styles.title}>Your orders</Text>
        <Text style={styles.muted}>Log in to place orders and follow them here.</Text>
        <Button label="Log in" onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'customer' } })} style={{ alignSelf: 'stretch' }} />
      </View>
    );
  }

  const orders = data?.orders ?? [];
  const sections = [
    { title: 'Active', data: orders.filter((o) => isActive(o.status)) },
    { title: 'Past orders', data: orders.filter((o) => !isActive(o.status)) },
  ].filter((section) => section.data.length > 0);

  return (
    <SectionList
      style={{ flex: 1, backgroundColor: color.paper }}
      sections={sections}
      keyExtractor={(o) => o.id}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={{ paddingTop: insets.top + 14, paddingHorizontal: 16, paddingBottom: space + 24 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.leaf} colors={[color.leaf]} />}
      ListHeaderComponent={
        <View style={{ gap: 10 }}>
          <Text style={styles.title}>Orders</Text>
          {error ? <Notice tone="error">{error}</Notice> : null}
        </View>
      }
      renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
      ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      ListEmptyComponent={
        loading ? (
          <ActivityIndicator color={color.leaf} style={{ marginTop: 40 }} />
        ) : (
          <View style={[styles.center, { paddingTop: 40 }]}>
            <Text style={styles.muted}>No orders yet. Your orders appear here the moment you place them.</Text>
            <Button label="Browse shops" onPress={() => router.navigate('/customer')} style={{ alignSelf: 'stretch' }} />
          </View>
        )
      }
      renderItem={({ item }) => <OrderRow order={item} now={now} />}
    />
  );
}

/** One order on about two lines: photo, shop and items, price and status. Active orders add a thin progress bar. */
function OrderRow({ order, now }: { order: ListedOrder; now: number }) {
  const active = isActive(order.status);
  const items = order.order_items ?? [];
  const first = items[0];
  const summary = items.map((i) => `${i.quantity} × ${i.name}`).join(', ');
  const left =
    order.status === 'pending' && order.accept_deadline_at ? Math.max(0, Math.round((new Date(order.accept_deadline_at).getTime() - now) / 1000)) : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Order from ${order.seller?.shop_name ?? 'a shop'}, ${formatPaise(order.total_paise)}`}
      onPress={() => router.push({ pathname: '/order/[id]', params: { id: order.id } })}
      style={({ pressed }) => [styles.row, active && styles.rowActive, pressed && { opacity: 0.85 }]}
    >
      <View style={styles.line}>
        <View style={styles.thumb}>
          {first?.image_url ? <Image source={first.image_url} style={StyleSheet.absoluteFill} contentFit="contain" /> : <NoPhoto name={first?.name ?? order.seller?.shop_name ?? '?'} size={48} />}
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={styles.shop} numberOfLines={1}>{order.seller?.shop_name ?? 'Shop'}</Text>
          <Text style={styles.small} numberOfLines={1}>{summary}</Text>
          <Text style={styles.small}>{formatWhen(order.created_at)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 5 }}>
          <Text style={styles.total}>{formatPaise(order.total_paise)}</Text>
          <StatusBadge status={order.status} />
        </View>
      </View>
      {active ? <ProgressBar status={order.status} /> : null}
      {left !== null ? (
        <Text style={styles.timer}>
          Shop has {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} to accept
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 24, backgroundColor: color.paper },
  title: { fontFamily: font.display, fontSize: 28, letterSpacing: -0.8, color: color.text },
  muted: { fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, color: color.muted, textAlign: 'center' },
  section: { fontFamily: font.heavy, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: color.muted, marginTop: 14, marginBottom: 8 },
  row: { padding: 10, gap: 8, borderRadius: radius.md, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  rowActive: { borderColor: '#cfe6d7', borderWidth: 1.5 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: 48, height: 48, borderRadius: 12, overflow: 'hidden', backgroundColor: color.tile },
  shop: { fontFamily: font.bold, fontSize: 14.5, color: color.text },
  small: { fontFamily: font.medium, fontSize: 12, lineHeight: 17, color: color.muted },
  total: { fontFamily: font.display, fontSize: 15, color: color.text },
  timer: { fontFamily: font.semibold, fontSize: 12, color: color.warning },
});
