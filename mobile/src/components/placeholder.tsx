import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { color, font, radius } from '@/lib/theme';

/** Stands in for a screen that a later build step fills in, so the tabs can be tried now. */
export function Placeholder({
  title,
  body,
  icon,
  tint = color.leaf,
}: {
  title: string;
  body: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  tint?: string;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top + 20 }]}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.box}>
        <Ionicons name={icon} size={40} color={tint} />
        <Text style={styles.body}>{body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.paper, paddingHorizontal: 20, gap: 18 },
  title: { fontFamily: font.display, fontSize: 30, letterSpacing: -1.1, color: color.text },
  box: {
    alignItems: 'center',
    gap: 12,
    padding: 28,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: color.line,
    backgroundColor: color.surface,
  },
  body: { textAlign: 'center', fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, color: color.muted },
});
