import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button, Eyebrow, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { friendlyError, formatWhen } from '@/lib/orders';
import type { Partner } from '@/lib/seller';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

type Invite = { id: string; code: string; expires_at: string; used_at: string | null };

/** The shop's own riders. A rider joins by typing a code the shop made here; then the shop can assign them orders. */
export default function DeliveryTeam() {
  const insets = useSafeAreaInsets();
  const { data, error, loading, refreshing, refresh } = useLoad(() => api<{ partners: Partner[]; invites: Invite[] }>('/v1/seller/fleet'), []);
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');

  async function run(key: string, path: string, body: unknown) {
    setBusy(key);
    setProblem('');
    try {
      await api(path, { body });
    } catch (failed) {
      setProblem(friendlyError(failed instanceof Error ? failed.message : null));
    }
    setBusy('');
    await refresh();
  }

  function remove(partner: Partner) {
    Alert.alert(`Remove ${partner.agent?.full_name ?? 'this rider'}?`, 'They stop getting your orders. Past deliveries stay on record.', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => void run(`rm-${partner.id}`, `/v1/seller/fleet/${partner.id}/remove`, {}) },
    ]);
  }

  const now = Date.now();
  const open = (data?.invites ?? []).filter((invite) => !invite.used_at && new Date(invite.expires_at).getTime() > now);
  return (
    <ScrollView
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 40, gap: 16 }}
      style={{ backgroundColor: color.paper }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.brand} colors={[color.brand]} />}
    >
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}>
        <Ionicons name="chevron-back" size={22} color={color.text} />
      </Pressable>
      <View>
        <Eyebrow tint={color.brandDark}>Your riders</Eyebrow>
        <Text style={styles.title}>Delivery team</Text>
        <Text style={styles.muted}>Make a code, send it to your rider. They choose Rider in the Localty app, apply to deliver, and type the code. Then you can assign them orders.</Text>
      </View>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {problem ? <Notice tone="error">{problem}</Notice> : null}

      <Button label="Make a rider code" tone="brand" busy={busy === 'invite'} icon={<Ionicons name="key-outline" size={18} color={color.white} />} onPress={() => run('invite', '/v1/seller/fleet/invites', {})} />

      {open.length > 0 ? (
        <View style={{ gap: 10 }}>
          <Text style={styles.h2}>Codes waiting to be used</Text>
          {open.map((invite) => (
            <View key={invite.id} style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text accessibilityLabel={`Code ${invite.code.split('').join(' ')}`} style={styles.code}>{invite.code}</Text>
                <Text style={styles.small}>Works until {formatWhen(invite.expires_at)}</Text>
              </View>
              <Button label="Share" tone="outline" icon={<Ionicons name="share-outline" size={17} color={color.text} />} onPress={() => void Share.share({ message: `Your Localty rider code is ${invite.code}. Open the Localty app, choose Rider, and enter this code.` })} style={{ minHeight: 44, paddingHorizontal: 16 }} />
            </View>
          ))}
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        <Text style={styles.h2}>Riders on your team</Text>
        {loading && !data ? <ActivityIndicator color={color.brand} /> : null}
        {data && data.partners.length === 0 ? <Text style={styles.muted}>No riders yet.</Text> : null}
        {(data?.partners ?? []).map((partner) => (
          <View key={partner.id} style={styles.card}>
            <View style={styles.avatar}>
              <Ionicons name="bicycle" size={22} color={color.saffron} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.strong}>{partner.agent?.full_name ?? 'Rider'}</Text>
              <Text style={styles.small}>{[partner.agent?.vehicle, partner.agent?.phone].filter(Boolean).join(' · ')}</Text>
            </View>
            {partner.agent?.phone ? (
              <Pressable accessibilityRole="button" accessibilityLabel={`Call ${partner.agent.full_name}`} onPress={() => void Linking.openURL(`tel:${partner.agent!.phone}`)} style={styles.iconBtn}>
                <Ionicons name="call-outline" size={18} color={color.leafInk} />
              </Pressable>
            ) : null}
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${partner.agent?.full_name}`} onPress={() => remove(partner)} style={styles.iconBtn}>
              <Ionicons name="person-remove-outline" size={18} color={color.danger} />
            </Pressable>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 30, letterSpacing: -1.1, color: color.text, marginTop: 4 },
  muted: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.muted, marginTop: 6 },
  h2: { fontFamily: font.display, fontSize: 18, letterSpacing: -0.4, color: color.text },
  strong: { fontFamily: font.bold, fontSize: 15, color: color.text },
  small: { fontFamily: font.regular, fontSize: 12.5, lineHeight: 18, color: color.muted },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  code: { fontFamily: font.display, fontSize: 28, letterSpacing: 5, color: color.leafInk },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: color.warningSoft, alignItems: 'center', justifyContent: 'center' },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.tile, alignItems: 'center', justifyContent: 'center' },
});
