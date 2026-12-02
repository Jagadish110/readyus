import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTabBarSpace } from '@/components/mode-tabs';
import { Button, Eyebrow } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { MODE_ORDER, MODES } from '@/lib/modes';
import { homeFor, useSession, type Mode } from '@/lib/session';
import { color, font, radius } from '@/lib/theme';

const SITE = (process.env.EXPO_PUBLIC_SITE_URL ?? 'https://www.localty.in').replace(/\/$/, '');

function LinkRow({ icon, title, onPress, first = true }: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; onPress: () => void; first?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, !first && styles.rowLine, pressed && { backgroundColor: color.surfaceSubtle }]}>
      <View style={[styles.rowIcon, { backgroundColor: color.tile }]}>
        <Ionicons name={icon} size={20} color={color.text} />
      </View>
      <Text style={[styles.rowTitle, { flex: 1 }]}>{title}</Text>
      <Ionicons name="chevron-forward" size={18} color={color.faint} />
    </Pressable>
  );
}

/** Profile, mode switcher and log out. The same screen in every mode. */
export function AccountScreen({ mode }: { mode: Mode }) {
  const insets = useSafeAreaInsets();
  const space = useTabBarSpace();
  const { session, me, setMode, signOut, restart } = useSession();
  const name = me?.profile?.full_name || session?.user.user_metadata?.full_name || 'Guest';
  const email = me?.profile?.email ?? session?.user.email ?? null;

  function switchTo(next: Mode) {
    if (next === mode) return;
    setMode(next);
    if (!session && next !== 'customer') router.replace({ pathname: '/sign-in', params: { mode: next } });
    else router.replace(homeFor(next));
  }

  function confirmSignOut() {
    Alert.alert('Log out?', 'You can log back in any time.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: async () => {
          // Leave the tabs first, so a seller or rider screen does not bounce to its login as the session ends.
          restart();
          if (router.canDismiss()) router.dismissAll();
          router.replace('/welcome');
          await signOut();
        },
      },
    ]);
  }

  // Shop owners and delivery partners cannot be deleted at once (open orders, cash, payouts): they ask for closure.
  const closable = Boolean(me?.roles.includes('seller') || me?.roles.includes('delivery'));
  const [closure, setClosure] = useState<{ requested_at: string } | null>(null);
  useEffect(() => {
    if (!session || !closable) return setClosure(null);
    api<{ closure: { requested_at: string } | null }>('/v1/account/closure')
      .then((result) => setClosure(result.closure))
      .catch(() => {});
  }, [session, closable]);

  function requestClosure(lead?: string) {
    Alert.alert(
      'Close your account?',
      `${lead ? `${lead}\n\n` : ''}Your shop is hidden from customers straight away, and a delivery partner stops getting new deliveries. Orders already placed carry on. We settle any open orders, cash and payouts, then delete your account and details within 7 days.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Request closure',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await api<{ closure: { requested_at: string } | null }>('/v1/account/closure', { method: 'POST', body: {} });
              setClosure(result.closure);
              Alert.alert('Request sent', 'We will close your account within 7 days and let you know when it is done.');
            } catch (error) {
              Alert.alert('Request not sent', error instanceof Error ? error.message : 'Please try again.');
            }
          },
        },
      ]
    );
  }

  // Google Play needs accounts to be deletable from inside the app. Same erase as the website's "Delete my account".
  function confirmDelete() {
    if (closable) return requestClosure();
    Alert.alert(
      'Delete your account?',
      'This erases your name, phone, email, addresses and saved items. Past orders stay, without anything that says who you are. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: async () => {
            try {
              await api('/v1/account/delete', { method: 'POST', body: { confirm: 'DELETE' } });
            } catch (error) {
              // The roles on this phone were out of date: this account runs a shop or delivers, so offer closure.
              if (error instanceof ApiError && (error.code === 'HAS_SHOP' || error.code === 'HAS_DELIVERY_PROFILE')) {
                return requestClosure(error.message);
              }
              Alert.alert('Account not deleted', error instanceof Error ? error.message : 'Please try again.');
              return;
            }
            restart();
            if (router.canDismiss()) router.dismissAll();
            router.replace('/welcome');
            await signOut();
            Alert.alert('Account deleted', 'Your details have been erased.');
          },
        },
      ]
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.paper }}
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: space + 24, paddingHorizontal: 20, gap: 22 }}
    >
      <Text style={styles.title}>Account</Text>

      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{String(name).trim().charAt(0).toUpperCase() || 'G'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>{name}</Text>
          <Text style={styles.muted} numberOfLines={1}>{email ?? 'Not logged in'}</Text>
        </View>
      </View>

      {!session ? (
        <Button label="Log in or create an account" onPress={() => router.push({ pathname: '/sign-in', params: { mode } })} />
      ) : null}

      <View style={{ gap: 10 }}>
        <Eyebrow>Use Localty as</Eyebrow>
        <View style={styles.list}>
          {MODE_ORDER.map((key, i) => {
            const m = MODES[key];
            const current = key === mode;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected: current }}
                onPress={() => switchTo(key)}
                style={({ pressed }) => [styles.row, i > 0 && styles.rowLine, pressed && { backgroundColor: color.surfaceSubtle }]}
              >
                <View style={[styles.rowIcon, { backgroundColor: m.soft }]}>
                  <Ionicons name={m.icon} size={20} color={m.tint} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{m.label}</Text>
                  <Text style={styles.muted}>{m.title}</Text>
                </View>
                {current ? (
                  <Ionicons name="checkmark-circle" size={22} color={color.leaf} />
                ) : (
                  <Ionicons name="chevron-forward" size={18} color={color.faint} />
                )}
              </Pressable>
            );
          })}
        </View>
      </View>

      {session && mode === 'customer' ? (
        <View style={styles.list}>
          <LinkRow icon="location-outline" title="Saved addresses" onPress={() => router.push('/addresses')} />
          <LinkRow icon="heart-outline" title="Favourite shops" onPress={() => router.push('/favourites')} first={false} />
        </View>
      ) : null}

      <View style={styles.list}>
        <LinkRow icon="document-text-outline" title="Terms of use" onPress={() => void Linking.openURL(`${SITE}/legal/terms`)} />
        <LinkRow icon="shield-checkmark-outline" title="Privacy policy" onPress={() => void Linking.openURL(`${SITE}/legal/privacy`)} first={false} />
        <LinkRow icon="cash-outline" title="Refunds and cancellations" onPress={() => void Linking.openURL(`${SITE}/legal/refunds`)} first={false} />
      </View>

      <View style={styles.cod}>
        <Ionicons name="cash-outline" size={18} color={color.leafInk} />
        <Text style={styles.codText}>All orders are cash on delivery.</Text>
      </View>

      {session ? <Button label="Log out" tone="outline" onPress={confirmSignOut} /> : null}
      {session ? (
        closure ? (
          <Text style={{ alignSelf: 'center', padding: 10, textAlign: 'center', fontFamily: font.semibold, fontSize: 13.5, color: color.muted }}>
            Account closure requested on {new Date(closure.requested_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}.{'\n'}
            We will close it within 7 days.
          </Text>
        ) : (
          <Pressable accessibilityRole="button" onPress={confirmDelete} style={{ alignSelf: 'center', padding: 10 }}>
            <Text style={{ fontFamily: font.semibold, fontSize: 14, color: color.danger }}>{closable ? 'Close my account' : 'Delete my account'}</Text>
          </Pressable>
        )
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.display, fontSize: 30, letterSpacing: -1.1, color: color.text },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
  },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: color.leaf, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: font.display, fontSize: 22, color: color.white },
  name: { fontFamily: font.displayBold, fontSize: 18, color: color.text, letterSpacing: -0.3 },
  muted: { fontFamily: font.regular, fontSize: 13.5, color: color.muted },
  list: { borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  rowLine: { borderTopWidth: 1, borderTopColor: color.line },
  rowIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontFamily: font.bold, fontSize: 15.5, color: color.text },
  cod: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderRadius: radius.md, backgroundColor: color.leafSoft },
  codText: { fontFamily: font.semibold, fontSize: 13.5, color: color.leafInk },
});
