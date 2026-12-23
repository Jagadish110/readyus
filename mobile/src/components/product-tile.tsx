import { useState } from 'react';
import { router } from 'expo-router';
import { AddSheet } from '@/components/add-sheet';
import { MenuTile, PlusButton } from '@/components/home-design';
import { useProductInCart } from '@/components/product-bits';
import { useCart } from '@/lib/cart';
import { useLiked } from '@/lib/liked';
import { showClosed } from '@/lib/closed';
import { formatRupees } from '@/lib/format';
import type { NearbyProduct } from '@/lib/types';

/**
 * A real dish or item as a grid tile. The + adds one (or opens the size / add-on sheet when the dish has
 * choices), a closed shop says so instead, and the photo or name opens the dish page.
 */
export function ProductTile({ product }: { product: NearbyProduct }) {
  const [sheet, setSheet] = useState(false);
  const needsSheet = (product.variants?.length ?? 0) > 0 || (product.extras?.length ?? 0) > 0;
  const soldOut = product.stock <= 0;
  const closed = !product.business_open;
  const { quantityOf } = useCart();
  const { isLiked, toggle } = useLiked();
  const single = useProductInCart(product);
  const inCart = needsSheet ? quantityOf(product.id) : single.quantity;

  const open = () => (closed ? showClosed(product.seller_name) : router.push({ pathname: '/product/[id]', params: { id: product.id } }));
  const add = () => {
    if (closed) return showClosed(product.seller_name);
    if (needsSheet) return setSheet(true);
    if (inCart > 0) return single.more();
    single.addFirst();
  };

  return (
    <>
      <MenuTile
        name={product.name}
        price={formatRupees(product.price)}
        pricePrefix={(product.variants?.length ?? 0) > 0 ? 'from' : undefined}
        image={product.images?.[0] ?? null}
        onOpen={open}
        dimmed={soldOut || closed}
        note={soldOut ? 'Sold out' : closed ? 'Closed' : undefined}
        liked={isLiked(product.id)}
        rating={Number(product.rating) || 0}
        ratingCount={Number(product.rating_count) || 0}
        onLike={() => toggle(product.id)}
        action={<PlusButton label={`Add ${product.name}`} count={inCart} onPress={add} disabled={soldOut || (!needsSheet && single.atMax)} />}
      />
      {needsSheet && !closed ? <AddSheet product={product} visible={sheet} onClose={() => setSheet(false)} /> : null}
    </>
  );
}

/** A photo for a real food category, matched by its name; categories with no match show an icon. */
export function foodCategoryPhoto(name: string): number | null {
  const n = name.toLowerCase();
  // Most specific first: "Chicken noodles" is Chinese, "Chicken roll" is a roll, "Combo meal" is a combo.
  if (/fish|prawn|shrimp|seafood|crab/.test(n)) return require('../../assets/food/seafood.jpg');
  if (/chinese|noodle|manchurian|hakka|fried rice/.test(n)) return require('../../assets/food/noodles.jpg');
  if (/roll|wrap|shawarma|frankie/.test(n)) return require('../../assets/food/wrap.jpg');
  if (/combo|thali/.test(n)) return require('../../assets/food/thali.jpg');
  if (/curr|masala|gravy|paneer/.test(n)) return require('../../assets/food/curry.jpg');
  if (/bakery|bread|puff|pastry/.test(n)) return require('../../assets/food/puff.jpg');
  if (/biryani|pulao|rice/.test(n)) return require('../../assets/food/biryani.jpg');
  if (/mutton|goat/.test(n)) return require('../../assets/food/biryani-mutton.jpg');
  if (/chicken|fried|wings/.test(n)) return require('../../assets/food/fried-chicken.jpg');
  if (/burger|sandwich/.test(n)) return require('../../assets/food/burger.jpg');
  if (/pizza/.test(n)) return require('../../assets/food/pizza.jpg');
  if (/dosa|tiffin|idli|breakfast|south/.test(n)) return require('../../assets/food/dosa.jpg');
  if (/kebab|tandoor|grill|bbq/.test(n)) return require('../../assets/food/kebab.jpg');
  if (/ice ?cream|dessert|shake/.test(n)) return require('../../assets/food/ice-cream.jpg');
  if (/sweet|mithai|cake/.test(n)) return require('../../assets/food/sweet.jpg');
  if (/chai|tea|coffee|beverage|drink|juice/.test(n)) return require('../../assets/food/chai.jpg');
  if (/cola|cold|soft/.test(n)) return require('../../assets/food/cola.jpg');
  if (/fries|snack|chaat|starter/.test(n)) return require('../../assets/food/fries.jpg');
  if (/meal|north|veg/.test(n)) return require('../../assets/food/pesarattu.jpg');
  return null;
}
