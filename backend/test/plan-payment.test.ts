import { describe, expect, it } from 'vitest';
import { canPayNow, planOrderId, sellerFromPlanOrder, type Billing } from '../src/lib/billing.js';

const seller = '3f2a9c1e-7b4d-4e8a-9c2f-0a1b2c3d4e5f';
const base: Billing = {
  state: 'trialing',
  price_paise: 50000,
  trial_ends_at: '2026-12-20T00:00:00Z',
  paid_through: null,
  access_until: '2026-12-25T00:00:00Z',
  cancelled: false,
  mandate_status: null,
  grace_days: 5
};

describe('plan order ids', () => {
  it('round-trips the shop id and fits Cashfree length limits', () => {
    const id = planOrderId(seller, Date.UTC(2026, 11, 1));
    expect(id.startsWith('plan_')).toBe(true);
    expect(id.length).toBeLessThanOrEqual(50);
    expect(sellerFromPlanOrder(id)).toBe(seller);
  });

  it('ignores ids that are not plan orders', () => {
    expect(sellerFromPlanOrder('LT-1234')).toBeNull();
    expect(sellerFromPlanOrder('plan_nothex_abc')).toBeNull();
  });
});

describe('when a shop may pay', () => {
  const now = Date.UTC(2026, 11, 1);
  it('always during the trial when nothing is paid', () => {
    expect(canPayNow(base, now)).toBe(true);
  });
  it('not when paid for more than a week ahead', () => {
    expect(canPayNow({ ...base, paid_through: new Date(now + 20 * 86_400_000).toISOString() }, now)).toBe(false);
  });
  it('in the last week of a paid month, and after a lapse', () => {
    expect(canPayNow({ ...base, paid_through: new Date(now + 5 * 86_400_000).toISOString() }, now)).toBe(true);
    expect(canPayNow({ ...base, paid_through: new Date(now - 2 * 86_400_000).toISOString() }, now)).toBe(true);
  });
});

describe('plan charge with GST', () => {
  it('adds 18% GST on top of the plan price', async () => {
    const { planCharge } = await import('../src/lib/billing.js');
    expect(planCharge(50000)).toEqual({ price: 50000, gst: 9000, total: 59000 });
  });
});
