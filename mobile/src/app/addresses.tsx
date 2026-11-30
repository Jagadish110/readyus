import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AddressForm, type AddressRow } from '@/components/address-form';
import { Button, Eyebrow, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { friendlyError } from '@/lib/orders';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

/** Saved delivery addresses: add, make default, delete. */
export default function Addresses() {
  const insets = useSafeAreaInsets();
  const { data, error, loading, refreshing, refresh } = useLoad(() => api<{ addresses: AddressRow[] }>('/v1/addresses'), []);
  const [adding, setAdding] = useState(false);
  const [problem, setProblem] = useState('');
  const list = data?.addresses ?? [];

  async function run(path: string) {
    setProblem('');
    try {
      await api(path, { body: {} });
    } catch (failed) {
      setProblem(friendlyError(failed instanceof Error ? failed.message : null));
    }
    await refresh();
  }

  function remove(address: AddressRow) {
    Alert.alert(`Delete ${address.label}?`, 'Orders you already placed keep their own copy of where they went.', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void run(`/v1/addresses/${address.id}/delete`) },
    ]);
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.paper }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 40, gap: 14 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.leaf} colors={[color.leaf]} />}
    >
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}>
        <Ionicons name="chevron-back" size={22} color={color.text} />
      </Pressable>
      <View>
        <Eyebrow>Your account</Eyebrow>
        <Text style={styles.title}>Saved addresses</Text>
      </View>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {problem ? <Notice tone="error">{problem}</Notice> : null}
      {loading && !data ? <ActivityIndicator color={color.leaf} /> : null}
      {list.map((address) => (
        <View key={address.id} style={styles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name={address.label === 'Work' ? 'briefcase-outline' : address.label === 'Home' ? 'home-outline' : 'location-outline'} size={20} color={color.leafInk} />
            <Text style={styles.strong}>{address.label}</Text>
            {address.is_default ? <Text style={styles.badge}>Default</Text> : null}
          </View>
          <Text style={styles.muted}>{[address.line1, address.line2, address.landmark, address.city, address.pincode].filter(Boolean).join(', ')}</Text>
          {address.recipient || address.phone ? <Text style={styles.muted}>{[address.recipient, address.phone].filter(Boolean).join(' · ')}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {!address.is_default ? <Button label="Make default" tone="outline" onPress={() => run(`/v1/addresses/${address.id}/default`)} style={{ flex: 1, minHeight: 44 }} /> : null}
            <Button label="Delete" tone="outline" onPress={() => remove(address)} style={{ flex: 1, minHeight: 44 }} />
          </View>
        </View>
      ))}
      {adding ? (
        <View style={styles.card}>
          <Text style={styles.strong}>New address</Text>
          <AddressForm
            makeDefault={list.length === 0}
            onSaved={() => {
              setAdding(false);
              void refresh();
            }}
            onCancel={() => setAdding(false)}
          />
        </View>
      ) : (
        <Button label="+ Add a new address" onPress={() => setAdding(true)} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 30, letterSpacing: -1.1, color: color.text, marginTop: 4 },
  card: { padding: 16, gap: 10, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  strong: { fontFamily: font.bold, fontSize: 15.5, color: color.text },
  muted: { fontFamily: font.regular, fontSize: 13.5, lineHeight: 19, color: color.muted },
  badge: { fontFamily: font.heavy, fontSize: 11, color: color.leafInk, backgroundColor: color.leafSoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
});
