import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button, Eyebrow, Field, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { friendlyError } from '@/lib/orders';
import { useSession } from '@/lib/session';
import { color, font, radius } from '@/lib/theme';

const VEHICLES = ['Bike', 'Scooter', 'Cycle', 'Auto', 'On foot'];

/** "Apply to deliver", the same three questions as the website's /delivery/apply. */
export default function ApplyRider() {
  const insets = useSafeAreaInsets();
  const { me, refreshMe } = useSession();
  const [fullName, setFullName] = useState(me?.profile?.full_name ?? '');
  const [phone, setPhone] = useState(me?.profile?.phone ?? '');
  const [vehicle, setVehicle] = useState('Bike');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    setError('');
    if (fullName.trim().length < 2) return setError('Enter your full name.');
    if (phone.replace(/\D/g, '').length < 10) return setError('Enter a 10-digit mobile number so shops can reach you.');
    setBusy(true);
    try {
      await api('/v1/rider/apply', { body: { fullName: fullName.trim(), phone: phone.trim(), vehicle } });
      await refreshMe();
      router.replace('/rider');
    } catch (failed) {
      setError(friendlyError(failed instanceof Error ? failed.message : null));
    }
    setBusy(false);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 40, gap: 16 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={color.text} />
        </Pressable>
        <View>
          <Eyebrow tint={color.saffron}>Deliver with Localty</Eyebrow>
          <Text style={styles.title}>Apply to deliver</Text>
          <Text style={styles.muted}>Sign up, then ask a shop for its rider code. The shop assigns you orders, and you collect cash from the customer at the door.</Text>
        </View>
        <Field label="Full name" value={fullName} onChangeText={setFullName} placeholder="Your name" autoComplete="name" />
        <Field label="Mobile number" value={phone} onChangeText={setPhone} placeholder="98765 43210" keyboardType="phone-pad" autoComplete="tel" hint="Shops and customers call this number." />
        <View style={{ gap: 8 }}>
          <Text style={styles.label}>Your vehicle</Text>
          <View style={styles.chips}>
            {VEHICLES.map((v) => (
              <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: vehicle === v }} onPress={() => setVehicle(v)} style={[styles.chip, vehicle === v && styles.chipOn]}>
                <Text style={[styles.chipText, vehicle === v && { color: color.white }]}>{v}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        {error ? <Notice tone="error">{error}</Notice> : null}
        <Button label="Apply to deliver" busy={busy} onPress={submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 30, lineHeight: 33, letterSpacing: -1.1, color: color.text, marginTop: 4 },
  muted: { fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, color: color.muted, marginTop: 6 },
  label: { fontFamily: font.semibold, fontSize: 13.5, color: color.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1.5, borderColor: color.line, backgroundColor: color.surface },
  chipOn: { backgroundColor: color.saffron, borderColor: color.saffron },
  chipText: { fontFamily: font.bold, fontSize: 14, color: color.text },
});
