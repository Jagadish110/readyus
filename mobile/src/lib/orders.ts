import type { NearbySeller } from './types';

/** Order states, words and rules, copied from the website's src/lib/orders/status.ts and errors.ts. */

export type OrderStatus =
  | 'pending'
  | 'payment_required'
  | 'customer_claimed_paid'
  | 'payment_confirmed'
  | 'payment_rejected'
  | 'accepted'
  | 'preparing'
  | 'packed'
  | 'assigned'
  | 'out_for_delivery'
  | 'delivered'
  | 'rejected'
  | 'cancelled_by_customer'
  | 'cancelled'
  | 'timed_out'
  | 'delivery_failed';

export type PaymentMode = 'full_prepaid' | 'normal_cod' | 'cod_partial_prepayment';

export const TIMELINE = [
  { key: 'placed', label: 'Order placed' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
  { key: 'picked_up', label: 'Picked up' },
  { key: 'delivered', label: 'Delivered' },
] as const;

export const ACCEPT_WINDOW_SECONDS = 300;

export function stepOf(status: OrderStatus): number {
  switch (status) {
    case 'accepted':
      return 1;
    case 'preparing':
      return 2;
    case 'packed':
    case 'assigned':
      return 3;
    case 'out_for_delivery':
      return 4;
    case 'delivered':
      return 5;
    default:
      return 0;
  }
}

const ENDED = new Set<OrderStatus>(['rejected', 'cancelled_by_customer', 'cancelled', 'timed_out', 'delivery_failed']);
export const isEnded = (status: OrderStatus) => ENDED.has(status);
export const isActive = (status: OrderStatus) => !ENDED.has(status) && status !== 'delivered';
/** Customers can back out only until the shop accepts. cancel_order() in the database enforces the same rule. */
export const canCancel = (status: OrderStatus, acceptedAt: string | null) =>
  !acceptedAt && ['pending', 'payment_required', 'payment_rejected'].includes(status);

/** The shop has accepted and the order is still on its way: the order page says why Cancel is gone. */
export const cancelClosed = (status: OrderStatus, acceptedAt: string | null) =>
  isActive(status) && (Boolean(acceptedAt) || ['accepted', 'preparing', 'packed', 'assigned', 'out_for_delivery'].includes(status));

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Waiting for the shop',
  payment_required: 'Pay to confirm',
  customer_claimed_paid: 'Payment being checked',
  payment_confirmed: 'Payment confirmed',
  payment_rejected: 'Payment not found',
  accepted: 'Accepted',
  preparing: 'Preparing',
  packed: 'Ready for pickup',
  assigned: 'Rider assigned',
  out_for_delivery: 'On the way',
  delivered: 'Delivered',
  rejected: 'Declined by the shop',
  cancelled_by_customer: 'Cancelled',
  cancelled: 'Cancelled',
  timed_out: 'Shop did not respond',
  delivery_failed: 'Could not be delivered',
};

export type Tone = 'warning' | 'leaf' | 'danger' | 'success' | 'neutral';
export const STATUS_TONE: Record<OrderStatus, Tone> = {
  pending: 'warning',
  payment_required: 'warning',
  customer_claimed_paid: 'warning',
  payment_confirmed: 'leaf',
  payment_rejected: 'danger',
  accepted: 'leaf',
  preparing: 'leaf',
  packed: 'leaf',
  assigned: 'leaf',
  out_for_delivery: 'leaf',
  delivered: 'success',
  rejected: 'danger',
  cancelled_by_customer: 'neutral',
  cancelled: 'neutral',
  timed_out: 'neutral',
  delivery_failed: 'danger',
};

export const PAID_BY: Record<PaymentMode, string> = {
  full_prepaid: 'Paid online',
  normal_cod: 'Cash on delivery',
  cod_partial_prepayment: 'Part online, part cash',
};

