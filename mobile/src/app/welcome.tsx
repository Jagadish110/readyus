import { Image as RNImage, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Button } from '@/components/ui';
import { useSession } from '@/lib/session';
import { color, font } from '@/lib/theme';

const ORANGE = color.brand;
const PEACH = '#ffd9bf';

/** What makes Localty cheaper, in three words each. Shops pay a flat monthly plan, so nothing is added to the bill. */
const MODEL: Array<{ value: string; label: string }> = [
  { value: '0%', label: 'commission' },
  { value: '₹0', label: 'platform fee' },
  { value: 'Same', label: 'as the counter' },
];

/** The first screen on a new install: brand, a warm food collage, the promise, the price model, one button. */
export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { finishIntro } = useSession();

  function start() {
    finishIntro();
    router.replace('/choose-mode');
  }

  // Everything scales from the space left on the phone, so a small screen and a tall one both fit without scrolling.
  const usable = height - insets.top - insets.bottom;
  const compact = usable < 780;
  const stage = Math.min(width - 32, usable * (compact ? 0.3 : 0.38));
  const plate = stage * 0.8;
  const card = stage * 0.4;

  return (
    <View style={styles.root}>
      <Backdrop width={width} height={height} />

      <View style={[styles.inner, { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.header}>
          <RNImage source={require('../../assets/brand/localty-logo.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="Localty" />
          <View style={styles.tagline} accessibilityLabel="Eat local, live better">
            <Text style={styles.script}>Eat Local</Text>
            <Text style={[styles.script, { marginLeft: 14, marginTop: -8 }]}>Live Better</Text>
            <Svg width={86} height={10} style={{ alignSelf: 'flex-end', marginTop: -2 }}>
              <Path d="M2 8 C 30 1, 60 1, 84 4" stroke={ORANGE} strokeWidth={3} strokeLinecap="round" fill="none" />
            </Svg>
          </View>
        </View>

        {/* ---------- food collage ---------- */}
        <View style={[styles.stage, { height: stage }]}>
          <Svg width={stage * 1.05} height={stage} viewBox="0 0 100 100" style={[StyleSheet.absoluteFill, { left: width * 0.08 }]}>
            <Path d="M58 4 C 82 2, 98 18, 96 42 C 94 64, 99 84, 78 95 C 58 104, 30 96, 14 82 C -2 68, 4 46, 18 32 C 30 20, 38 6, 58 4 Z" fill={PEACH} opacity={0.75} />
          </Svg>

          <Leaf size={30} style={{ left: 2, top: stage * 0.02, transform: [{ rotate: '-30deg' }] }} />
          <Leaf size={24} style={{ left: -4, bottom: stage * 0.06, transform: [{ rotate: '20deg' }] }} />
          <Leaf size={22} style={{ left: stage * 0.62, bottom: -6, transform: [{ rotate: '60deg' }] }} />
          <Splash style={{ left: stage * 0.2, top: stage * 0.02 }} />
          <Splash style={{ right: 2, top: stage * 0.08 }} flip />

          <View style={[styles.plate, { width: plate, height: plate, borderRadius: plate / 2, left: 4, top: (stage - plate) / 2 }]}>
            <Image source={require('../../assets/food/biryani.jpg')} style={{ width: '100%', height: '100%', borderRadius: plate / 2 }} contentFit="cover" />
          </View>
          <View style={[styles.card, { width: card, height: card, right: 0, top: 0, transform: [{ rotate: '7deg' }] }]}>
            <Image source={require('../../assets/food/dosa.jpg')} style={styles.cardImg} contentFit="cover" />
          </View>
          <View style={[styles.card, { width: card * 0.86, height: card * 0.86, right: stage * 0.05, bottom: 0, transform: [{ rotate: '-6deg' }] }]}>
            <Image source={require('../../assets/food/chai.jpg')} style={styles.cardImg} contentFit="cover" />
          </View>
        </View>

        <View style={styles.cod}>
          <Ionicons name="bicycle" size={17} color={color.leafInk} />
          <Text style={styles.codText}>Pay on delivery</Text>
        </View>

        <View style={{ marginTop: 12 }}>
          <Text style={[styles.headline, compact && styles.headlineSmall]}>Your street’s shops,</Text>
          <Text style={[styles.headline, compact && styles.headlineSmall, { color: ORANGE }]}>at your door.</Text>
          <Svg width={compact ? 190 : 214} height={12} style={{ marginTop: -2, marginLeft: 40 }}>
            <Path d="M2 9 C 60 1, 140 1, 210 6" stroke={ORANGE} strokeWidth={3.2} strokeLinecap="round" fill="none" />
          </Svg>
        </View>
        <Text style={styles.lede}>Order food and groceries from places nearby, or run your shop, or deliver for one.</Text>

        <View style={styles.model} accessibilityLabel="Zero commission, no platform fee, counter prices">
          {MODEL.map((m, i) => (
            <View key={m.label} style={[styles.tile, i > 0 && styles.tileLine]}>
              <Text style={styles.tileValue}>{m.value}</Text>
              <Text style={styles.tileLabel} numberOfLines={1}>{m.label}</Text>
            </View>
          ))}
        </View>

        <View style={{ flex: 1 }} />
        <Button label="Get started" tone="brand" onPress={start} icon={<Ionicons name="arrow-forward" size={18} color={color.white} />} />
      </View>
    </View>
  );
}

/** Warm glow at the top, a faint street of shops and trees, and a soft orange wave at the bottom. */
function Backdrop({ width, height }: { width: number; height: number }) {
  const base = height * 0.86;
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="glow" cx="80%" cy="18%" r="70%">
          <Stop offset="0" stopColor="#ffe6d3" stopOpacity="1" />
          <Stop offset="1" stopColor={color.paper} stopOpacity="1" />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={width} height={height} fill="url(#glow)" />
      {/* street */}
      <Path
        d={`M0 ${base} L0 ${base - 40} L22 ${base - 40} L22 ${base - 70} L60 ${base - 70} L60 ${base - 30} L84 ${base - 30} L84 ${base - 54} L118 ${base - 54} L118 ${base - 26}
            L${width - 150} ${base - 26} L${width - 150} ${base - 66} L${width - 104} ${base - 66} L${width - 104} ${base - 96} L${width - 60} ${base - 96} L${width - 60} ${base - 120}
            L${width - 24} ${base - 120} L${width - 24} ${base - 150} L${width} ${base - 150} L${width} ${base} Z`}
        fill={PEACH}
        opacity={0.45}
      />
      <Path d={`M140 ${base - 26} a 18 18 0 1 1 36 0 Z M${width - 190} ${base - 26} a 14 14 0 1 1 28 0 Z`} fill={PEACH} opacity={0.6} />
      <Path d={`M0 ${height} L0 ${height - 34} C ${width * 0.3} ${height - 6}, ${width * 0.65} ${height - 60}, ${width} ${height - 40} L${width} ${height} Z`} fill={ORANGE} opacity={0.14} />
    </Svg>
  );
}

function Leaf({ size, style }: { size: number; style: object }) {
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', zIndex: 2 }, style]}>
      <Ionicons name="leaf" size={size} color="#5f9c4a" />
    </View>
  );
}

function Splash({ style, flip }: { style: object; flip?: boolean }) {
  return (
    <Svg width={26} height={26} viewBox="0 0 26 26" style={[{ position: 'absolute', zIndex: 2 }, style, flip ? { transform: [{ scaleX: -1 }] } : null]} pointerEvents="none">
      <Path d="M4 22 L9 12 M12 24 L14 10 M20 22 L23 14" stroke={ORANGE} strokeWidth={2.6} strokeLinecap="round" />
    </Svg>
  );
}

const shadow = {
  shadowColor: '#7a3410',
  shadowOpacity: 0.18,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 8 },
  elevation: 8,
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.paper },
  inner: { flex: 1, paddingHorizontal: 24 },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  logo: { width: 124, height: 43, marginLeft: -2, marginTop: 4 },
  tagline: { transform: [{ rotate: '-7deg' }], marginTop: 2 },
  script: { fontFamily: font.script, fontSize: 22, lineHeight: 30, color: color.text },
  stage: { marginTop: 10, alignSelf: 'stretch' },
  plate: { position: 'absolute', backgroundColor: color.white, borderWidth: 6, borderColor: color.white, ...shadow },
  card: { position: 'absolute', borderRadius: 20, backgroundColor: color.white, padding: 4, ...shadow },
  cardImg: { width: '100%', height: '100%', borderRadius: 16 },
  cod: {
    marginTop: 14,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: color.leafSoft,
    borderWidth: 1,
    borderColor: '#cfe6d6',
  },
  codText: { fontFamily: font.bold, fontSize: 13.5, color: color.leafInk },
  headline: { fontFamily: font.display, fontSize: 36, lineHeight: 42, letterSpacing: -1, color: color.text },
  headlineSmall: { fontSize: 31, lineHeight: 37 },
  lede: { marginTop: 8, fontFamily: font.medium, fontSize: 15, lineHeight: 22, color: color.muted },
  model: {
    marginTop: 14,
    flexDirection: 'row',
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: '#ffd9c4',
  },
  tile: { flex: 1, alignItems: 'center', gap: 1 },
  tileLine: { borderLeftWidth: 1, borderLeftColor: '#ffe3d4' },
  tileValue: { fontFamily: font.display, fontSize: 19, letterSpacing: -0.5, color: ORANGE },
  tileLabel: { fontFamily: font.semibold, fontSize: 11.5, color: color.muted },
});
