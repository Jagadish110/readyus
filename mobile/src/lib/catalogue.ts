import { api } from './api';
import type { ListingMode, NearbyCategory, NearbyProduct, NearbySeller } from './types';

/** The public shop catalogue. Guests can browse, so these work without a login. */

export type Place = { lat: number; lng: number; radiusKm: number };
type Params = Record<string, string | number | boolean | null | undefined>;

async function rows<T>(path: string, params: Params): Promise<T[]> {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');
  const result = await api<{ rows: T[] }>(`/v1/public${path}?${query}`);
  return result.rows;
}

export function getSellers(place: Place, options: { mode?: ListingMode; search?: string; openOnly?: boolean; limit?: number } = {}) {
  return rows<NearbySeller>('/sellers', { ...place, mode: options.mode, search: options.search, openOnly: options.openOnly ?? false, limit: options.limit ?? 40 });
}

export function getProducts(
  place: Place,
  options: { mode?: ListingMode; category?: string; search?: string; sellerId?: string; sort?: string; limit?: number } = {}
) {
  return rows<NearbyProduct>('/products', {
    ...place,
    mode: options.mode,
    category: options.category,
    search: options.search,
    sellerId: options.sellerId,
    sort: options.sort ?? 'distance',
    limit: options.limit ?? 40,
  });
}

export function getCategories(place: Place, mode?: ListingMode) {
  return rows<NearbyCategory>('/categories', { ...place, mode });
}

/** A shop by id, found the way the website does it: among the shops near this location. */
export async function getSeller(place: Place, id: string) {
  const sellers = await getSellers(place, { limit: 100 });
  return sellers.find((seller) => seller.id === id) ?? null;
}

export async function getProduct(place: Place, id: string) {
  const products = await getProducts(place, { limit: 200 });
  return products.find((product) => product.id === id) ?? null;
}

/** The shop's FSSAI number, or null. A missing licence line never stops the menu from loading. */
export async function getFssai(sellerId: string) {
  try {
    const found = await rows<{ seller_id: string; fssai_number: string }>('/licences', { ids: sellerId });
    return found[0]?.fssai_number ?? null;
  } catch {
    return null;
  }
}
