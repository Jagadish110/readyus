import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { newSubscriptionId, readPayment, mandateInPlace } from '../src/lib/billing.js';
import { CashfreeError, toPayoutStatus, toPaise, toRupees, verifyWebhookSignature } from '../src/lib/cashfree.js';
import { isUnknownVendor, payoutAlert } from '../src/lib/payouts.js';
import { findSubscriptionId, findVendorId } from '../src/routes/webhooks.js';

const KEY = 'cfsk_ma_test_0123456789abcdef';
const sign = (timestamp: string, body: string) => createHmac('sha256', KEY).update(timestamp + body).digest('base64');

describe('webhook signature', () => {
  const body = '{"type":"PAYMENT_SUCCESS_WEBHOOK"}';
  const now = String(Date.now());

  it('accepts a correct signature', () => {
    expect(verifyWebhookSignature(body, now, sign(now, body))).toBe(true);
  });

  it('rejects a changed body, a wrong signature and missing parts', () => {
    expect(verifyWebhookSignature(body + ' ', now, sign(now, body))).toBe(false);
    expect(verifyWebhookSignature(body, now, 'bm9wZQ==')).toBe(false);
    expect(verifyWebhookSignature(body, '', sign('', body))).toBe(false);
    expect(verifyWebhookSignature(body, now, '')).toBe(false);
  });

  it('rejects a captured webhook replayed an hour later', () => {
    const old = String(Date.now() - 60 * 60 * 1000);
    expect(verifyWebhookSignature(body, old, sign(old, body))).toBe(false);
  });
});

describe('money conversion', () => {
  it('round-trips rupees and paise without float drift', () => {
    expect(toPaise(499.99)).toBe(49999);
    expect(toPaise(0.1 + 0.2)).toBe(30);
    expect(toRupees(49900)).toBe(499);
  });
});

describe('vendor status mapping', () => {
  it('maps Cashfree states to the few a shop sees', () => {
    expect(toPayoutStatus('ACTIVE')).toBe('activated');
    expect(toPayoutStatus('in_bank_validation')).toBe('under_review');
    expect(toPayoutStatus('BANK_VALIDATION_FAILED')).toBe('needs_clarification');
    expect(toPayoutStatus('ON_HOLD')).toBe('needs_clarification');
    expect(toPayoutStatus('BLOCKED')).toBe('rejected');
    expect(toPayoutStatus(undefined)).toBe('created');
  });
});

describe('payout status changes', () => {
  it('tells the owner when they are verified, or when something needs fixing', () => {
    expect(payoutAlert('under_review', 'activated')?.title).toMatch(/online payments/);
    expect(payoutAlert('under_review', 'needs_clarification')?.title).toMatch(/correction/);
    expect(payoutAlert('activated', 'rejected')?.title).toMatch(/off/);
  });

  it('stays quiet when nothing changed, or when details are simply being checked again', () => {
    expect(payoutAlert('activated', 'activated')).toBeNull();
    expect(payoutAlert('needs_clarification', 'under_review')).toBeNull();
    expect(payoutAlert('created', 'under_review')).toBeNull();
  });

  it('recognises a vendor Cashfree does not know, and no other failure', () => {
    expect(isUnknownVendor(new CashfreeError('vendor does not exist', 400))).toBe(true);
    expect(isUnknownVendor(new CashfreeError('Not found', 404))).toBe(true);
    expect(isUnknownVendor(new CashfreeError('Something went wrong', 500))).toBe(false);
    expect(isUnknownVendor(new CashfreeError('bad request', 400))).toBe(false);
    expect(isUnknownVendor(new Error('vendor does not exist'))).toBe(false);
  });

  it('finds the vendor id wherever Cashfree nests it', () => {
    expect(findVendorId({ data: { vendor_id: 'shop_abc123' } })).toBe('shop_abc123');
    expect(findVendorId({ data: { vendor: { vendor_id: 'shop_x12' } }, type: 'VENDOR_STATUS_UPDATE' })).toBe('shop_x12');
    expect(findVendorId({ data: {} })).toBeNull();
    expect(findVendorId({ vendor_id: 'has space' })).toBeNull();
  });
});

describe('subscription helpers', () => {
  it('finds the subscription id wherever Cashfree nests it', () => {
    expect(findSubscriptionId({ data: { subscription: { subscription_id: 'sub_abc' } } })).toBe('sub_abc');
    expect(findSubscriptionId({ data: { payment: { subscription_id: 'sub_x' } }, type: 'T' })).toBe('sub_x');
    expect(findSubscriptionId({ data: {} })).toBeNull();
    expect(findSubscriptionId({ subscription_id: 'has space' })).toBeNull();
    expect(findSubscriptionId(null)).toBeNull();
  });

  it('makes a Cashfree-safe, unique subscription id', () => {
    const a = newSubscriptionId('11111111-2222-3333-4444-555555555555', 1_000);
    const b = newSubscriptionId('11111111-2222-3333-4444-555555555555', 2_000);
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(a).not.toBe(b);
  });

  it('reads a payment across field-name variants', () => {
    const fallback = new Date('2026-01-01T00:00:00Z');
    expect(readPayment({ cf_payment_id: 77, payment_amount: 499, payment_completion_time: '2026-03-01T10:00:00Z' }, fallback)).toEqual({
      id: '77',
      amountPaise: 49900,
      paidAt: new Date('2026-03-01T10:00:00Z')
    });
    const bare = readPayment({ payment_id: 'p1', payment_amount: '499.00' }, fallback);
    expect(bare.id).toBe('p1');
    expect(bare.paidAt).toEqual(fallback);
    expect(readPayment({}, fallback).id).toBeNull();
  });

  it('treats a mandate waiting on the bank as already set up', () => {
    expect(mandateInPlace('ACTIVE')).toBe(true);
    expect(mandateInPlace('bank_approval_pending')).toBe(true);
    expect(mandateInPlace('INITIALIZED')).toBe(false);
    expect(mandateInPlace(null)).toBe(false);
  });
});

describe('payoutDetail', () => {
  const stale = { status: 'IN_BANK_VALIDATION', remarks: 'Account not available for vpa' };

  it('hides an old complaint while the corrected details are still being checked, or once accepted', async () => {
    const { payoutDetail } = await import('../src/lib/cashfree.js');
    expect(payoutDetail('under_review', stale)).toBe('');
    expect(payoutDetail('created', stale)).toBe('');
    expect(payoutDetail('activated', { ...stale, status: 'ACTIVE' })).toBe('');
  });

  it('shows Cashfree’s reason when the shop really needs to fix something', async () => {
    const { payoutDetail } = await import('../src/lib/cashfree.js');
    expect(payoutDetail('needs_clarification', { remarks: 'Account not available for vpa' })).toBe('Account not available for vpa');
    expect(payoutDetail('rejected', { remarks: 'Blocked' })).toBe('Blocked');
  });
});
