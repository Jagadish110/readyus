import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Eyebrow } from '@/components/ui';
import { MODE_ORDER, MODES } from '@/lib/modes';
import { homeFor, useSession, type Mode } from '@/lib/session';
import { color, font, radius, shadow } from '@/lib/theme';

/** "How will you use Localty?" Picks the mode; the choice is remembered and can be changed from Account. */
export default function ChooseMode() {
  const insets = useSafeAreaInsets();
  const { setMode, session } = useSession();

  function pick(mode: Mode) {
    setMode(mode);
    if (session || mode === 'customer') router.replace(homeFor(mode));
    else router.push({ pathname: '/sign-in', params: { mode } });
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.paper }}
      contentContainerStyle={{ paddingTop: insets.top + 28, paddingBottom: insets.bottom + 24, paddingHorizontal: 20, gap: 14 }}
    >
      <Eyebrow>Welcome to Localty</Eyebrow>
      <Text style={styles.title}>How will you use the app?</Text>
      <Text style={styles.lede}>Pick one to start. You can switch any time from your account.</Text>

      <View style={{ gap: 12, marginTop: 8 }}>
        {MODE_ORDER.map((mode) => {
          const m = MODES[mode];
          return (
            <Pressable
              key={mode}
              accessibilityRole="button"
              accessibilityLabel={`${m.label}: ${m.title}`}
              onPress={() => pick(mode)}
              style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.985 }], borderColor: m.tint }]}
            >
              <View style={[styles.icon, { backgroundColor: m.soft }]}>
                <Ionicons name={m.icon} size={28} color={m.tint} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: m.tint }]}>{m.label}</Text>
                <Text style={styles.cardTitle}>{m.title}</Text>
                <Text style={styles.cardBody}>{m.body}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={color.faint} />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.cod}>
        <Ionicons name="cash-outline" size={18} color={color.leafInk} />
        <Text style={styles.codText}>Every order is cash on delivery for now.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 35, letterSpacing: -1.3, color: color.text },
  lede: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: color.muted },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    borderWidth: 1.5,
    borderColor: color.line,
    ...shadow.card,
  },
  icon: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: font.heavy, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase' },
  cardTitle: { marginTop: 2, fontFamily: font.displayBold, fontSize: 18, letterSpacing: -0.4, color: color.text },
  cardBody: { marginTop: 3, fontFamily: font.regular, fontSize: 13.5, lineHeight: 19, color: color.muted },
  cod: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: color.leafSoft,
  },
  codText: { fontFamily: font.semibold, fontSize: 13, color: color.leafInk },
});
