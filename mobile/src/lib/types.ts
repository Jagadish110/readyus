/** The shapes the public catalogue API returns. Copied from the website's src/lib/database.types.ts. */

export type ListingMode = 'food' | 'items';

export type ProductVariant = { id: string; label: string; price: number; mrp?: number | null; stock?: number | null };
export type ComboItem = { name: string; qty: number };
export type ShopExtra = { id: string; label: string; price: number; size_prices: Array<{ size: string; price: number }> };

export type NearbySeller = {
  id: string;
  shop_name: string;
  category: string;
  listing_mode: ListingMode;
  description: string;
  address: string;
  city: string;
  photo_url: string | null;
  banner_url: string | null;
  rating: number;
  rating_count: number;
  business_open: boolean;
  open_time?: string;
  close_time?: string;
  eta_minutes: number;
  min_order_amount: number;
  delivery_fee: number;
  free_delivery_above: number;
  cod_available: boolean;
  distance_km: number;
};

export type NearbyProduct = {
  id: string;
  seller_id: string;
  seller_name: string;
  name: string;
  description: string;
  category_key: string;
  listing_mode: ListingMode;
  price: number;
  mrp: number | null;
  unit: string;
  stock: number;
  min_order_qty: number;
  images: string[];
  veg_type: string;
  variants: ProductVariant[];
  variant_name?: string;
  combo_items?: ComboItem[];
  extras?: ShopExtra[];
  rating: number;
  rating_count: number;
  business_open: boolean;
  eta_minutes: number;
  distance_km: number;
};

export type NearbyCategory = { category_key: string; name: string; product_count: number };
