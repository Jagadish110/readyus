import { useEffect, useState, type ComponentProps } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { color, font } from '@/lib/theme';

const BAR_HEIGHT = 66;
const SIDE_GAP = 16;

/** How far up from the bottom the floating bar's top edge sits. Screens use it to keep content and buttons clear of the bar. */
export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  return BAR_HEIGHT + Math.max(insets.bottom, 10) + 8;
}

type IconName = ComponentProps<typeof Ionicons>['name'];
export type TabSpec = { name: string; title: string; icon: IconName; iconOn: IconName };
type BarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

/** The floating bar: a rounded card with a gap on every side, drawn here so its position is exact. */
function FloatingBar({ state, descriptors, emitter, navigateToTab, tabs }: BarProps & { tabs: TabSpec[] }) {
  const insets = useSafeAreaInsets();
  const keyboardOpen = useKeyboardOpen();
  if (keyboardOpen) return null;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 10), left: SIDE_GAP, right: SIDE_GAP }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const spec = tabs.find((t) => t.name === route.name);
          // Every screen in a tab group needs a tab here: Expo Router redirects away from one without a button,
          // so a screen that should have no tab (like search) lives outside the group instead.
          if (!spec) return null;
          const title = descriptors[route.key]?.options.title ?? spec?.title ?? route.name;
          const tone = focused ? color.brand : color.muted;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={title}
              accessibilityState={{ selected: focused }}
              onPress={() => {
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              style={styles.item}
            >
              {/* The active tab is orange, with a short arc above its icon. The arc is always there and only fades in. */}
              <View collapsable={false} style={[styles.arc, { opacity: focused ? 1 : 0 }]} />
              <Ionicons name={spec ? (focused ? spec.iconOn : spec.icon) : 'ellipse-outline'} size={23} color={tone} />
              <Text style={[styles.label, { color: tone }, focused && { fontFamily: font.bold }]} numberOfLines={1}>{spec?.title ?? title}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** The bottom tabs each mode uses, as a rounded bar that floats above the bottom edge. */
export function ModeTabs({ tabs }: { tabs: TabSpec[]; tint?: string }) {
  return (
    <Tabs
      tabBar={(props) => <FloatingBar {...props} tabs={tabs} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.paper } }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title }} />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute' },
  bar: {
    flexDirection: 'row',
    height: BAR_HEIGHT,
    paddingHorizontal: 8,
    borderRadius: BAR_HEIGHT / 2,
    backgroundColor: color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.line,
    // boxShadow follows the rounded shape; Android's elevation shadow did not and looked detached.
    boxShadow: '0px 4px 18px rgba(28, 22, 20, 0.10)',
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, paddingTop: 4 },
  arc: { position: 'absolute', top: 5, width: 30, height: 4, borderRadius: 2, backgroundColor: color.brand },
  label: { fontFamily: font.semibold, fontSize: 11.5 },
});
