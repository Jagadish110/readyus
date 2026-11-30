import { useCallback } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTabBarSpace } from '@/components/mode-tabs';
import { Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { formatPaise, formatWhen } from '@/lib/orders';
import { addressLine } from '@/lib/seller';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

type Done = {
  order_id: string;
  cash_due_paise: number;
  delivered_at: string | null;
  order: { order_code: string; delivery_address: { line1?: string; line2?: string; landmark?: string; city?: string; pincode?: string } | null; seller: { shop_name: string } };
};

/** The last deliveries, and the cash still to hand back to shops. */
export default function RiderHistory() {
  const insets = useSafeAreaInsets();
  const space = useTabBarSpace();
  const { data, error, loading, refreshing, refresh } = useLoad(
    () => api<{ history: Done[]; cash: Array<{ shop_name: string; orders: number; cash_paise: number }> }>('/v1/rider/deliveries'),
    []
  );
  useFocusEffect(
    useCallback(() => {
      void refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );
  const cashTotal = (data?.cash ?? []).reduce((sum, r) => sum + r.cash_paise, 0);

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: color.paper }}
      data={data?.history ?? []}
      keyExtractor={(d) => d.order_id}
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: space + 24, gap: 10 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.saffron} colors={[color.saffron]} />}
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 6 }}>
          <Text style={styles.title}>History</Text>
          {error ? <Notice tone="error">{error}</Notice> : null}
          <View style={styles.cashCard}>
            <Text style={styles.small}>Cash you still hold for shops</Text>
            <Text style={styles.cash}>{formatPaise(cashTotal)}</Text>
            {(data?.cash ?? []).map((row) => (
              <Text key={row.shop_name} style={styles.small}>{row.shop_name} · {row.orders} {row.orders === 1 ? 'order' : 'orders'} · {formatPaise(row.cash_paise)}</Text>
            ))}
          </View>
        </View>
      }
      ListEmptyComponent={loading ? <ActivityIndicator color={color.saffron} style={{ marginTop: 30 }} /> : <Text style={[styles.small, { textAlign: 'center', marginTop: 24 }]}>No deliveries yet.</Text>}
      renderItem={({ item }) => (
        <View style={styles.row}>
          <View style={styles.icon}>
            <Ionicons name="checkmark" size={20} color={color.success} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.name}>{item.order.seller.shop_name} · #{item.order.order_code}</Text>
            <Text style={styles.small} numberOfLines={1}>{addressLine(item.order.delivery_address)}</Text>
            <Text style={styles.small}>{item.delivered_at ? formatWhen(item.delivered_at) : ''}</Text>
          </View>
          {item.cash_due_paise > 0 ? <Text style={styles.amount}>{formatPaise(item.cash_due_paise)}</Text> : null}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.display, fontSize: 30, letterSpacing: -1.1, color: color.text },
  small: { fontFamily: font.regular, fontSize: 13, lineHeight: 19, color: color.muted },
  cashCard: { padding: 16, gap: 4, borderRadius: radius.lg, backgroundColor: color.warningSoft },
  cash: { fontFamily: font.display, fontSize: 30, letterSpacing: -1, color: color.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  icon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#e6f6ee', alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: font.bold, fontSize: 14.5, color: color.text },
  amount: { fontFamily: font.display, fontSize: 16, color: color.text },
});
