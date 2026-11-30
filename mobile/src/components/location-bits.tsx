import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Bell } from '@/components/bell';
import { Button, Eyebrow, Notice } from '@/components/ui';
import { useCart } from '@/lib/cart';
import { RADII, useLocation } from '@/lib/location';
import { color, font, radius } from '@/lib/theme';

/** The top bar: where we deliver (tap to change) and a cart button with its count. */
export function LocationBar() {
  const insets = useSafeAreaInsets();
  const { location, status } = useLocation();
  const { count } = useCart();
  return (
    <View style={[styles.bar, { paddingTop: insets.top + 8 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Delivering to ${location?.label ?? 'your location'}. Change`}
        onPress={() => router.push('/location')}
        style={styles.loc}
      >
        <View style={styles.pin}>
          <Ionicons name="location" size={18} color={color.leafInk} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.small}>Deliver to · {location?.radiusKm ?? 5} km</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={styles.label} numberOfLines={1}>
              {status === 'locating' ? 'Finding you…' : location?.label ?? 'Choose location'}
            </Text>
            <Ionicons name="chevron-down" size={14} color={color.text} />
          </View>
        </View>
      </Pressable>
      <Bell />
      <Pressable accessibilityRole="button" accessibilityLabel={`Cart, ${count} items`} onPress={() => router.push('/customer/cart')} style={styles.iconBtn}>
        <Ionicons name="bag-handle-outline" size={20} color={color.text} />
        {count > 0 ? (
          <View style={styles.count}>
            <Text style={styles.countText}>{count > 9 ? '9+' : count}</Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

/** "Where are we delivering?" The first thing a customer sees until the phone's location is known. */
export function LocationPrompt() {
  const insets = useSafeAreaInsets();
  const { status, error, useCurrent, openSettings, radiusKm, setRadius } = useLocation();
  const blocked = status === 'denied' && error.includes('Settings');
  return (
    <View style={[styles.prompt, { paddingTop: insets.top + 40 }]}>
      <View style={styles.bigPin}>
        <Ionicons name="location" size={40} color={color.leaf} />
      </View>
      <Eyebrow>Delivery location</Eyebrow>
      <Text style={styles.title}>Where are we delivering?</Text>
      <Text style={styles.body}>
        We use your phone’s location to show shops that deliver to you. It is read each time you open the app, so you never see shops from somewhere you were earlier.
      </Text>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <RadiusPicker value={radiusKm} onChange={setRadius} />
      <View style={{ alignSelf: 'stretch', gap: 10 }}>
        {blocked ? (
          <Button label="Open Settings" onPress={openSettings} />
        ) : (
          <Button
            label={status === 'locating' ? 'Finding your location…' : 'Use my current location'}
            busy={status === 'locating'}
            icon={<Ionicons name="navigate" size={18} color={color.white} />}
            onPress={useCurrent}
          />
        )}
        <Button label="Pick a saved address" tone="outline" onPress={() => router.push('/location')} />
      </View>
    </View>
  );
}

export function RadiusPicker({ value, onChange }: { value: number; onChange: (km: number) => void }) {
  return (
    <View style={{ alignSelf: 'stretch', gap: 8 }}>
      <Text style={styles.radiusLabel}>Show shops within</Text>
      <View style={styles.radii} accessibilityRole="radiogroup">
        {RADII.map((km) => {
          const on = km === value;
          return (
            <Pressable
              key={km}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => onChange(km)}
              style={[styles.radius, on && styles.radiusOn]}
            >
              <Text style={[styles.radiusText, on && { color: color.white }]}>{km} km</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** The green "View cart" pill that floats over the menu once the cart has items. */
export function CartPill({ bottom = 16 }: { bottom?: number }) {
  const { count, subtotal } = useCart();
  if (count === 0) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View cart, ${count} items`}
      onPress={() => router.push('/customer/cart')}
      style={({ pressed }) => [styles.pill, { bottom }, pressed && { transform: [{ scale: 0.98 }] }]}
    >
      <View>
        <Text style={styles.pillSmall}>{count} {count === 1 ? 'item' : 'items'}</Text>
        <Text style={styles.pillBig}>₹{subtotal.toLocaleString('en-IN')}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text style={styles.pillBig}>View cart</Text>
        <Ionicons name="chevron-forward" size={18} color={color.white} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: color.paper,
    borderBottomWidth: 1,
    borderBottomColor: color.line,
  },
  loc: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  pin: { width: 38, height: 38, borderRadius: 19, backgroundColor: color.leafSoft, alignItems: 'center', justifyContent: 'center' },
  small: { fontFamily: font.heavy, fontSize: 10, letterSpacing: 1.2, textTransform: 'uppercase', color: color.leafInk },
  label: { flexShrink: 1, fontFamily: font.bold, fontSize: 15, color: color.text },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: color.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { fontFamily: font.heavy, fontSize: 10.5, color: color.white },
  prompt: { flex: 1, backgroundColor: color.paper, paddingHorizontal: 24, alignItems: 'center', gap: 14 },
  bigPin: { width: 84, height: 84, borderRadius: 42, backgroundColor: color.leafSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  title: { textAlign: 'center', fontFamily: font.display, fontSize: 30, lineHeight: 33, letterSpacing: -1.1, color: color.text },
  body: { textAlign: 'center', fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, color: color.muted },
  radiusLabel: { fontFamily: font.semibold, fontSize: 13.5, color: color.text },
  radii: { flexDirection: 'row', gap: 8 },
  radius: {
    flex: 1,
    height: 42,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: color.line,
    backgroundColor: color.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radiusOn: { backgroundColor: color.leaf, borderColor: color.leaf },
  radiusText: { fontFamily: font.bold, fontSize: 14, color: color.text },
  pill: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: 60,
    borderRadius: radius.pill,
    backgroundColor: color.leaf,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: color.leaf,
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  pillSmall: { fontFamily: font.semibold, fontSize: 12, color: 'rgba(255,255,255,0.8)' },
  pillBig: { fontFamily: font.heavy, fontSize: 16, color: color.white },
});
