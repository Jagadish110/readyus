import { useCallback, useEffect } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button } from '@/components/ui';
import { useInbox } from '@/lib/inbox';
import { levelOf, modeForRole, screenFor, type InboxItem } from '@/lib/notifications';
import { formatClock } from '@/lib/orders';
import { useSession } from '@/lib/session';
import { color, font, radius } from '@/lib/theme';

const ICONS: Record<InboxItem['channel'], React.ComponentProps<typeof Ionicons>['name']> = {
  order: 'receipt-outline',
  delivery: 'bicycle-outline',
  payment: 'cash-outline',
  approval: 'shield-checkmark-outline',
  system: 'information-circle-outline',
};

/** "2 min ago", "3:40 pm", "24 Nov". */
function when(iso: string) {
  const date = new Date(iso);
  const minutes = Math.round((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (date.toDateString() === new Date().toDateString()) return formatClock(date);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/** Every notification for this account, newest first, from all three sides (shopping, shop and deliveries). */
export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const { items, unread, loading, refresh, markRead } = useInbox();
  const { setMode } = useSession();

  useFocusEffect(
    useCallback(() => {
      void refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  // Leaving the screen counts as having seen what was on it.
  useEffect(() => () => void (unread > 0 ? markRead() : undefined), [unread, markRead]);

  function open(item: InboxItem) {
    if (!item.read_at) void markRead([item.id]);
    setMode(modeForRole(item.role));
    router.navigate(screenFor(item.role, item.href, item.channel, item.title) as never);
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: color.paper }}
      data={items}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: insets.bottom + 32, gap: 8 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} tintColor={color.leaf} colors={[color.leaf]} />}
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 6 }}>
          <View style={styles.top}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.back}>
              <Ionicons name="chevron-back" size={22} color={color.text} />
            </Pressable>
            {unread > 0 ? <Button label="Mark all read" tone="ghost" onPress={() => void markRead()} style={{ minHeight: 40 }} /> : null}
          </View>
          <Text style={styles.title}>Notifications</Text>
        </View>
      }
      ListEmptyComponent={
        loading ? (
          <ActivityIndicator color={color.leaf} style={{ marginTop: 40 }} />
        ) : (
          <View style={styles.empty}>
            <Ionicons name="notifications-outline" size={40} color={color.faint} />
            <Text style={styles.muted}>No notifications yet. Order updates, new orders and deliveries show up here.</Text>
          </View>
        )
      }
      renderItem={({ item }) => {
        const ring = levelOf(item) === 'ring';
        return (
          <Pressable accessibilityRole="button" onPress={() => open(item)} style={({ pressed }) => [styles.row, !item.read_at && styles.rowUnread, pressed && { opacity: 0.8 }]}>
            <View style={[styles.icon, ring && { backgroundColor: color.brandSoft }]}>
              <Ionicons name={ICONS[item.channel] ?? 'notifications-outline'} size={19} color={ring ? color.brandDark : color.leafInk} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[styles.itemTitle, !item.read_at && { fontFamily: font.heavy }]} numberOfLines={1}>{item.title}</Text>
                {!item.read_at ? <View style={styles.dot} /> : null}
              </View>
              {item.body ? <Text style={styles.body} numberOfLines={2}>{item.body}</Text> : null}
              <Text style={styles.time}>{when(item.created_at)}</Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 28, letterSpacing: -0.8, color: color.text },
  empty: { alignItems: 'center', gap: 10, paddingTop: 40, paddingHorizontal: 20 },
  muted: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.muted, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: radius.md, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  rowUnread: { borderColor: '#cfe6d7', backgroundColor: '#f7fbf8' },
  icon: { width: 38, height: 38, borderRadius: 19, backgroundColor: color.leafSoft, alignItems: 'center', justifyContent: 'center' },
  itemTitle: { flexShrink: 1, fontFamily: font.bold, fontSize: 14.5, color: color.text },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.brand },
  body: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: color.muted },
  time: { fontFamily: font.medium, fontSize: 11.5, color: color.faint, marginTop: 2 },
});
