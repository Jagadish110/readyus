import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { emptyFssai, FssaiFields, fssaiProblem, sendFssai, type FssaiValues } from '@/components/fssai-fields';
import { Button, Eyebrow, Field, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { useDevicePin } from '@/lib/use-device-pin';
import { useSession } from '@/lib/session';
import { color, font, radius } from '@/lib/theme';

/** Tap-to-fill suggestions; the owner can still type any category. Keep in step with the website's apply form (src/components/business/apply-form.tsx). */
const HINTS = {
  food: [
    'Biryani & Kebabs',
    'South Indian',
    'North Indian',
    'Andhra & Telangana',
    'Tiffins & Breakfast',
    'Chinese',
    'Multi-cuisine',
    'Pizza & Burgers',
    'Fast Food',
    'Street Food & Chaat',
    'Seafood',
    'Pure Veg',
    'Healthy & Salads',
    'Bakery & Beverages',
    'Cakes & Desserts',
    'Ice Cream',
    'Juices & Shakes',
    'Tea & Coffee',
    'Sweets',
    'Home kitchen',
  ],
  items: [
    'Grocery',
    'Fruits & Vegetables',
    'Dairy',
    'Meat & Fish',
    'Snacks & Beverages',
    'Household',
    'Personal Care',
    'Baby Care',
    'Pet Supplies',
    'Stationery',
    'Pooja Items',
    'Flowers & Gifts',
    'Mobile & Electronics',
    'Hardware',
    'Clothing',
  ],
} as const;

/** "Apply as a shop": the same details the website's /business/apply asks for. A shop is checked before customers can see it. */
export default function ApplyShop() {
  const insets = useSafeAreaInsets();
  const { me, refreshMe } = useSession();
  const device = useDevicePin();
  const [mode, setMode] = useState<'food' | 'items'>('food');
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState(me?.profile?.full_name ?? '');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [fssai, setFssai] = useState<FssaiValues>(emptyFssai);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function useHere() {
    const pin = await device.read();
    if (!pin) return;
    if (pin.city && !city) setCity(pin.city);
    if (pin.pincode && !pincode) setPincode(pin.pincode);
    if (pin.street && !address) setAddress(pin.street);
  }

  /** "98765 43210" or "+91 98765 43210" as +919876543210, the form the backend checks. */
  function normalPhone(value: string) {
    const digits = value.replace(/\D/g, '');
    if (digits.length === 10) return `+91${digits}`;
    if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
    return value.trim().startsWith('+') ? `+${digits}` : '';
  }

  async function submit() {
    setError('');
    if (shopName.trim().length < 2) return setError('Enter your shop’s name.');
    if (ownerName.trim().length < 2) return setError('Enter the owner’s name.');
    if (!category.trim()) return setError('Say what you sell, for example South Indian.');
    const mobile = normalPhone(phone);
    if (!mobile) return setError('Enter a valid 10-digit mobile number.');
    if (address.trim().length < 5) return setError('Enter the shop address.');
    if (!city.trim()) return setError('Enter the city.');
    if (!/^\d{6}$/.test(pincode.trim())) return setError('Enter a 6-digit pincode.');
    if (!device.pin) return setError('Stand at your shop and tap “Use my current location”. Customers find you by this pin.');
    const licence = mode === 'food' ? fssaiProblem(fssai) : null;
    if (licence) return setError(licence);

    setBusy(true);
    try {
      await api('/v1/seller/apply', {
        body: {
          shopName: shopName.trim(),
          ownerName: ownerName.trim(),
          phone: mobile,
          category: category.trim(),
          listingMode: mode,
          address: address.trim(),
          city: city.trim(),
          pincode: pincode.trim(),
          lat: device.pin.lat,
          lng: device.pin.lng,
        },
      });
      // The licence goes up after the application is saved, so a failed upload never costs the owner their application.
      if (mode === 'food') {
        try {
          await sendFssai(fssai);
        } catch {
          Alert.alert('FSSAI licence not sent', 'Your shop application is saved, but the FSSAI licence did not upload. Send it again from Shop settings → FSSAI licence.');
        }
      }
      await refreshMe();
      router.replace('/seller');
    } catch (failed) {
      setError(failed instanceof Error ? failed.message : 'We could not send your application. Please try again.');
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
          <Eyebrow tint={color.brandDark}>Become a Localty shop</Eyebrow>
          <Text style={styles.title}>Apply as a shop</Text>
          <Text style={styles.muted}>Tell us about your shop. We check every shop before customers can see it.</Text>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={styles.label}>What do you sell?</Text>
          <View style={styles.row}>
            {(['food', 'items'] as const).map((key) => {
              const on = mode === key;
              return (
                <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { setMode(key); setCategory(''); }} style={[styles.choice, on && styles.choiceOn]}>
                  <Ionicons name={key === 'food' ? 'restaurant-outline' : 'basket-outline'} size={18} color={on ? color.white : color.text} />
                  <Text style={[styles.choiceText, on && { color: color.white }]}>{key === 'food' ? 'Food' : 'Groceries & items'}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Field label="Shop name" value={shopName} onChangeText={setShopName} placeholder="Sri Ganesh Tiffins" />
        <Field label="Owner’s name" value={ownerName} onChangeText={setOwnerName} placeholder="Your full name" autoComplete="name" />
        <Field label="Mobile number" value={phone} onChangeText={setPhone} placeholder="98765 43210" keyboardType="phone-pad" autoComplete="tel" hint="Customers and riders may call this number." />

        <View style={{ gap: 8 }}>
          <Field label="Category" value={category} onChangeText={setCategory} placeholder={HINTS[mode][0]} hint="Tap one below, or type your own." />
          <View style={styles.chips}>
            {HINTS[mode].map((hint) => (
              <Pressable key={hint} accessibilityRole="button" onPress={() => setCategory(hint)} style={[styles.chip, category === hint && styles.chipOn]}>
                <Text style={[styles.chipText, category === hint && { color: color.white }]}>{hint}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={[styles.pin, device.pin ? { backgroundColor: color.leafSoft, borderColor: '#cfe6d7' } : null]}>
          <Ionicons name={device.pin ? 'checkmark-circle' : 'locate-outline'} size={22} color={device.pin ? color.leaf : color.muted} />
          <View style={{ flex: 1 }}>
            <Text style={styles.strong}>{device.pin ? 'Shop pin set' : 'Pin your shop'}</Text>
            <Text style={styles.small}>
              {device.pin ? `From your phone’s location${device.pin.accuracyM ? `, within about ${device.pin.accuracyM} m` : ''}.` : 'Stand at your shop’s front door. Customers within your delivery radius find you by this pin.'}
            </Text>
          </View>
        </View>
        <Button label={device.locating ? 'Reading your location…' : device.pin ? 'Update from my current location' : 'Use my current location'} tone="outline" busy={device.locating} icon={<Ionicons name="navigate-outline" size={17} color={color.text} />} onPress={useHere} />
        {device.error ? <Notice tone="error">{device.error}</Notice> : null}

        <Field label="Shop address" value={address} onChangeText={setAddress} placeholder="Door no., street, area" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Field label="City" value={city} onChangeText={setCity} placeholder="City" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Pincode" value={pincode} onChangeText={setPincode} placeholder="500001" keyboardType="number-pad" maxLength={6} />
          </View>
        </View>

        {mode === 'food' ? (
          <View style={styles.licence}>
            <Text style={styles.licenceTitle}>FSSAI LICENCE · REQUIRED</Text>
            <Text style={styles.small}>Indian law requires every food business to hold an FSSAI licence or registration. Your shop cannot be approved without it.</Text>
            <FssaiFields values={fssai} onChange={setFssai} />
          </View>
        ) : null}

        {error ? <Notice tone="error">{error}</Notice> : null}
        <Button label="Send application" tone="brand" busy={busy} onPress={submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 30, lineHeight: 33, letterSpacing: -1.1, color: color.text, marginTop: 4 },
  muted: { fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, color: color.muted, marginTop: 6 },
  label: { fontFamily: font.semibold, fontSize: 13.5, color: color.text },
  strong: { fontFamily: font.bold, fontSize: 14.5, color: color.text },
  small: { fontFamily: font.regular, fontSize: 12.5, lineHeight: 18, color: color.muted },
  row: { flexDirection: 'row', gap: 10 },
  choice: { flex: 1, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', height: 48, borderRadius: radius.pill, borderWidth: 1.5, borderColor: color.line, backgroundColor: color.surface },
  choiceOn: { backgroundColor: color.brand, borderColor: color.brand },
  choiceText: { fontFamily: font.bold, fontSize: 14.5, color: color.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1.5, borderColor: color.line, backgroundColor: color.surface },
  chipOn: { backgroundColor: color.leaf, borderColor: color.leaf },
  chipText: { fontFamily: font.semibold, fontSize: 13, color: color.text },
  licence: { gap: 10, padding: 16, borderRadius: radius.lg, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface },
  licenceTitle: { fontFamily: font.heavy, fontSize: 11.5, letterSpacing: 1.4, color: color.leafInk },
  pin: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface },
});
