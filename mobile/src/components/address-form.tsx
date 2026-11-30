import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import * as Location from 'expo-location';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button, Field, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { useLocation } from '@/lib/location';
import { useSession } from '@/lib/session';
import { color, font, radius } from '@/lib/theme';

export type AddressRow = {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  line1: string;
  line2: string;
  landmark: string;
  city: string;
  pincode: string;
  is_default: boolean;
  location: { type: 'Point'; coordinates: [number, number] } | null;
};

const LABELS = ['Home', 'Work', 'Other'] as const;

/**
 * A new delivery address, like the website's AddressForm. The pin for the door comes from the phone's location,
 * read again here so it is where the customer is standing now (the shop and rider navigate to it).
 */
export function AddressForm({ makeDefault, onSaved, onCancel }: { makeDefault: boolean; onSaved: (address: AddressRow) => void; onCancel?: () => void }) {
  const { location } = useLocation();
  const { me } = useSession();
  const [label, setLabel] = useState<(typeof LABELS)[number]>('Home');
  const [recipient, setRecipient] = useState(me?.profile?.full_name ?? '');
  const [phone, setPhone] = useState(me?.profile?.phone ?? '');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [asDefault, setAsDefault] = useState(makeDefault);
  const [pin, setPin] = useState<{ lat: number; lng: number; accuracy?: number } | null>(
    location?.source === 'device' ? { lat: location.lat, lng: location.lng, accuracy: location.accuracyM } : null
  );
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function readPin() {
    setError('');
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setError('Allow location for Localty so the rider can find your door.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
      setPin({ lat: position.coords.latitude, lng: position.coords.longitude, accuracy: Math.round(position.coords.accuracy ?? 0) });
      // Fill the city and pincode from the phone's own lookup when they are empty.
      try {
        const [place] = await Location.reverseGeocodeAsync({ latitude: position.coords.latitude, longitude: position.coords.longitude });
        if (place?.city && !city) setCity(place.city);
        if (place?.postalCode && !pincode) setPincode(place.postalCode);
      } catch {
        // Typing them in works too.
      }
    } catch {
      setError('We could not read your location. Check that Location is on and try again.');
    } finally {
      setLocating(false);
    }
  }

  async function save() {
    setError('');
    if (!pin) return setError('Set the pin for your door first: tap Use my current location while you are at the address.');
    if (line1.trim().length < 3) return setError('Add your flat, house or building and street.');
    setSaving(true);
    try {
      const result = await api<{ address: AddressRow }>('/v1/addresses', {
        body: {
          label,
          recipient: recipient.trim(),
          phone: phone.trim(),
          line1: line1.trim(),
          line2: line2.trim(),
          landmark: landmark.trim(),
          city: city.trim(),
          pincode: pincode.trim(),
          lat: pin.lat,
          lng: pin.lng,
          makeDefault: asDefault,
        },
      });
      onSaved(result.address);
    } catch (failed) {
      setError(failed instanceof Error ? failed.message : 'We could not save the address. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.form}>
      <View style={styles.labels} accessibilityRole="radiogroup">
        {LABELS.map((key) => {
          const on = key === label;
          return (
            <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setLabel(key)} style={[styles.label, on && styles.labelOn]}>
              <Ionicons name={key === 'Home' ? 'home-outline' : key === 'Work' ? 'briefcase-outline' : 'location-outline'} size={15} color={on ? color.white : color.text} />
              <Text style={[styles.labelText, on && { color: color.white }]}>{key}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.pin, pin ? { backgroundColor: color.leafSoft, borderColor: '#cfe6d7' } : null]}>
        <Ionicons name={pin ? 'checkmark-circle' : 'locate-outline'} size={22} color={pin ? color.leaf : color.muted} />
        <View style={{ flex: 1 }}>
          <Text style={styles.pinTitle}>{pin ? 'Door pin set' : 'Pin your door'}</Text>
          <Text style={styles.small}>
            {pin
              ? `From your phone’s location${pin.accuracy ? `, within about ${pin.accuracy} m` : ''}. The rider navigates here.`
              : 'Stand at the address and use your location, so the rider can find you.'}
          </Text>
        </View>
      </View>
      <Button
        label={locating ? 'Reading your location…' : pin ? 'Update from my current location' : 'Use my current location'}
        tone="outline"
        busy={locating}
        icon={<Ionicons name="navigate-outline" size={17} color={color.text} />}
        onPress={readPin}
      />

      <Field label="Flat, house no., building, street" value={line1} onChangeText={setLine1} placeholder="12-3-45, Sai Residency, Main Road" />
      <Field label="Area (optional)" value={line2} onChangeText={setLine2} placeholder="Colony or locality" />
      <Field label="Landmark (optional)" value={landmark} onChangeText={setLandmark} placeholder="Near the temple" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="City" value={city} onChangeText={setCity} placeholder="City" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Pincode" value={pincode} onChangeText={setPincode} placeholder="500001" keyboardType="number-pad" maxLength={6} />
        </View>
      </View>
      <Field label="Name for delivery" value={recipient} onChangeText={setRecipient} placeholder="Who receives it" autoComplete="name" />
      <Field
        label="Mobile number"
        value={phone}
        onChangeText={setPhone}
        placeholder="98765 43210"
        keyboardType="phone-pad"
        autoComplete="tel"
        hint="The shop and rider call this number to confirm and deliver."
      />
      <View style={styles.defaultRow}>
        <Text style={styles.pinTitle}>Use this address first next time</Text>
        <Switch value={asDefault} onValueChange={setAsDefault} trackColor={{ true: color.leaf, false: color.line }} thumbColor={color.white} />
      </View>

      {error ? <Notice tone="error">{error}</Notice> : null}
      <Button label="Save address" busy={saving} onPress={save} />
      {onCancel ? <Button label="Cancel" tone="ghost" onPress={onCancel} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  labels: { flexDirection: 'row', gap: 8 },
  label: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', height: 42, borderRadius: radius.pill, borderWidth: 1.5, borderColor: color.line, backgroundColor: color.surface },
  labelOn: { backgroundColor: color.leaf, borderColor: color.leaf },
  labelText: { fontFamily: font.bold, fontSize: 14, color: color.text },
  pin: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface },
  pinTitle: { fontFamily: font.bold, fontSize: 14.5, color: color.text },
  small: { fontFamily: font.regular, fontSize: 12.5, lineHeight: 18, color: color.muted },
  defaultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
