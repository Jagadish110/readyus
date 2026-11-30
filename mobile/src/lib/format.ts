import type { ComboItem, NearbyCategory, NearbySeller, ShopExtra } from './types';

/** Same rules as the website's src/lib/utils.ts, src/lib/menu.ts and src/lib/shop-terms.ts. */

export function formatRupees(amount: number) {
  const n = Number(amount);
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
}

export function formatDistance(km: number) {
  const n = Number(km);
  return n < 1 ? `${Math.round(n * 1000)} m` : `${n.toFixed(1)} km`;
}

/** The shop's preparation time plus about four minutes of riding per kilometre, rounded up to the next five. */
export function deliveryMinutes(distanceKm: number, prepMinutes: number) {
  const total = Math.max(Number(prepMinutes), 10) + Math.ceil(Number(distanceKm) * 4);
  return Math.ceil(total / 5) * 5;
}

export function discountPercent(price: number, mrp: number | null | undefined) {
  if (!mrp || Number(mrp) <= Number(price)) return null;
  return Math.round(((Number(mrp) - Number(price)) / Number(mrp)) * 100);
}

/** '09:00' or '21:30:00' as '9:00 am' / '9:30 pm'. */
export function formatHour(value: string | undefined | null): string {
  const match = /^(\d{1,2}):(\d{2})/.exec(value ?? '');
  if (!match) return value ?? '';
  const hour = Number(match[1]);
  const suffix = hour >= 12 ? 'pm' : 'am';
  return `${hour % 12 || 12}:${match[2]} ${suffix}`;
}

export function opensAt(open: string | undefined, close: string | undefined): string | null {
  if (!open || !close || open.slice(0, 5) === close.slice(0, 5)) return null;
  return `Opens ${formatHour(open)}`;
}

export function describeDelivery(shop: Pick<NearbySeller, 'delivery_fee' | 'free_delivery_above'>) {
  const fee = Number(shop.delivery_fee) || 0;
  const freeAbove = Number(shop.free_delivery_above) || 0;
  if (fee <= 0) return 'Free delivery';
  return freeAbove > 0 ? `${formatRupees(fee)} delivery · free above ${formatRupees(freeAbove)}` : `${formatRupees(fee)} delivery`;
}

export function comboSummary(items: ComboItem[] | null | undefined) {
  return (items ?? []).map((item) => (item.qty > 1 ? `${item.qty} × ${item.name}` : item.name)).join(' + ');
}

export function variantNoun(variantName: string | null | undefined) {
  return (variantName?.trim() || 'Size').toLowerCase();
}

export function choosePrompt(variantName: string | null | undefined) {
  return `Choose your ${variantNoun(variantName)}`;
}

export function variantCount(count: number, variantName: string | null | undefined) {
  return variantNoun(variantName) === 'size' ? `${count} sizes` : `${count} choices`;
}

/** An extra's price for a dish of this size. Matches extra_price() in the database, which is what the order charges. */
export function extraPrice(extra: ShopExtra, size: string | null | undefined) {
  const wanted = (size ?? '').trim().toLowerCase();
  const match = extra.size_prices?.find((entry) => entry.size.trim().toLowerCase() === wanted);
  return Number(match ? match.price : extra.price);
}

export function extrasSummary(extras: Array<{ label: string }> | null | undefined) {
  return extras?.length ? `+ ${extras.map((extra) => extra.label).join(', ')}` : '';
}

/** A headline for the hour in India. */
export function mealPrompt() {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date()));
  if (hour >= 5 && hour < 11) return 'What’s for breakfast?';
  if (hour >= 11 && hour < 16) return 'What’s for lunch?';
  if (hour >= 16 && hour < 19) return 'Time for a snack?';
  if (hour >= 19 && hour < 23) return 'What’s for dinner?';
  return 'Late-night cravings?';
}

/** The food categories, in the order the website's browse rail shows them (src/lib/data/food-categories.ts). */
export const FOOD_CATEGORIES: ReadonlyArray<{ key: string; name: string }> = [
  { key: 'biryani', name: 'Biryani' },
  { key: 'meals', name: 'Meals' },
  { key: 'tiffins', name: 'Tiffins' },
  { key: 'chicken', name: 'Chicken' },
  { key: 'mutton', name: 'Mutton' },
  { key: 'seafood', name: 'Fish & Prawns' },
  { key: 'curries', name: 'Curries' },
  { key: 'chinese', name: 'Chinese' },
  { key: 'pizza', name: 'Pizza' },
  { key: 'burgers', name: 'Burgers' },
  { key: 'combos', name: 'Combos' },
  { key: 'rolls', name: 'Rolls & Wraps' },
  { key: 'snacks', name: 'Snacks' },
  { key: 'kebabs', name: 'Kebabs' },
  { key: 'desserts', name: 'Sweets' },
  { key: 'bakery', name: 'Bakery' },
  { key: 'beverages', name: 'Chai & Drinks' },
];

/** The full food list with nearby counts, plus anything a shop listed under a key not in the list. */
export function foodCategoryRail(nearby: NearbyCategory[]): NearbyCategory[] {
  const counts = new Map(nearby.map((category) => [category.category_key, category]));
  const known = new Set(FOOD_CATEGORIES.map((category) => category.key));
  return [
    ...FOOD_CATEGORIES.map((category) => ({
      category_key: category.key,
      name: category.name,
      product_count: counts.get(category.key)?.product_count ?? 0,
    })),
    ...nearby.filter((category) => !known.has(category.category_key)),
  ];
}

/**
 * A category the shop named itself ("Chef's Specials"), as opposed to a key from the categories list
 * ("rice-biryani"). Keys are lower-case slugs; a typed name is stored as typed, so anything else is the shop's own.
 */
export function isOwnCategory(key: string | null | undefined) {
  return !!key && !/^[a-z0-9_-]+$/.test(key);
}

/** A menu heading for a category key: a shop's own name as typed, a key made readable. */
export function sectionName(key: string) {
  const known = FOOD_CATEGORIES.find((category) => category.key === key);
  if (known) return known.name;
  if (isOwnCategory(key)) return key;
  return key.charAt(0).toUpperCase() + key.slice(1).replace(/[_-]/g, ' ');
}
