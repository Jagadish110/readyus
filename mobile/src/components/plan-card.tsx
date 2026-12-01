import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { color, font, radius } from '@/lib/theme';

/**
 * The shop's monthly plan, read from GET /v1/seller/billing. Status only.
 * Google Play rule: an app may show a plan bought elsewhere, but must not sell it, show its price, or point people
 * to pay outside Play. So no prices, no "upgrade / renew / pay" words, and no links here. Paying happens on the website.
 */
export type Plan = {
  state: 'trialing' | 'active' | 'past_due' | 'suspended';
  trial_ends_at: string;
  paid_through: string | null;
  access_until: string;
  cancelled: boolean;
};

const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
const daysLeft = (iso: string) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));

function look(plan: Plan) {
  switch (plan.state) {
    case 'trialing': {
      const left = daysLeft(plan.trial_ends_at);
      return {
        icon: 'sparkles' as const,
        tint: color.leafInk,
        soft: color.leafSoft,
        title: 'Free trial',
        line: left <= 1 ? 'Last day of your free trial' : `${left} days left · until ${day(plan.trial_ends_at)}`,
        body: 'Your shop is fully live during the trial.',
      };
    }
    case 'active':
      return {
        icon: 'star' as const,
        tint: color.brandDark,
        soft: color.brandSoft,
        title: 'Base plan',
        line: `Active until ${day(plan.paid_through ?? plan.access_until)}`,
        body: 'Your shop is live for customers nearby.',
      };
    case 'past_due':
      return {
        icon: 'time' as const,
        tint: color.warning,
        soft: color.warningSoft,
        title: plan.paid_through ? 'Base plan ended' : 'Free trial ended',
        line: `Ended on ${day(plan.paid_through ?? plan.trial_ends_at)}`,
        body: `Your shop stays visible until ${day(plan.access_until)}.`,
      };
    case 'suspended':
      return {
        icon: 'pause-circle' as const,
        tint: color.danger,
        soft: '#fdecef',
        title: 'No active plan',
        line: 'Your shop is hidden from customers',
        body: 'Orders already placed are not affected.',
      };
  }
}

export function PlanCard({ plan }: { plan: Plan }) {
  const l = look(plan);
  return (
    <View style={[styles.card, { borderColor: l.soft }]} accessibilityLabel={`${l.title}. ${l.line}`}>
      <View style={[styles.icon, { backgroundColor: l.soft }]}>
        <Ionicons name={l.icon} size={22} color={l.tint} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.title, { color: l.tint }]}>{l.title}</Text>
        <Text style={styles.line}>{l.line}</Text>
        <Text style={styles.body}>{l.body}</Text>
      </View>
    </View>
  );
}

/** Small "BASE PLAN" mark for a shop on the paid plan. */
export function ProBadge() {
  return (
    <View style={styles.pro} accessibilityLabel="Base plan">
      <Ionicons name="star" size={11} color={color.white} />
      <Text style={styles.proText}>BASE PLAN</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 14, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1.5 },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.bold, fontSize: 16 },
  line: { fontFamily: font.semibold, fontSize: 13.5, color: color.text },
  body: { fontFamily: font.regular, fontSize: 12.5, color: color.muted },
  pro: { flexDirection: 'row', alignItems: 'center', gap: 3, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: color.brand },
  proText: { fontFamily: font.bold, fontSize: 11, color: color.white, letterSpacing: 0.6 },
});
