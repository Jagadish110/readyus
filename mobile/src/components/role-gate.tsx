import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button } from '@/components/ui';
import { MODES } from '@/lib/modes';
import { hasRole, ROLE_FOR_MODE, useSession, type Mode } from '@/lib/session';
import { color, font } from '@/lib/theme';

const NOT_YET: Record<'seller' | 'rider', { title: string; body: string; action: string }> = {
  seller: {
    title: 'Your account is not a shop yet',
    body: 'Apply as a shop. Once Localty approves it, this is where you take orders and manage your menu.',
    action: 'Apply as a shop',
  },
  rider: {
    title: 'You are not a rider yet',
    body: 'Apply to deliver, then type the rider code a shop gives you. The shop assigns you orders.',
    action: 'Apply to deliver',
  },
};

/** Shops and riders must be logged in and hold the role before their screens open. */
export function RoleGate({ mode, children }: { mode: 'seller' | 'rider'; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { session, me, meLoaded, refreshMe, setMode } = useSession();
  if (!session) return <Redirect href={{ pathname: '/sign-in', params: { mode } }} />;
  // The roles are still on their way (the server may be waking up): wait instead of saying "not a shop yet".
  if (!meLoaded) {
    return (
      <View style={[styles.root, { justifyContent: 'center' }]}>
        <ActivityIndicator color={color.brand} size="large" />
      </View>
    );
  }
  if (hasRole(me, ROLE_FOR_MODE[mode])) return <>{children}</>;

  const m = MODES[mode];
  const copy = NOT_YET[mode];
  function back(to: Mode) {
    setMode(to);
    router.replace(to === 'customer' ? '/customer' : '/choose-mode');
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 }]}>
      <View style={[styles.icon, { backgroundColor: m.soft }]}>
        <Ionicons name={m.icon} size={36} color={m.tint} />
      </View>
      <Text style={styles.title}>{copy.title}</Text>
      <Text style={styles.body}>{copy.body}</Text>
      <View style={{ gap: 10, alignSelf: 'stretch', marginTop: 12 }}>
        <Button label={copy.action} tone={mode === 'seller' ? 'brand' : 'leaf'} onPress={() => router.push(mode === 'seller' ? '/apply-shop' : '/apply-rider')} />
        <Button label="Check again" tone="outline" onPress={() => void refreshMe()} />
        <Button label="Shop as a customer instead" tone="ghost" onPress={() => back('customer')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.paper, paddingHorizontal: 24, alignItems: 'center', gap: 10 },
  icon: { width: 76, height: 76, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  title: { textAlign: 'center', fontFamily: font.display, fontSize: 26, lineHeight: 29, letterSpacing: -0.9, color: color.text },
  body: { textAlign: 'center', fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: color.muted },
});
