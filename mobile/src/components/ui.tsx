import type { ReactNode, Ref } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { color, font, radius } from '@/lib/theme';

type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  /** brand: the one vermillion action on a screen. leaf: everything else that moves you forward. */
  tone?: 'brand' | 'leaf' | 'outline' | 'ghost';
  busy?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, tone = 'leaf', busy, disabled, icon, style, ...rest }: ButtonProps) {
  const filled = tone === 'brand' || tone === 'leaf';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || busy}
      style={({ pressed }) => [
        styles.button,
        tone === 'brand' && { backgroundColor: color.brand },
        tone === 'leaf' && { backgroundColor: color.leaf },
        tone === 'outline' && { backgroundColor: color.surface, borderWidth: 1.5, borderColor: color.line },
        tone === 'ghost' && { backgroundColor: 'transparent' },
        (disabled || busy) && { opacity: 0.6 },
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.92 },
        style,
      ]}
      {...rest}
    >
      {busy ? (
        <ActivityIndicator color={filled ? color.white : color.leaf} />
      ) : (
        <View style={styles.buttonRow}>
          {icon}
          <Text style={[styles.buttonText, { color: filled ? color.white : tone === 'ghost' ? color.leafInk : color.text }]}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

type FieldProps = TextInputProps & { label: string; hint?: string; ref?: Ref<TextInputInstance> };

export function Field({ label, hint, style, ref, ...rest }: FieldProps) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput ref={ref} placeholderTextColor={color.faint} style={[styles.input, style]} {...rest} />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function Notice({ tone, children }: { tone: 'error' | 'info'; children: ReactNode }) {
  const error = tone === 'error';
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.notice, { backgroundColor: error ? '#fdecef' : color.leafSoft, borderColor: error ? '#f6c2cd' : '#cfe6d7' }]}
    >
      <Text style={{ color: error ? color.danger : color.leafInk, fontFamily: font.semibold, fontSize: 13.5, lineHeight: 19 }}>
        {children}
      </Text>
    </View>
  );
}

export function Eyebrow({ children, tint = color.leafInk }: { children: ReactNode; tint?: string }) {
  return <Text style={[styles.eyebrow, { color: tint }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    borderRadius: radius.pill,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  buttonText: { fontFamily: font.bold, fontSize: 16, letterSpacing: -0.1 },
  label: { fontFamily: font.semibold, fontSize: 13.5, color: color.text },
  input: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: color.line,
    backgroundColor: color.surface,
    paddingHorizontal: 16,
    fontFamily: font.medium,
    fontSize: 16,
    color: color.text,
  },
  hint: { fontFamily: font.regular, fontSize: 12.5, color: color.muted },
  notice: { borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12 },
  eyebrow: { fontFamily: font.heavy, fontSize: 11, letterSpacing: 2, textTransform: 'uppercase' },
});
