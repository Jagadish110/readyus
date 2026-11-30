import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button, Field, Notice } from '@/components/ui';
import { pickCertificate, submitDocument, type PickedFile } from '@/lib/upload';
import { color, font, radius } from '@/lib/theme';

export type FssaiValues = { number: string; expiry: string; file: PickedFile | null };
export const emptyFssai: FssaiValues = { number: '', expiry: '', file: null };

/** "25/12/2027" as "2027-12-25", or '' when it is not a real date. */
function isoDate(typed: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(typed.trim());
  if (!match) return '';
  const [, dd, mm, yyyy] = match;
  const date = new Date(`${yyyy}-${mm}-${dd}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.getUTCDate() === Number(dd) ? `${yyyy}-${mm}-${dd}` : '';
}

/** Today in India as YYYY-MM-DD, the way the backend judges "expired". */
function todayInIndia() {
  return new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
}

/** What is wrong with the licence details, or null when they can be sent. Same rules as the website. */
export function fssaiProblem(values: FssaiValues) {
  if (!/^\d{14}$/.test(values.number.trim())) return 'Enter the 14-digit FSSAI number from your certificate.';
  const expiry = isoDate(values.expiry);
  if (!expiry) return 'Enter the FSSAI expiry date as DD/MM/YYYY, as shown on your certificate.';
  if (expiry < todayInIndia()) return 'That FSSAI licence has expired. Renew it first.';
  if (!values.file) return 'Add a photo of your FSSAI certificate.';
  return null;
}

export async function sendFssai(values: FssaiValues) {
  if (!values.file) throw new Error('Add a photo of your FSSAI certificate.');
  await submitDocument('fssai', values.file, values.number, isoDate(values.expiry));
}

/** Types "25122027" as "25/12/2027" while the owner types. */
function withSlashes(typed: string) {
  const digits = typed.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
}

/** The FSSAI number, expiry date and a photo of the certificate. */
export function FssaiFields({ values, onChange }: { values: FssaiValues; onChange: (next: FssaiValues) => void }) {
  const [pickError, setPickError] = useState('');

  async function choose(source: 'gallery' | 'camera') {
    setPickError('');
    const picked = await pickCertificate(source);
    if (picked.ok) onChange({ ...values, file: picked.file });
    else if (!picked.cancelled) setPickError(picked.message);
  }

  return (
    <View style={{ gap: 12 }}>
      <Field
        label="FSSAI number"
        value={values.number}
        onChangeText={(text) => onChange({ ...values, number: text.replace(/\D/g, '').slice(0, 14) })}
        placeholder="14 digits"
        keyboardType="number-pad"
        maxLength={14}
      />
      <Field
        label="Valid until"
        value={values.expiry}
        onChangeText={(text) => onChange({ ...values, expiry: withSlashes(text) })}
        placeholder="DD/MM/YYYY"
        keyboardType="number-pad"
        maxLength={10}
        hint="The expiry date printed on your certificate."
      />
      <Text style={styles.label}>Certificate photo</Text>
      {values.file ? (
        <View style={styles.preview}>
          <Image source={values.file.uri} style={StyleSheet.absoluteFill} contentFit="contain" />
        </View>
      ) : (
        <View style={[styles.preview, styles.empty]}>
          <Ionicons name="document-text-outline" size={28} color={color.faint} />
          <Text style={styles.small}>A clear photo where the number and dates can be read.</Text>
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label={values.file ? 'Retake' : 'Take photo'} tone="outline" onPress={() => choose('camera')} style={{ flex: 1 }} icon={<Ionicons name="camera-outline" size={17} color={color.text} />} />
        <Button label="Gallery" tone="outline" onPress={() => choose('gallery')} style={{ flex: 1 }} icon={<Ionicons name="images-outline" size={17} color={color.text} />} />
      </View>
      {pickError ? <Notice tone="error">{pickError}</Notice> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: font.semibold, fontSize: 13.5, color: color.text },
  small: { fontFamily: font.regular, fontSize: 12.5, lineHeight: 18, color: color.muted, textAlign: 'center' },
  preview: { height: 180, borderRadius: radius.md, borderWidth: 1, borderColor: color.line, backgroundColor: color.tile, overflow: 'hidden' },
  empty: { alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 24, borderStyle: 'dashed' },
});
