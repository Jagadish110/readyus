import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireUser } from '../lib/auth.js';
import {
  canPayNow,
  cancelMandate,
  confirmPlanPaid,
  createMandate,
  createPlanOrder,
  getBilling,
  mandateInPlace,
  planCharge,
  sellerFromPlanOrder,
  shopForOwner,
  syncSubscription
} from '../lib/billing.js';
import { cashfreeConfigured, cashfreeMode } from '../lib/cashfree.js';
import { asService } from '../lib/db.js';
import { AppError } from '../lib/errors.js';

const subscriptionIdOf = (sellerId: string) =>
  asService((q) =>
    q.one<{ id: string | null }>('select cashfree_subscription_id as id from subscriptions where seller_id = $1', [sellerId])
  ).then((row) => row?.id ?? null);

/** The shop owner's monthly subscription. Every route works on the caller's own shop only. */
export const billingRoutes: FastifyPluginAsync = async (app) => {
  /** Where the subscription stands, for the billing page and the banner. */
  app.get('/', async (request) => {
    const user = await requireUser(request);
    const shop = await shopForOwner(user.id);
    const billing = await getBilling(shop.id);
    return { billing, shopStatus: shop.status };
  });

  /**
   * Starts the automatic-payment approval. Returns a session for Cashfree's popup. The price
   * comes from the shop's own subscription row, never from the browser.
   */
  app.post('/subscribe', { config: { rateLimit: { max: 10, timeWindow: '1 hour' } } }, async (request) => {
    const user = await requireUser(request);
    const shop = await shopForOwner(user.id);
    const billing = await getBilling(shop.id);

    if (!billing) throw new AppError(409, 'Billing starts once your shop is approved.', 'SHOP_NOT_APPROVED');
    if (!cashfreeConfigured()) throw new AppError(503, 'Online payments are not set up on the server yet.', 'PAYMENTS_NOT_CONFIGURED');
    if (!user.email) throw new AppError(400, 'Add an email address to your account first; the bank needs one for the mandate.');
    if (mandateInPlace(billing.mandate_status) && !billing.cancelled) {
      throw new AppError(409, 'Automatic payment is already set up.', 'ALREADY_SUBSCRIBED');
    }

    const mandate = await createMandate(shop.id, { name: shop.owner_name || shop.shop_name, phone: shop.phone, email: user.email }, billing);
    return { subscriptionSessionId: mandate.sessionId, mode: cashfreeMode };
  });

  /** Called when the popup closes: asks Cashfree what happened and records it. */
  app.post('/verify', { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (request) => {
    const user = await requireUser(request);
    const shop = await shopForOwner(user.id);
    const id = await subscriptionIdOf(shop.id);
    const billing = id ? await syncSubscription(id, request.log) : await getBilling(shop.id);
    return { billing };
  });

  /**
   * Starts a one-time payment for the next month of the plan (no automatic payment). The price comes from the
   * shop's own subscription row. Allowed any time during the trial or after a lapse, and in the last week of a
   * paid month; otherwise the shop is already paid up.
   */
  app.post('/pay', { config: { rateLimit: { max: 10, timeWindow: '10 minutes' } } }, async (request) => {
    const user = await requireUser(request);
    const shop = await shopForOwner(user.id);
    const billing = await getBilling(shop.id);

    if (!billing) throw new AppError(409, 'Your plan starts once your shop is approved.', 'SHOP_NOT_APPROVED');
    if (!cashfreeConfigured()) throw new AppError(503, 'Online payments are not set up on the server yet.', 'PAYMENTS_NOT_CONFIGURED');
    if (!canPayNow(billing)) {
      throw new AppError(409, 'Your plan is already paid. You can pay for the next month in its last week.', 'ALREADY_PAID');
    }

    const order = await createPlanOrder(
      shop.id,
      { userId: user.id, name: shop.owner_name || shop.shop_name, phone: shop.phone, email: user.email ?? null },
      billing
    );
    return { orderId: order.orderId, paymentSessionId: order.sessionId, mode: cashfreeMode, ...planCharge(billing.price_paise) };
  });

  /** Called after the payment window closes (or on the return page): asks Cashfree and records the month. */
  app.post('/pay/verify', { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (request) => {
    const user = await requireUser(request);
    const shop = await shopForOwner(user.id);
    const { orderId } = z.object({ orderId: z.string().min(10).max(60) }).parse(request.body);
    // Only this shop's own plan orders; anything else looks like a missing order.
    if (sellerFromPlanOrder(orderId) !== shop.id) throw new AppError(404, 'Payment not found.');
    const result = await confirmPlanPaid(orderId);
    return { ok: true, paid: result.paid, status: result.status, billing: result.billing ?? (await getBilling(shop.id)) };
  });

  /** Stops future charges. What the shop already paid for stays valid until it runs out. */
  app.post('/cancel', { config: { rateLimit: { max: 5, timeWindow: '1 hour' } } }, async (request) => {
    const user = await requireUser(request);
    const shop = await shopForOwner(user.id);
    const id = await subscriptionIdOf(shop.id);
    if (!id) throw new AppError(409, 'There is no automatic payment to cancel.');
    await cancelMandate(id);
    return { billing: await getBilling(shop.id) };
  });
};
