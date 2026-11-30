import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { RadiusPicker } from '@/components/location-bits';
import { Button, Eyebrow, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { useLocation } from '@/lib/location';
import { useSession } from '@/lib/session';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

type Address = {
  id: string;
  label: string;
  recipient: string;
  line1: string;
  line2: string;
  landmark: string;
  city: string;
  pincode: string;
  is_default: boolean;
  location: { type: 'Point'; coordinates: [number, number] } | null;
};

/** Change where to deliver: the phone's position, a saved address, and how far to look. */
export default function LocationScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const { location, status, error, useCurrent, useAddress, radiusKm, setRadius, openSettings } = useLocation();
  const saved = useLoad(session ? () => api<{ addresses: Address[] }>('/v1/addresses') : null, [session?.user.id]);

  async function current() {
    await useCurrent();
  }

  function pick(address: Address) {
    if (!address.location) return;
    const [lng, lat] = address.location.coordinates;
    useAddress({ lat, lng, label: address.label || address.line1 });
    router.back();
  }

  const blocked = status === 'denied' && error.includes('Settings');

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.paper }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32, paddingHorizontal: 20, gap: 18 }}
    >
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/customer'))} style={styles.back}>
        <Ionicons name="chevron-back" size={22} color={color.text} />
      </Pressable>
      <Eyebrow>Delivery location</Eyebrow>
      <Text style={styles.title}>Where should we deliver?</Text>
      {location ? (
        <View style={styles.now}>
          <Ionicons name="location" size={20} color={color.leaf} />
          <View style={{ flex: 1 }}>
            <Text style={styles.small}>Delivering to</Text>
            <Text style={styles.nowText}>{location.label}</Text>
          </View>
        </View>
      ) : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      {blocked ? (
        <Button label="Open Settings" onPress={openSettings} />
      ) : (
        <Button
          label={status === 'locating' ? 'Finding your location…' : 'Use my current location'}
          busy={status === 'locating'}
          icon={<Ionicons name="navigate" size={18} color={color.white} />}
          onPress={async () => {
            await current();
          }}
        />
      )}
      {location && status === 'ready' && location.source === 'device' ? (
        <Button label="Done" tone="outline" onPress={() => router.back()} />
      ) : null}

      <RadiusPicker value={radiusKm} onChange={setRadius} />

      <View style={{ gap: 10 }}>
        <Eyebrow>Saved addresses</Eyebrow>
        {!session ? (
          <View style={styles.card}>
            <Text style={styles.muted}>Log in to use the addresses saved on your account.</Text>
            <Button label="Log in" tone="outline" onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'customer' } })} />
          </View>
        ) : saved.loading ? (
          <ActivityIndicator color={color.leaf} />
        ) : saved.error ? (
          <Notice tone="error">{saved.error}</Notice>
        ) : (saved.data?.addresses.length ?? 0) === 0 ? (
          <View style={styles.card}>
            <Text style={styles.muted}>No saved addresses yet. You can add one at checkout.</Text>
          </View>
        ) : (
          saved.data!.addresses.map((address) => (
            <Pressable
              key={address.id}
              accessibilityRole="button"
              disabled={!address.location}
              onPress={() => pick(address)}
              style={({ pressed }) => [styles.address, pressed && { backgroundColor: color.surfaceSubtle }]}
            >
              <Ionicons name={address.label.toLowerCase() === 'work' ? 'briefcase-outline' : 'home-outline'} size={20} color={color.leafInk} />
              <View style={{ flex: 1 }}>
                <Text style={styles.addressLabel}>
                  {address.label || 'Address'}
                  {address.is_default ? <Text style={styles.small}>  · Default</Text> : null}
                </Text>
                <Text style={styles.small} numberOfLines={2}>
                  {[address.line1, address.line2, address.landmark, address.city, address.pincode].filter(Boolean).join(', ')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={color.faint} />
            </Pressable>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 30, lineHeight: 33, letterSpacing: -1.1, color: color.text, marginTop: -8 },
  now: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: color.leafSoft },
  nowText: { fontFamily: font.bold, fontSize: 15.5, color: color.text },
  small: { fontFamily: font.regular, fontSize: 13, color: color.muted },
  muted: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.muted },
  card: { padding: 16, gap: 12, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  address: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  addressLabel: { fontFamily: font.bold, fontSize: 15, color: color.text },
});
