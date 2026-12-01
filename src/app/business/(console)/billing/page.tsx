import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireShop } from '@/lib/business/shop';
import {
  daysUntil,
  formatDay,
  loadBilling,
  mandateInPlace,
  type Billing,
  type BillingState
} from '@/lib/business/billing';
import { PayPlanButton } from '@/components/business/pay-plan-button';
import { SubscribeButton } from '@/components/business/subscribe-button';
import { AutoRefresh } from '@/components/orders/auto-refresh';
import { Badge } from '@/components/ui/badge';
import { Card, Eyebrow } from '@/components/ui/card';
import { formatPaise } from '@/lib/utils';

export const metadata: Metadata = { title: 'Plan' };
export const dynamic = 'force-dynamic';

const RENEW_WINDOW_DAYS = 7;
// GST is charged on top of the plan price; keep in step with GST_PERCENT in backend/src/lib/billing.ts.
const GST_PERCENT = 18;

const BADGE: Record<BillingState, { tone: 'success' | 'warning' | 'danger' | 'leaf-soft'; label: string }> = {
  trialing: { tone: 'leaf-soft', label: 'Free trial' },
  active: { tone: 'success', label: 'Active' },
  past_due: { tone: 'warning', label: 'Payment overdue' },
  suspended: { tone: 'danger', label: 'Shop hidden' }
};

export default async function BillingPage() {
  const { shop } = await requireShop();
  const billing = shop.status === 'approved' ? await loadBilling() : null;

  return (
    <div className="animate-rise grid gap-5">
      <div>
        <Eyebrow>{shop.shop_name}</Eyebrow>
        <h1 className="mt-2 font-display text-[1.9rem] leading-[1.05] font-extrabold tracking-[-0.045em]">
          Your plan
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          One flat monthly fee. No commission on orders and no fee per order.
        </p>
      </div>

      {!billing ? (
        <Card className="p-5 sm:p-6">
          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            {shop.status === 'approved'
              ? 'We could not load your plan right now. Please try again in a moment.'
              : 'Your free trial starts the day your shop is approved.'}
          </p>
        </Card>
      ) : (
        <PlanCard billing={billing} />
      )}
    </div>
  );
}

function PlanCard({ billing }: { billing: Billing }) {
  const badge = BADGE[billing.state];
  // Older shops may still have an automatic payment from before; everyone else pays each month themselves.
  const waiting = (billing.mandate_status ?? '').toUpperCase() === 'BANK_APPROVAL_PENDING';
  const set = mandateInPlace(billing);
  const paidAhead = billing.paid_through ? new Date(billing.paid_through).getTime() - Date.now() > RENEW_WINDOW_DAYS * 86_400_000 : false;
  const gst = Math.round((billing.price_paise * GST_PERCENT) / 100);
  const total = billing.price_paise + gst;
  const price = `${formatPaise(billing.price_paise)} / month + ${GST_PERCENT}% GST`;
  const through = formatDay(billing.paid_through ?? billing.access_until);

  const headline: Record<BillingState, string> = {
    trialing: `${daysUntil(billing.trial_ends_at)} days of free trial left`,
    active: billing.cancelled ? `Your plan ends on ${through}` : `Paid until ${through}`,
    past_due: `Pay within ${daysUntil(billing.access_until)} days to stay visible`,
    suspended: 'Customers cannot find your shop right now'
  };

  const body: Record<BillingState, string> = {
    trialing: billing.paid_through
      ? `Thank you, your first month is paid. It starts when your trial ends on ${formatDay(billing.trial_ends_at)}.`
      : `Your shop is fully live during the trial. Pay ${formatPaise(total)} (${price}) before ${formatDay(billing.trial_ends_at)} to stay visible after it. The month you pay for starts when the trial ends.`,
    active: set
      ? 'Your shop is visible and taking orders. The next payment is taken automatically.'
      : paidAhead
        ? `Your shop is visible and taking orders. You can pay for the next month from ${formatDay(new Date(new Date(billing.paid_through!).getTime() - RENEW_WINDOW_DAYS * 86_400_000).toISOString())}.`
        : `Your month ends on ${through}. Pay now for the next one; it starts the day this one ends.`,
    past_due:
      'Your paid month has ended. Your shop is still visible for a few days, then it is hidden until you pay.',
    suspended:
      'Your plan is unpaid, so your shop is hidden and cannot take new orders. Orders you already have can still be completed. Pay and your shop returns at once.'
  };

  // Pay for one month at a time: any time in the trial or after it lapses, and in the last week of a paid month.
  const canPay = !set && !waiting && !paidAhead;

  return (
    <Card className="grid gap-4 p-5 sm:p-6">
      {/* While the bank confirms, look again every few seconds so the result shows without a reload. */}
      {waiting && <AutoRefresh everyMs={5_000} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-extrabold tracking-[-0.03em]">{headline[billing.state]}</h2>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </div>
      <p className="text-sm leading-relaxed text-[var(--text-muted)]">{body[billing.state]}</p>

      <dl className="grid gap-1 rounded-[18px] bg-[var(--tile)] p-3.5 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--text-muted)]">Plan</dt>
          <dd className="font-bold">{formatPaise(billing.price_paise)} / month</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--text-muted)]">GST ({GST_PERCENT}%)</dt>
          <dd className="font-bold">{formatPaise(gst)}</dd>
        </div>
        <div className="flex justify-between gap-3 border-t border-[var(--line)] pt-1">
          <dt className="text-[var(--text-muted)]">You pay each month</dt>
          <dd className="font-bold">{formatPaise(total)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--text-muted)]">Paid until</dt>
          <dd className="font-bold">{billing.paid_through ? formatDay(billing.paid_through) : 'Not paid yet'}</dd>
        </div>
        {(set || waiting) && (
          <div className="flex justify-between gap-3">
            <dt className="text-[var(--text-muted)]">Automatic payment</dt>
            <dd className="font-bold">{waiting ? 'Waiting for your bank' : 'On'}</dd>
          </div>
        )}
      </dl>

      {waiting && (
        <p className="text-sm text-[var(--text-muted)]">
          Your bank is confirming the approval. This page updates by itself, so you can leave it open.
        </p>
      )}

      {canPay && (
        <Suspense>
          <PayPlanButton
            label={
              billing.state === 'suspended'
                ? `Pay ${formatPaise(total)} and bring my shop back`
                : `Pay ${formatPaise(total)} for 1 month`
            }
          />
        </Suspense>
      )}
      <p className="text-xs text-[var(--text-muted)]">
        One payment covers 30 days. Nothing is taken automatically; we remind you before your month ends.
      </p>
      {set && !waiting && (
        <div className="border-t border-[var(--line)] pt-3">
          <SubscribeButton cancel label="Stop automatic payment" />
        </div>
      )}
    </Card>
  );
}
