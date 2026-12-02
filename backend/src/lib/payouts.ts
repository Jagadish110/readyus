import { cashfree, CashfreeError, payoutDetail, toPayoutStatus, type CashfreeVendor, type PayoutStatus } from './cashfree.js';
import { asService, type Q } from './db.js';

/**
 * Keeps a shop's payout status in step with Cashfree, and tells the owner when it matters. Checkout reads
 * the stored status, so a shop becomes able to take online payments the moment this records "activated",
 * whether the news came from the background check, Cashfree's webhook or the owner opening the Payouts page.
 */

type Log = { warn: (obj: object, message: string) => void };

type Alert = { title: string; body: string };

/** The changes an owner needs to hear about. Going back to "being checked" is what they just asked for. */
const ALERTS: Partial<Record<PayoutStatus, Alert>> = {
  activated: {
    title: 'You can now take online payments',
    body: 'Cashfree verified your UPI ID. Customers can pay you online from now on.'
  },
  needs_clarification: {
    title: 'Your payout details need a correction',
    body: 'Cashfree could not verify your details, so customers cannot pay you online yet. Open Payouts to see what to fix.'
  },
  rejected: {
    title: 'Online payments are off for your shop',
    body: 'Cashfree has stopped payouts to your shop. Open Payouts to see why.'
  }
};

export function payoutAlert(before: PayoutStatus, after: PayoutStatus): Alert | null {
  return before === after ? null : (ALERTS[after] ?? null);
}

/**
 * Records what Cashfree said. The row stays locked until the end, so if two of these run together only the
 * first sees a change, and the owner is told once. Returns null for a vendor that is not one of our shops.
 */
export async function applyPayoutStatus(q: Q, vendorId: string, status: PayoutStatus, detail: string) {
  const current = await q.one<{ seller_id: string; status: PayoutStatus; status_detail: string; owner: string }>(
    `select a.seller_id, a.status, a.status_detail, s.user_id as owner
     from seller_payout_accounts a join sellers s on s.id = a.seller_id
     where a.cashfree_vendor_id = $1
     for update of a`,
    [vendorId]
  );
  if (!current) return null;
  if (current.status === status && current.status_detail === detail) return { status, detail, changed: false };

  await q.rows('update seller_payout_accounts set status = $2, status_detail = $3, updated_at = now() where seller_id = $1', [
    current.seller_id,
    status,
    detail
  ]);

  const alert = payoutAlert(current.status, status);
  if (alert) {
    // The time makes each change its own alert: a shop can be verified again after changing its UPI ID.
    await q.rows(`select notify($1, 'seller', 'payment', $2, $3, '/business/payouts', $4)`, [
      current.owner,
      alert.title,
      alert.body,
      `payout:${current.seller_id}:${status}:${Date.now()}`
    ]);
  }
  return { status, detail, changed: true };
}

/** Asks Cashfree about one vendor and records the answer. Nothing a caller claims is trusted. */
export async function syncPayoutAccount(vendorId: string) {
  const vendor = await cashfree<CashfreeVendor>('GET', `/easy-split/vendors/${encodeURIComponent(vendorId)}`);
  const status = toPayoutStatus(vendor.status);
  const detail = payoutDetail(status, vendor);
  return asService((q) => applyPayoutStatus(q, vendorId, status, detail));
}

/**
 * Checks the shops still waiting on Cashfree, so one goes live without its owner opening anything, even if
 * the webhook never arrives. With `everyone`, also the shops already live, to catch one Cashfree has blocked.
 */
export async function syncPayoutAccounts(log: Log, { everyone = false } = {}) {
  const accounts = await asService((q) =>
    q.rows<{ cashfree_vendor_id: string }>(
      `select cashfree_vendor_id from seller_payout_accounts
       where cashfree_vendor_id is not null and ($1 or status <> 'activated')
       order by updated_at
       limit 200`,
      [everyone]
    )
  );

  let changed = 0;
  let failed = 0;
  for (const { cashfree_vendor_id: vendorId } of accounts) {
    try {
      if ((await syncPayoutAccount(vendorId))?.changed) changed += 1;
    } catch (cause) {
      failed += 1;
      log.warn({ vendor: vendorId, cause }, 'could not check payout status');
    }
  }
  return { checked: accounts.length, changed, failed };
}

/** A vendor Cashfree does not know (it answers 400 "vendor does not exist"): asking again will not help. */
export const isUnknownVendor = (error: unknown) =>
  error instanceof CashfreeError && (error.status === 404 || /vendor does not exist/i.test(error.message));
