import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PlanCard, type Plan } from '@/components/plan-card';
import { NoPhoto } from '@/components/product-bits';
import { Button, Eyebrow, Field, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { friendlyError } from '@/lib/orders';
import { hhmm, type ShopRow } from '@/lib/seller';
import { pickAndUploadPhoto } from '@/lib/upload';
import { useDevicePin } from '@/lib/use-device-pin';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

type Slot = 'banner' | 'photo' | 'both';

/** Opening hours, delivery terms, the shop's photo and its pin: what the website's seller dashboard lets a shop change. */
export default function ShopSettings() {
  const insets = useSafeAreaInsets();
  const shop = useLoad(() => api<{ shop: ShopRow | null }>('/v1/seller/me'), []);
  const plan = useLoad(() => api<{ billing: Plan | null }>('/v1/seller/billing'), []);
  const device = useDevicePin();
  const [filled, setFilled] = useState(false);
  const [openTime, setOpenTime] = useState('');
  const [closeTime, setCloseTime] = useState('');
  const [radiusKm, setRadiusKm] = useState('');
  const [minOrder, setMinOrder] = useState('');
  const [fee, setFee] = useState('');
  const [freeAbove, setFreeAbove] = useState('');
  const [cod, setCod] = useState(true);
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);

  const row = shop.data?.shop;
  useEffect(() => {
    if (!row || filled) return;
    setOpenTime(hhmm(row.open_time));
    setCloseTime(hhmm(row.close_time));
    setRadiusKm(String(Number(row.service_radius_km)));
    setMinOrder(String(Number(row.min_order_amount)));
    setFee(String(Number(row.delivery_fee)));
    setFreeAbove(String(Number(row.free_delivery_above)));
    setCod(row.cod_available);
    setAddress(row.address ?? '');
    setCity(row.city ?? '');
    setPincode(row.pincode ?? '');
    setPhoto(row.photo_url ?? null);
    setBanner(row.banner_url ?? null);
    setFilled(true);
  }, [row, filled]);

  const say = (tone: 'error' | 'info', text: string) => setMessage({ tone, text });
  const fail = (failed: unknown) => say('error', friendlyError(failed instanceof Error ? failed.message : null));

  async function saveSettings() {
    setMessage(null);
    const time = /^\d{2}:\d{2}$/;
    if (!time.test(openTime) || !time.test(closeTime)) return say('error', 'Write opening and closing time like 09:00 and 22:30.');
    const km = Number(radiusKm);
    if (!(km >= 0.5 && km <= 50)) return say('error', 'Delivery radius must be between 0.5 and 50 km.');
    const numbers = { min_order_amount: Number(minOrder || 0), delivery_fee: Number(fee || 0), free_delivery_above: Number(freeAbove || 0) };
    if (Object.values(numbers).some((n) => !(n >= 0))) return say('error', 'Amounts cannot be negative.');
    setBusy('settings');
    try {
      await api('/v1/seller/shop/settings', { body: { open_time: openTime, close_time: closeTime, service_radius_km: km, ...numbers, cod_available: cod } });
      say('info', 'Shop settings saved.');
      await shop.refresh();
    } catch (failed) {
      fail(failed);
    }
    setBusy('');
  }

  // An older server knows only one picture for both, and would overwrite both whatever it was asked.
  const separate = row ? row.banner_url !== undefined : false;

  async function changePhoto(slot: Slot) {
    setMessage(null);
    setBusy(slot);
    const result = await pickAndUploadPhoto('shop', 'gallery', slot === 'banner' ? [16, 7] : slot === 'photo' ? [1, 1] : [4, 3]);
    if (result.ok) {
      try {
        await api('/v1/seller/shop/photo', { body: { url: result.url, slot } });
        if (slot !== 'banner') setPhoto(result.url);
        if (slot !== 'photo') setBanner(result.url);
        say('info', slot === 'banner' ? 'Banner updated.' : slot === 'photo' ? 'Profile photo updated.' : 'Shop photo updated.');
      } catch (failed) {
        fail(failed);
      }
    } else if (!result.cancelled) say('error', result.message);
    setBusy('');
  }

  async function moveHere() {
    setMessage(null);
    const pin = await device.read();
    if (!pin) return;
    if (pin.city && !city) setCity(pin.city);
    if (pin.pincode && !pincode) setPincode(pin.pincode);
    if (pin.street && !address) setAddress(pin.street);
    say('info', 'Pin read from your phone. Check the address below, then tap “Save location”.');
  }

  async function saveLocation() {
    setMessage(null);
    if (!device.pin) return say('error', 'Tap “Use my current location” while you are at the shop first.');
    if (address.trim().length < 5) return say('error', 'Enter the shop address.');
    if (!city.trim()) return say('error', 'Enter the city.');
    if (!/^\d{6}$/.test(pincode.trim())) return say('error', 'Enter a 6-digit pincode.');
    setBusy('location');
    try {
      await api('/v1/seller/shop/location', { body: { lat: device.pin.lat, lng: device.pin.lng, address: address.trim(), city: city.trim(), pincode: pincode.trim() } });
      say('info', 'Shop location saved. Customers near this pin can find you.');
      await shop.refresh();
    } catch (failed) {
      fail(failed);
    }
    setBusy('');
  }

  if (shop.loading && !row) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={color.brand} size="large" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 40, gap: 18 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={color.text} />
        </Pressable>
        <View>
          <Eyebrow tint={color.brandDark}>{row?.shop_name ?? 'Your shop'}</Eyebrow>
          <Text style={styles.title}>Shop settings</Text>
        </View>
        {row?.status === 'approved' && plan.data?.billing ? <PlanCard plan={plan.data.billing} /> : null}
        {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
        {shop.error ? <Notice tone="error">{shop.error}</Notice> : null}

        <View style={styles.card}>
          <Text style={styles.h2}>{separate ? 'Shop photos' : 'Shop photo'}</Text>
          <Text style={styles.small}>What customers see on your shop card and shop page. Under 5 MB each.</Text>
          {separate ? (
            <>
              <Text style={styles.strong}>Banner</Text>
              <View style={styles.banner}>
                {banner || photo ? <Image source={banner || photo} style={StyleSheet.absoluteFill} contentFit="cover" /> : <NoPhoto name={row?.shop_name ?? 'S'} />}
              </View>
              <Text style={styles.small}>
                {banner ? 'A wide photo works best, like your shop front or a spread of dishes.' : 'No banner yet, so customers see your profile photo here.'}
              </Text>
              <Button label={banner ? 'Change banner' : 'Add banner'} tone="outline" busy={busy === 'banner'} disabled={busy !== ''} onPress={() => changePhoto('banner')} />
              <Text style={styles.strong}>Profile photo</Text>
            </>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <View style={styles.logo}>{photo || banner ? <Image source={photo || banner} style={StyleSheet.absoluteFill} contentFit="cover" /> : <NoPhoto name={row?.shop_name ?? 'S'} />}</View>
            <Button
              label={photo ? 'Change photo' : 'Add a photo'}
              tone="outline"
              busy={busy === (separate ? 'photo' : 'both')}
              disabled={busy !== ''}
              onPress={() => changePhoto(separate ? 'photo' : 'both')}
              style={{ flex: 1 }}
            />
          </View>
        </View>

        <Pressable accessibilityRole="button" onPress={() => router.push('/fssai' as never)} style={[styles.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
          <Ionicons name="document-text-outline" size={22} color={color.leafInk} />
          <View style={{ flex: 1 }}>
            <Text style={styles.h2}>FSSAI licence</Text>
            <Text style={styles.small}>Send your licence or a renewal for review.</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={color.faint} />
        </Pressable>

        <View style={styles.card}>
          <Text style={styles.h2}>Hours and delivery</Text>
          <View style={styles.two}>
            <View style={{ flex: 1 }}>
              <Field label="Opens" value={openTime} onChangeText={setOpenTime} placeholder="09:00" keyboardType="numbers-and-punctuation" maxLength={5} />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Closes" value={closeTime} onChangeText={setCloseTime} placeholder="22:00" keyboardType="numbers-and-punctuation" maxLength={5} />
            </View>
          </View>
          <Field label="Delivery radius (km)" value={radiusKm} onChangeText={setRadiusKm} placeholder="5" keyboardType="decimal-pad" hint="Customers farther than this cannot order." />
          <Field label="Minimum order ₹" value={minOrder} onChangeText={setMinOrder} placeholder="0" keyboardType="decimal-pad" hint="0 means no minimum." />
          <View style={styles.two}>
            <View style={{ flex: 1 }}>
              <Field label="Delivery fee ₹" value={fee} onChangeText={setFee} placeholder="0" keyboardType="decimal-pad" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Free above ₹" value={freeAbove} onChangeText={setFreeAbove} placeholder="0" keyboardType="decimal-pad" />
            </View>
          </View>
          <Text style={styles.small}>Delivery fee 0 means free delivery. “Free above” 0 means the fee always applies.</Text>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.strong}>Cash on delivery</Text>
              <Text style={styles.small}>The app takes cash orders only for now. Keep this on so app customers can order.</Text>
            </View>
            <Switch value={cod} onValueChange={setCod} trackColor={{ true: color.leaf, false: color.line }} thumbColor={color.white} />
          </View>
          <Button label="Save settings" tone="brand" busy={busy === 'settings'} onPress={saveSettings} />
        </View>

        <View style={styles.card}>
          <Text style={styles.h2}>Shop location</Text>
          <Text style={styles.small}>
            The pin decides which customers can find you, so set it at your shop’s front door. {row?.lat != null ? 'A pin is saved now.' : 'No pin is saved yet: customers cannot see your shop.'}
          </Text>
          <Button label={device.locating ? 'Reading your location…' : device.pin ? 'Update from my current location' : 'Use my current location'} tone="outline" busy={device.locating} icon={<Ionicons name="navigate-outline" size={17} color={color.text} />} onPress={moveHere} />
          {device.error ? <Notice tone="error">{device.error}</Notice> : null}
          <Field label="Shop address" value={address} onChangeText={setAddress} placeholder="Door no., street, area" />
          <View style={styles.two}>
            <View style={{ flex: 1 }}>
              <Field label="City" value={city} onChangeText={setCity} />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Pincode" value={pincode} onChangeText={setPincode} keyboardType="number-pad" maxLength={6} />
            </View>
          </View>
          <Button label="Save location" busy={busy === 'location'} onPress={saveLocation} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.paper },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 30, letterSpacing: -1.1, color: color.text, marginTop: 4 },
  card: { padding: 16, gap: 14, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  h2: { fontFamily: font.display, fontSize: 18, letterSpacing: -0.4, color: color.text },
  strong: { fontFamily: font.bold, fontSize: 14.5, color: color.text },
  small: { fontFamily: font.regular, fontSize: 12.5, lineHeight: 18, color: color.muted },
  two: { flexDirection: 'row', gap: 10 },
  banner: { width: '100%', aspectRatio: 16 / 7, borderRadius: 18, overflow: 'hidden', backgroundColor: color.tile },
  logo: { width: 84, height: 84, borderRadius: 22, overflow: 'hidden', backgroundColor: color.tile },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