export function formatPaise(paise: number) {
  const rupees = Number(paise) / 100;
  return `₹${rupees.toLocaleString('en-IN', { minimumFractionDigits: rupees % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
}

export function formatClock(date: Date) {
  return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

export function formatWhen(iso: string) {
  const date = new Date(iso);
  const today = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  return sameDay
    ? `Today, ${formatClock(date)}`
    : `${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${formatClock(date)}`;
}

/** The delivery charge a shop adds to this subtotal, as place_order works it out. */
export function deliveryFeeFor(shop: Pick<NearbySeller, 'delivery_fee' | 'free_delivery_above'>, subtotal: number) {
  const fee = Number(shop.delivery_fee) || 0;
  const freeAbove = Number(shop.free_delivery_above) || 0;
  if (fee <= 0) return 0;
  return freeAbove > 0 && subtotal >= freeAbove ? 0 : fee;
}

export function shortOfMinimum(shop: Pick<NearbySeller, 'min_order_amount'>, subtotal: number) {
  const minimum = Number(shop.min_order_amount) || 0;
  return minimum > 0 && subtotal < minimum ? minimum - subtotal : null;
}

export function moreForFreeDelivery(shop: Pick<NearbySeller, 'delivery_fee' | 'free_delivery_above'>, subtotal: number) {
  const freeAbove = Number(shop.free_delivery_above) || 0;
  if ((Number(shop.delivery_fee) || 0) <= 0 || freeAbove <= 0 || subtotal >= freeAbove) return null;
  return freeAbove - subtotal;
}

const KNOWN: Record<string, string> = {
  AUTH_REQUIRED: 'Please log in to continue.',
  ADDRESS_NOT_FOUND: 'That address could not be found. Pick another one.',
  SELLER_NOT_FOUND: 'This shop is no longer available.',
  SELLER_UNAVAILABLE: 'This shop is not taking orders right now.',
  SELLER_NOT_ACCEPTING_ORDERS: 'This shop is not taking new orders right now.',
  SHOP_CLOSED: 'This shop is closed right now. Try again when it opens, or choose another shop.',
  SELLER_LOCATION_REQUIRED: 'This shop has not set its location yet.',
  OUTSIDE_DELIVERY_RADIUS: 'This shop does not deliver that far. Choose an address closer to it.',
  CART_EMPTY: 'Your cart for this shop is empty.',
  BELOW_MIN_ORDER: 'This order is below the shop minimum. Add a little more from the same shop.',
  BELOW_MIN_QUANTITY: 'An item is below its minimum quantity.',
  PRODUCT_UNAVAILABLE: 'An item is no longer available.',
  VARIANT_NOT_FOUND: 'A size you picked is no longer on the menu. Remove it and choose again.',
  EXTRA_NOT_FOUND: 'An extra you added is no longer offered. Remove that dish from your cart and add it again.',
  PREPAID_NOT_OFFERED: 'This shop is not taking online payments right now. Choose cash on delivery.',
  COD_NOT_OFFERED: 'This shop does not take cash on delivery, and the app only supports cash for now.',
  INSUFFICIENT_STOCK: 'There is not enough stock left for an item.',
  ORDER_NOT_FOUND: 'We could not find that order.',
  ORDER_NOT_CANCELLABLE: 'The shop has already accepted this order, so it can no longer be cancelled. Please call the shop if you need help.',
  ORDER_NOT_STARTED: 'You can report a problem once the shop has accepted the order.',
  TOO_MANY_ISSUES: 'You already have three open problems on this order. Wait for the shop to reply.',
  ORDER_NOT_DELIVERED: 'You can rate an order once it is delivered.',
  INVALID_RATING: 'Ratings go from 1 to 5 stars.',
};

/** Turns a code from the database ("INSUFFICIENT_STOCK:Paneer") into a sentence. */
export function friendlyError(message: string | undefined | null) {
  if (!message) return 'Something went wrong. Please try again.';
  const code = Object.keys(KNOWN).find((key) => message.includes(key));
  if (!code) return message.includes(' ') ? message : 'Something went wrong. Please try again.';
  const detail = message.split(`${code}:`)[1]?.trim();
  return detail ? `${KNOWN[code]} (${detail})` : KNOWN[code]!;
}

export const ISSUE_KINDS: Array<[string, string]> = [
  ['missing_item', 'An item is missing'],
  ['wrong_item', 'Wrong item'],
  ['quality', 'Food or item quality'],
  ['late', 'It is very late'],
  ['not_delivered', 'Marked delivered but I did not get it'],
  ['payment', 'A payment problem'],
  ['other', 'Something else'],
];
