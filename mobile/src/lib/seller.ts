import type { OrderStatus, PaymentMode } from './orders';

/** The shop and its orders as the seller API returns them (backend/src/routes/seller-console.ts). */

export type ShopStatus = 'pending' | 'approved' | 'rejected';

export type ShopRow = {
  id: string;
  shop_name: string;
  listing_mode: 'food' | 'items';
  status: ShopStatus;
  public_visible: boolean;
  review_note: string | null;
  business_open: boolean;
  auto_accept: boolean;
  service_radius_km: number | string;
  open_time: string;
  close_time: string;
  min_order_amount: number | string;
  delivery_fee: number | string;
  free_delivery_above: number | string;
  cod_available: boolean;
  prepaid_available: boolean;
  address: string | null;
  city: string | null;
  pincode: string | null;
  lat: number | null;
  lng: number | null;
  /** Absent while the server predates separate banner and profile photos. */
  photo_url?: string | null;
  banner_url?: string | null;
};

export type SellerOrderItem = {
  name: string;
  quantity: number;
  variant_label: string | null;
  combo_items: Array<{ name: string; qty: number }> | null;
  extras: Array<{ label: string }> | null;
  image_url: string | null;
  unit_price_paise: number;
  line_total_paise: number;
};

export type SellerOrder = {
  id: string;
  order_code: string;
  status: OrderStatus;
  total_paise: number;
  subtotal_paise: number;
  delivery_fee_paise: number;
  payment_mode: PaymentMode;
  required_online_paise: number;
  verified_prepaid_paise: number;
  accept_deadline_at: string | null;
  pay_deadline_at: string | null;
  created_at: string;
  customer_note: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_pin?: { lat: number | null; lng: number | null } | null;
  delivery_address: { recipient?: string; line1?: string; line2?: string; landmark?: string; city?: string; pincode?: string } | null;
  order_items: SellerOrderItem[];
  delivery: { agent_id: string; status: string; name: string; phone: string | null } | null;
};

export type Partner = { id: string; agent_id: string; agent: { full_name: string; phone: string; vehicle: string } | null };
export type CashRow = {
  assignment_id: string;
  order_id: string;
  order_code: string;
  agent_id: string;
  rider_name: string;
  cash_paise: number;
  delivered_at: string;
};

export const DECLINE_REASONS = [
  'An item is sold out',
  'We are too busy right now',
  'We are closing soon',
  'Sorry, we cannot take this order',
];

/** Orders still waiting for the shop to accept or decline: the ones the ring plays for. */
export const needsDecision = (order: Pick<SellerOrder, 'status'>) => order.status === 'pending' || order.status === 'payment_confirmed';

/** The whole bill is already in online: nothing to collect at the door. */
export const fullyPaidOnline = (order: Pick<SellerOrder, 'payment_mode' | 'total_paise' | 'verified_prepaid_paise'>) =>
  order.payment_mode !== 'normal_cod' && order.total_paise > 0 && order.verified_prepaid_paise >= order.total_paise;

/** Cash the rider collects at the door for this order, in paise. */
export const cashAtDoor = (order: Pick<SellerOrder, 'total_paise' | 'verified_prepaid_paise'>) =>
  Math.max(0, order.total_paise - order.verified_prepaid_paise);

export function addressLine(address: SellerOrder['delivery_address']) {
  if (!address) return '';
  return [address.line1, address.line2, address.landmark, address.city, address.pincode].filter(Boolean).join(', ');
}

/** "09:00" or "21:30:00" as the HH:MM the time fields use. */
export const hhmm = (value: string | undefined | null) => (value ?? '').slice(0, 5);

export type ProductVariantRow = { id?: string; label: string; price: number; mrp?: number | null };
export type ProductRow = {
  id: string;
  name: string;
  description: string;
  category_key: string;
  listing_mode: 'food' | 'items';
  price: number | string;
  mrp: number | string | null;
  unit: string;
  stock: number;
  images: string[];
  veg_type: string;
  spice_level: string;
  prep_minutes: number | null;
  available: boolean;
  approval_status: 'pending' | 'approved' | 'rejected';
  review_note: string | null;
  variants: ProductVariantRow[];
  variant_name: string | null;
  combo_items: Array<{ name: string; qty: number }>;
  extra_ids: string[];
};

export type ShopExtraRow = { id: string; label: string; price: number };
export type CategoryRow = { mode: 'food' | 'items'; key: string; name: string };
