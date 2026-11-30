import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { api } from '@/lib/api';
import { color, font, radius } from '@/lib/theme';

const CHECK_MS = 6_000;
const MUTE_KEY = 'localty.alarmMuted';
const RING = require('../../assets/sounds/new_order.wav');

type Waiting = { id: string; order_code: string };

/**
 * Rings while any order is waiting for the shop to accept or decline, and goes quiet only when none is left
 * (accepted, declined, cancelled or timed out), like the website's order alarm. It checks every few seconds
 * while the app is open; a phone alert for a closed app comes with push notifications later.
 */
export function OrderAlarm() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const [waiting, setWaiting] = useState<Waiting[]>([]);
  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const player = useAudioPlayer(RING);

  const check = useCallback(async () => {
    try {
      const result = await api<{ waiting: Waiting[] }>('/v1/seller/orders/waiting');
      setWaiting(result.waiting);
    } catch {
      // A failed check (no connection) changes nothing: a ring in progress keeps going.
    }
  }, []);

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false }).catch(() => {});
    void check();
    const timer = setInterval(() => void check(), CHECK_MS);
    return () => clearInterval(timer);
  }, [check]);

  // Check straight away when the person moves between screens, so a decision made elsewhere stops the ring.
  useEffect(() => {
    void check();
  }, [pathname, check]);

  const ringing = waiting.length > 0 && !muted;
  useEffect(() => {
    player.loop = true;
    if (ringing) {
      player.seekTo(0).catch(() => {});
      player.play();
      // Buzz-pause-buzz, repeating, so it is felt in a pocket as well as heard.
      Vibration.vibrate([0, 700, 500, 700, 1500], true);
    } else {
      player.pause();
      Vibration.cancel();
    }
    return () => {
      Vibration.cancel();
    };
  }, [ringing, player]);

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    try {
      localStorage.setItem(MUTE_KEY, next ? '1' : '0');
    } catch {
      // Remembering the choice is a convenience.
    }
  }

  if (waiting.length === 0) return null;
  const onOrders = pathname.endsWith('/orders');
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { top: insets.top + 8 }]}>
      <View style={styles.banner}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${waiting.length} new orders waiting. Open orders`}
          onPress={() => !onOrders && router.navigate('/seller/orders')}
          style={styles.main}
        >
          <View style={styles.bell}>
            <Ionicons name="notifications" size={20} color={color.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>
              {waiting.length === 1 ? 'New order' : `${waiting.length} new orders`} · {waiting.map((w) => `#${w.order_code}`).join(', ')}
            </Text>
            <Text style={styles.sub}>{onOrders ? 'Accept or decline below' : 'Tap to accept or decline'}</Text>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={muted ? 'Turn the ring on' : 'Silence the ring'}
          onPress={toggleMute}
          hitSlop={8}
          style={styles.mute}
        >
          <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={20} color={color.white} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, zIndex: 50 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg,
    backgroundColor: color.brand,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 16,
  },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  bell: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.heavy, fontSize: 15, color: color.white },
  sub: { fontFamily: font.medium, fontSize: 12.5, color: 'rgba(255,255,255,0.88)' },
  mute: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
