import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ACCEPT_WINDOW_SECONDS, stepOf, STATUS_LABEL, STATUS_TONE, TIMELINE, type OrderStatus, type Tone } from '@/lib/orders';
import { color, font, radius } from '@/lib/theme';

const TONES: Record<Tone, { bg: string; fg: string }> = {
  warning: { bg: color.warningSoft, fg: color.warning },
  leaf: { bg: color.leafSoft, fg: color.leafInk },
  danger: { bg: '#fdecef', fg: color.danger },
  success: { bg: '#e6f6ee', fg: color.success },
  neutral: { bg: color.tile, fg: color.muted },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const tone = TONES[STATUS_TONE[status]];
  return (
    <View style={[styles.badge, { backgroundColor: tone.bg }]}>
      <Text style={[styles.badgeText, { color: tone.fg }]}>{STATUS_LABEL[status]}</Text>
    </View>
  );
}

/** Six segments, filled up to where the order is. */
export function ProgressBar({ status }: { status: OrderStatus }) {
  const step = stepOf(status);
  return (
    <View style={styles.progress} accessibilityLabel={`Step ${step + 1} of ${TIMELINE.length}: ${TIMELINE[step]?.label}`}>
      {TIMELINE.map((entry, index) => (
        <View
          key={entry.key}
          style={[
            styles.segment,
            { backgroundColor: index < step ? color.leaf : index === step ? '#3f9a66' : 'rgba(181,167,159,0.35)' },
          ]}
        />
      ))}
    </View>
  );
}

/** The phone's clock can be wrong, so time is counted from the server's "now" plus time passed since. */
export function useServerClock(serverNow: string | undefined) {
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (serverNow) setOffset(new Date(serverNow).getTime() - Date.now());
  }, [serverNow]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now + offset;
}

/** The shop's 5 minutes to accept, as m:ss and a shrinking bar. */
export function AcceptTimer({ deadline, now }: { deadline: string | null | undefined; now: number }) {
  if (!deadline) return null;
  const left = Math.max(0, Math.round((new Date(deadline).getTime() - now) / 1000));
  const share = Math.min(1, left / ACCEPT_WINDOW_SECONDS);
  const urgent = left <= 60;
  return (
    <View style={{ gap: 6 }} accessibilityLabel={`${Math.ceil(left / 60)} minutes left for the shop to accept`}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={styles.timerLabel}>{left > 0 ? 'Time left for the shop to accept' : 'Time is up'}</Text>
        <Text style={[styles.timer, urgent && { color: color.danger }]}>
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${share * 100}%`, backgroundColor: urgent ? color.danger : color.warning }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  badgeText: { fontFamily: font.heavy, fontSize: 12 },
  progress: { flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 6, borderRadius: 3 },
  timerLabel: { fontFamily: font.semibold, fontSize: 13, color: color.muted },
  timer: { fontFamily: font.display, fontSize: 18, color: color.warning, fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: 3, backgroundColor: color.tile, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
});
