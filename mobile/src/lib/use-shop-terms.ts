import { useMemo } from 'react';
import { getSellers } from './catalogue';
import { usePlace } from './location';
import type { NearbySeller } from './types';
import { useLoad } from './use-load';

/**
 * Delivery charge, minimum order and cash-on-delivery for the shops in the cart, read from the shop listing
 * around the delivery location, like the website. A shop missing from the answer is out of range or closed down;
 * checkout gives the final word.
 */
export function useShopTerms(sellerIds: string[]) {
  const place = usePlace();
  const wanted = useMemo(() => [...new Set(sellerIds)].sort().join(','), [sellerIds]);
  const { data, loading, refresh } = useLoad(
    place && wanted
      ? async () => {
          const ids = new Set(wanted.split(','));
          const rows = await getSellers(place, { limit: 100 });
          return Object.fromEntries(rows.filter((row) => ids.has(row.id)).map((row) => [row.id, row])) as Record<string, NearbySeller>;
        }
      : null,
    [place?.lat, place?.lng, place?.radiusKm, wanted]
  );
  return { terms: data ?? {}, loaded: !loading, refresh };
}
