import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Bell } from '@/components/bell';
import { PlanCard, ProBadge, type Plan } from '@/components/plan-card';
import { useTabBarSpace } from '@/components/mode-tabs';
import { Button, Eyebrow, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { formatPaise, friendlyError, isActive } from '@/lib/orders';
import { needsDecision, type CashRow, type SellerOrder, type ShopRow, type ShopStatus } from '@/lib/seller';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

const STATUS_COPY: Record<ShopStatus, { label: string; body: string; tone: 'warn' | 'good' | 'bad' }> = {
  pending: { label: 'Under review', body: 'We are reviewing your shop. Customers cannot see it until it is approved.', tone: 'warn' },
  approved: { label: 'Approved', body: 'Your shop is approved. Customers inside your delivery radius can find you while you are open.', tone: 'good' },
  rejected: { label: 'Declined', body: 'This application was declined. Read the note below and apply again with the details fixed.', tone: 'bad' },
};

/** The shop at a glance: open or closed, how many orders are waiting, today's numbers, cash riders still hold. */
export default function SellerDashboard() {
  const insets = useSafeAreaInsets();
  const space = useTabBarSpace();
  const shop = useLoad(() => api<{ shop: ShopRow | null }>('/v1/seller/me'), []);
  const orders = useLoad(() => api<{ orders: SellerOrder[] }>('/v1/seller/orders'), []);
  const cash = useLoad(() => api<{ rows: CashRow[] }>('/v1/seller/cash'), []);
  // Status only; if it fails to load, the dashboard just shows no plan card.
  const plan = useLoad(() => api<{ billing: Plan | null }>('/v1/seller/billing'), []);
  const [saving, setSaving] = useState('');
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);
  const [override, setOverride] = useState<Partial<Pick<ShopRow, 'business_open' | 'auto_accept'>>>({});

  // Fresh whenever the tab is opened.
  useFocusEffect(
    useCallback(() => {
      void shop.refresh();
      void orders.refresh();
      void cash.refresh();
      void plan.refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  const row = shop.data?.shop ?? null;
  const approved = row?.status === 'approved';
  const open = override.business_open ?? row?.business_open ?? false;
  const auto = override.auto_accept ?? row?.auto_accept ?? false;

  const list = orders.data?.orders ?? [];
  const today = new Date().toDateString();
  const todays = list.filter((o) => new Date(o.created_at).toDateString() === today);
  const delivered = todays.filter((o) => o.status === 'delivered');
  const sales = delivered.reduce((sum, o) => sum + o.total_paise, 0);
  const waiting = list.filter(needsDecision).length;
  const inProgress = list.filter((o) => isActive(o.status) && !needsDecision(o)).length;
  const cashRows = cash.data?.rows ?? [];
  const cashTotal = cashRows.reduce((sum, r) => sum + r.cash_paise, 0);

  async function save(key: 'business_open' | 'auto_accept', value: boolean, done: string) {
    setSaving(key);
    setMessage(null);
    setOverride((current) => ({ ...current, [key]: value }));
    try {
      await api('/v1/seller/shop/settings', { body: { [key]: value } });
      setMessage({ tone: 'info', text: done });
      await shop.refresh();
    } catch (failed) {
      setMessage({ tone: 'error', text: friendlyError(failed instanceof Error ? failed.message : null) });
    }
    setOverride((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    setSaving('');
  }

  function confirmCash(agentId: string, name: string, total: number) {
    Alert.alert(`Received ${formatPaise(total)} from ${name}?`, 'Only confirm once the cash is in your hand.', [
      { text: 'Not yet', style: 'cancel' },
      {
        text: 'Yes, received',
        onPress: async () => {
          try {
            await api('/v1/seller/cash/confirm', { body: { agentId } });
          } catch (failed) {
            setMessage({ tone: 'error', text: friendlyError(failed instanceof Error ? failed.message : null) });
          }
          void cash.refresh();
        },
      },
    ]);
  }

  if (shop.loading && !row) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={color.brand} size="large" />
      </View>
    );
  }
  if (shop.error || !row) {
    return (
      <View style={[styles.center, { paddingHorizontal: 24 }]}>
        <Notice tone="error">{shop.error || 'We could not find your shop. If you have applied, it may still be under review.'}</Notice>
        <Button label="Try again" tone="outline" onPress={shop.retry} />
      </View>
    );
  }

  const copy = STATUS_COPY[row.status];
  const refreshing = shop.refreshing || orders.refreshing;
  const byRider = [...new Map(cashRows.map((r) => [r.agent_id, r.rider_name])).entries()].map(([agentId, name]) => ({
    agentId,
    name,
    total: cashRows.filter((r) => r.agent_id === agentId).reduce((sum, r) => sum + r.cash_paise, 0),
    count: cashRows.filter((r) => r.agent_id === agentId).length,
  }));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.paper }}
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: space + 24, gap: 14 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            void shop.refresh();
            void orders.refresh();
            void cash.refresh();
            void plan.refresh();
          }}
          tintColor={color.brand}
          colors={[color.brand]}
        />
      }
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Eyebrow tint={color.brandDark}>Seller dashboard</Eyebrow>
          <Text style={styles.title} numberOfLines={2}>{row.shop_name}</Text>
          {approved && plan.data?.billing?.state === 'active' ? <ProBadge /> : null}
        </View>
        <Bell />
      </View>

      {approved && plan.data?.billing ? <PlanCard plan={plan.data.billing} /> : null}

      <View style={styles.card}>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <View style={[styles.badge, copy.tone === 'good' ? styles.badgeGood : copy.tone === 'bad' ? styles.badgeBad : styles.badgeWarn]}>
            <Text style={[styles.badgeText, { color: copy.tone === 'good' ? color.leafInk : copy.tone === 'bad' ? color.danger : color.warning }]}>{copy.label}</Text>
          </View>
          {approved ? (
            <View style={[styles.badge, open ? styles.badgeGood : styles.badgeNeutral]}>
              <Text style={[styles.badgeText, { color: open ? color.leafInk : color.muted }]}>{open ? 'Open for orders' : 'Closed'}</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.muted}>{copy.body}</Text>
        {row.review_note ? (
          <View style={styles.note}>
            <Text style={styles.noteLabel}>Note from the team</Text>
            <Text style={styles.text}>{row.review_note}</Text>
          </View>
        ) : null}
      </View>

      {approved ? (
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.h2}>Taking orders</Text>
              <Text style={styles.muted}>{open ? 'Customers nearby can order from you.' : 'Closed. Nobody can order until you open.'}</Text>
            </View>
            <Switch
              accessibilityLabel="Open for orders"
              value={open}
              disabled={saving === 'business_open'}
              onValueChange={(value) => save('business_open', value, value ? 'You are open for orders.' : 'You are closed.')}
              trackColor={{ true: color.leaf, false: color.line }}
              thumbColor={color.white}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.h2}>Accept orders for me</Text>
              <Text style={styles.muted}>{auto ? 'New orders are accepted automatically.' : 'You accept or decline each order yourself.'}</Text>
            </View>
            <Switch
              accessibilityLabel="Accept orders automatically"
              value={auto}
              disabled={saving === 'auto_accept'}
              onValueChange={(value) => save('auto_accept', value, value ? 'New orders are now accepted for you.' : 'You will accept each order yourself.')}
              trackColor={{ true: color.leaf, false: color.line }}
              thumbColor={color.white}
            />
          </View>
          {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
        </View>
      ) : null}

      {approved && waiting > 0 ? (
        <Pressable accessibilityRole="button" onPress={() => router.navigate('/seller/orders')} style={styles.alert}>
          <Ionicons name="notifications" size={22} color={color.white} />
          <View style={{ flex: 1 }}>
            <Text style={styles.alertTitle}>{waiting} {waiting === 1 ? 'order needs' : 'orders need'} your decision</Text>
            <Text style={styles.alertSub}>Accept within 5 minutes or it is cancelled.</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={color.white} />
        </Pressable>
      ) : null}

      <View style={styles.stats}>
        <Stat label="Orders today" value={String(todays.length)} />
        <Stat label="Delivered today" value={String(delivered.length)} />
        <Stat label="Sales today" value={formatPaise(sales)} />
      </View>
      <View style={styles.stats}>
        <Stat label="Need a decision" value={String(waiting)} tone={waiting > 0 ? 'hot' : undefined} />
        <Stat label="In progress" value={String(inProgress)} />
        <Stat label="Cash with riders" value={formatPaise(cashTotal)} />
      </View>

      <View style={styles.card}>
        <Text style={styles.h2}>Manage your shop</Text>
        <ManageRow icon="storefront-outline" title="Shop settings" body="Banner and photo, hours, delivery fee, radius and location" onPress={() => router.push('/shop-settings')} />
        <View style={styles.divider} />
        <ManageRow icon="bicycle-outline" title="Delivery team" body="Make rider codes and see your riders" onPress={() => router.push('/delivery-team')} />
      </View>

      {byRider.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.h2}>Cash riders still hold</Text>
          <Text style={styles.muted}>Riders collect cash from customers. Mark it received when they hand it over.</Text>
          {byRider.map((rider) => (
            <View key={rider.agentId} style={styles.cashRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.strong}>{rider.name}</Text>
                <Text style={styles.muted}>{rider.count} {rider.count === 1 ? 'order' : 'orders'} · {formatPaise(rider.total)}</Text>
              </View>
              <Button label="Received" tone="leaf" onPress={() => confirmCash(rider.agentId, rider.name, rider.total)} style={{ minHeight: 44, paddingHorizontal: 18 }} />
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

function ManageRow({ icon, title, body, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; body: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.manage, pressed && { opacity: 0.7 }]}>
      <View style={styles.manageIcon}>
        <Ionicons name={icon} size={20} color={color.brandDark} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.strong}>{title}</Text>
        <Text style={styles.muted}>{body}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={color.faint} />
    </Pressable>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'hot' }) {
  return (
    <View style={[styles.stat, tone === 'hot' && { backgroundColor: color.brandSoft, borderColor: '#ffd3c5' }]}>
      <Text style={[styles.statValue, tone === 'hot' && { color: color.brandDark }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: color.paper },
  title: { fontFamily: font.display, fontSize: 30, lineHeight: 33, letterSpacing: -1.1, color: color.text, marginTop: 4 },
  card: { padding: 16, gap: 12, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  h2: { fontFamily: font.display, fontSize: 17, letterSpacing: -0.4, color: color.text },
  strong: { fontFamily: font.bold, fontSize: 15.5, color: color.text },
  text: { fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, color: color.text },
  muted: { fontFamily: font.regular, fontSize: 13.5, lineHeight: 19, color: color.muted },
  badge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: radius.pill },
  badgeGood: { backgroundColor: color.leafSoft },
  badgeWarn: { backgroundColor: color.warningSoft },
  badgeBad: { backgroundColor: '#fdecef' },
  badgeNeutral: { backgroundColor: color.tile },
  badgeText: { fontFamily: font.heavy, fontSize: 12.5 },
  note: { padding: 12, gap: 4, borderRadius: radius.md, backgroundColor: color.tile },
  noteLabel: { fontFamily: font.heavy, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', color: color.leafInk },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { height: 1, backgroundColor: color.line },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: radius.lg, backgroundColor: color.brand },
  alertTitle: { fontFamily: font.heavy, fontSize: 15.5, color: color.white },
  alertSub: { fontFamily: font.medium, fontSize: 12.5, color: 'rgba(255,255,255,0.9)' },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, padding: 12, gap: 4, borderRadius: radius.md, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  statValue: { fontFamily: font.display, fontSize: 21, letterSpacing: -0.6, color: color.text },
  statLabel: { fontFamily: font.semibold, fontSize: 11.5, lineHeight: 15, color: color.muted },
  manage: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  manageIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: color.brandSoft, alignItems: 'center', justifyContent: 'center' },
  cashRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 4 },
});
