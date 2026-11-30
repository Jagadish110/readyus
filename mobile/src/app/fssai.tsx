import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { emptyFssai, FssaiFields, fssaiProblem, sendFssai, type FssaiValues } from '@/components/fssai-fields';
import { Button, Eyebrow, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

type ShopDocument = { kind: 'fssai' | 'gst'; number: string; valid_until: string | null; status: 'pending' | 'approved' | 'rejected'; review_note: string };
type DocumentsInfo = { documents: ShopDocument[]; fssaiRequired: boolean; dueAt: string | null };

const STATUS = {
  pending: { text: 'Waiting for review', tone: color.saffron, icon: 'time-outline' },
  approved: { text: 'Approved', tone: color.success, icon: 'checkmark-circle' },
  rejected: { text: 'Not accepted', tone: color.danger, icon: 'close-circle' },
} as const;

/** "2027-12-25" as "25/12/2027". */
function shownDate(iso: string | null) {
  return iso ? iso.slice(0, 10).split('-').reverse().join('/') : '';
}

/** The shop's FSSAI licence: where the last one stands, and a form to send a new or renewed one. Same as the website's Documents page. */
export default function FssaiScreen() {
  const insets = useSafeAreaInsets();
  const { data, error, loading, retry } = useLoad(() => api<DocumentsInfo>('/v1/seller/documents'), []);
  const [values, setValues] = useState<FssaiValues>(emptyFssai);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);
  const current = data?.documents.find((doc) => doc.kind === 'fssai');

  async function send() {
    setMessage(null);
    const problem = fssaiProblem(values);
    if (problem) return setMessage({ tone: 'error', text: problem });
    setBusy(true);
    try {
      await sendFssai(values);
      setValues(emptyFssai);
      setMessage({ tone: 'info', text: 'Sent. Our team will check your licence soon.' });
      retry();
    } catch (failed) {
      setMessage({ tone: 'error', text: failed instanceof Error ? failed.message : 'The licence could not be sent. Please try again.' });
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
          <Eyebrow tint={color.brandDark}>Documents</Eyebrow>
          <Text style={styles.title}>FSSAI licence</Text>
          <Text style={styles.muted}>Every food shop needs a valid FSSAI licence or registration to be approved and stay visible.</Text>
        </View>

        {loading ? <ActivityIndicator color={color.brand} /> : null}
        {error ? (
          <>
            <Notice tone="error">{error}</Notice>
            <Button label="Try again" tone="outline" onPress={retry} />
          </>
        ) : null}

        {current ? (
          <View style={styles.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name={STATUS[current.status].icon} size={18} color={STATUS[current.status].tone} />
              <Text style={[styles.strong, { color: STATUS[current.status].tone }]}>{STATUS[current.status].text}</Text>
            </View>
            <Text style={styles.text}>No. {current.number}</Text>
            {current.valid_until ? <Text style={styles.small}>Valid until {shownDate(current.valid_until)}</Text> : null}
            {current.status === 'rejected' && current.review_note ? <Text style={[styles.small, { color: color.danger }]}>{current.review_note}</Text> : null}
          </View>
        ) : data ? (
          <Notice tone="info">You have not sent your FSSAI licence yet.</Notice>
        ) : null}

        {data ? (
          <View style={styles.card}>
            <Text style={styles.h2}>{current ? 'Send a new or renewed licence' : 'Send your licence'}</Text>
            <FssaiFields values={values} onChange={setValues} />
            {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
            <Button label="Send for review" tone="brand" busy={busy} onPress={send} />
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 30, lineHeight: 33, letterSpacing: -1.1, color: color.text, marginTop: 4 },
  muted: { fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, color: color.muted, marginTop: 6 },
  card: { gap: 10, padding: 16, borderRadius: radius.lg, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface },
  h2: { fontFamily: font.bold, fontSize: 16, color: color.text },
  strong: { fontFamily: font.bold, fontSize: 14.5, color: color.text },
  text: { fontFamily: font.semibold, fontSize: 15, color: color.text },
  small: { fontFamily: font.regular, fontSize: 12.5, lineHeight: 18, color: color.muted },
});
