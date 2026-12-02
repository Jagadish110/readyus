import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { RadiusPicker } from '@/components/location-bits';
import { useTabBarSpace } from '@/components/mode-tabs';
import { CategoryTiles, HeroCarousel, HomeHeader, MenuGrid, MenuTile, PlusButton, RestaurantCard, SearchAndMode, SectionHeader, type Mode, type Slide } from '@/components/home-design';
import { Button, Notice } from '@/components/ui';
import { formatRupees } from '@/lib/format';
import { useLocation } from '@/lib/location';
import { color, font, radius } from '@/lib/theme';

/**
 * What a new customer sees before the app knows where they are: a showcase menu with photos and prices, so the
 * app looks like itself from the first second. Nothing here can be ordered and there are no ratings or real shop
 * names; choosing a dish asks for location, and the real shops in range replace it.
 *
 * Guests too: once location is on, the real shops in range replace this screen. Logging in is asked at checkout.
 */

type Category = 'biryani' | 'chicken' | 'burgers' | 'pizza' | 'tiffins' | 'cold' | 'kebabs' | 'icecream' | 'sweets' | 'drinks'
  | 'veggies' | 'dairy' | 'staples' | 'bakery' | 'care';

const CATEGORIES: Array<{ key: Category; name: string; photo: number }> = [
  { key: 'biryani', name: 'Biryani', photo: require('../../assets/food/biryani.jpg') },
  { key: 'chicken', name: 'Chicken', photo: require('../../assets/food/fried-chicken.jpg') },
  { key: 'burgers', name: 'Burgers', photo: require('../../assets/food/burger.jpg') },
  { key: 'pizza', name: 'Pizza', photo: require('../../assets/food/pizza.jpg') },
  { key: 'tiffins', name: 'Tiffins', photo: require('../../assets/food/dosa.jpg') },
  { key: 'cold', name: 'Cold drinks', photo: require('../../assets/food/cola.jpg') },
  { key: 'kebabs', name: 'Kebabs', photo: require('../../assets/food/kebab.jpg') },
  { key: 'icecream', name: 'Ice cream', photo: require('../../assets/food/ice-cream.jpg') },
  { key: 'sweets', name: 'Sweets', photo: require('../../assets/food/sweet.jpg') },
  { key: 'drinks', name: 'Chai', photo: require('../../assets/food/chai.jpg') },
];

const ITEM_CATEGORIES: Array<{ key: Category; name: string; photo: number }> = [
  { key: 'veggies', name: 'Vegetables', photo: require('../../assets/grocery/tomatoes.jpg') },
  { key: 'dairy', name: 'Milk & eggs', photo: require('../../assets/grocery/milk.jpg') },
  { key: 'staples', name: 'Rice & atta', photo: require('../../assets/grocery/rice.jpg') },
  { key: 'bakery', name: 'Bread', photo: require('../../assets/grocery/bread.jpg') },
  { key: 'care', name: 'Personal care', photo: require('../../assets/grocery/soap.jpg') },
];

const STORES: Array<{ name: string; kind: string; photo: number }> = [
  { name: 'Daily Basket', kind: 'Groceries · Staples', photo: require('../../assets/food/kirana.jpg') },
  { name: 'Green Leaf Veggies', kind: 'Vegetables · Fruits', photo: require('../../assets/grocery/onions.jpg') },
  { name: 'Morning Dairy', kind: 'Milk · Eggs · Curd', photo: require('../../assets/grocery/eggs.jpg') },
  { name: 'Annapurna Kirana', kind: 'Rice · Atta · Dal', photo: require('../../assets/grocery/dal.jpg') },
  { name: 'Fresh Bake House', kind: 'Bread · Buns', photo: require('../../assets/grocery/bread.jpg') },
  { name: 'Sri Sai Super Mart', kind: 'Daily needs', photo: require('../../assets/grocery/atta.jpg') },
];

const ITEMS: Array<{ name: string; unit: string; from: string; price: number; mrp?: number; category: Category; photo: number }> = [
  { name: 'Fresh tomatoes', unit: '1 kg', from: 'Green Leaf Veggies', price: 30, mrp: 40, category: 'veggies', photo: require('../../assets/grocery/tomatoes.jpg') },
  { name: 'Onions', unit: '1 kg', from: 'Green Leaf Veggies', price: 35, category: 'veggies', photo: require('../../assets/grocery/onions.jpg') },
  { name: 'Toned milk', unit: '1 litre', from: 'Morning Dairy', price: 58, category: 'dairy', photo: require('../../assets/grocery/milk.jpg') },
  { name: 'Farm eggs', unit: '12 pcs', from: 'Morning Dairy', price: 84, mrp: 90, category: 'dairy', photo: require('../../assets/grocery/eggs.jpg') },
  { name: 'Sona masoori rice', unit: '5 kg', from: 'Annapurna Kirana', price: 340, mrp: 375, category: 'staples', photo: require('../../assets/grocery/rice.jpg') },
  { name: 'Whole wheat atta', unit: '5 kg', from: 'Annapurna Kirana', price: 245, mrp: 270, category: 'staples', photo: require('../../assets/grocery/atta.jpg') },
  { name: 'Toor dal', unit: '1 kg', from: 'Annapurna Kirana', price: 160, category: 'staples', photo: require('../../assets/grocery/dal.jpg') },
  { name: 'Sugar', unit: '1 kg', from: 'Daily Basket', price: 46, category: 'staples', photo: require('../../assets/grocery/sugar.jpg') },
  { name: 'Sunflower oil', unit: '1 litre', from: 'Daily Basket', price: 155, mrp: 170, category: 'staples', photo: require('../../assets/grocery/oil.jpg') },
  { name: 'Fresh bread loaf', unit: '400 g', from: 'Fresh Bake House', price: 45, category: 'bakery', photo: require('../../assets/grocery/bread.jpg') },
  { name: 'Bath soap', unit: '4 × 100 g', from: 'Sri Sai Super Mart', price: 120, mrp: 140, category: 'care', photo: require('../../assets/grocery/soap.jpg') },
  { name: 'Toothpaste', unit: '150 g', from: 'Sri Sai Super Mart', price: 95, category: 'care', photo: require('../../assets/grocery/toothpaste.jpg') },
];

const KITCHENS: Array<{ name: string; kind: string; photo: number }> = [
  { name: 'Crunchy Coop', kind: 'Fried chicken · Fries', photo: require('../../assets/food/fried-chicken.jpg') },
  { name: 'Saffron Handi', kind: 'Biryani · Kebabs', photo: require('../../assets/food/biryani.jpg') },
  { name: 'Bun Republic', kind: 'Burgers · Combos', photo: require('../../assets/food/burger.jpg') },
  { name: 'Cheesy Crust Co.', kind: 'Pizza · Sides', photo: require('../../assets/food/pizza.jpg') },
  { name: 'Ghee Roast Corner', kind: 'South Indian · Breakfast', photo: require('../../assets/food/dosa.jpg') },
  { name: 'Frosty Spoon', kind: 'Ice cream · Cold drinks', photo: require('../../assets/food/ice-cream.jpg') },
  { name: 'Green Plate Meals', kind: 'Meals · Curries', photo: require('../../assets/food/pesarattu.jpg') },
  { name: 'Mithai Mahal', kind: 'Sweets · Snacks', photo: require('../../assets/food/sweet.jpg') },
];

const DISHES: Array<{ name: string; from: string; price: number; veg: 'veg' | 'non_veg' | 'egg'; category: Category; photo: number }> = [
  { name: 'Crispy Fried Chicken (4 pcs)', from: 'Crunchy Coop', price: 249, veg: 'non_veg', category: 'chicken', photo: require('../../assets/food/fried-chicken.jpg') },
  { name: 'Chicken Dum Biryani', from: 'Saffron Handi', price: 220, veg: 'non_veg', category: 'biryani', photo: require('../../assets/food/biryani-chicken.jpg') },
  { name: 'Chicken Burger Meal', from: 'Bun Republic', price: 179, veg: 'non_veg', category: 'burgers', photo: require('../../assets/food/burger.jpg') },
  { name: 'Cheese Pizza', from: 'Cheesy Crust Co.', price: 199, veg: 'veg', category: 'pizza', photo: require('../../assets/food/pizza.jpg') },
  { name: 'Salted French Fries', from: 'Crunchy Coop', price: 99, veg: 'veg', category: 'burgers', photo: require('../../assets/food/fries.jpg') },
  { name: 'Chilled Cola (500 ml)', from: 'Frosty Spoon', price: 40, veg: 'veg', category: 'cold', photo: require('../../assets/food/cola.jpg') },
  { name: 'Masala Dosa', from: 'Ghee Roast Corner', price: 60, veg: 'veg', category: 'tiffins', photo: require('../../assets/food/dosa.jpg') },
  { name: 'Ice Cream Cone', from: 'Frosty Spoon', price: 60, veg: 'veg', category: 'icecream', photo: require('../../assets/food/ice-cream.jpg') },
  { name: 'Seekh Kebab', from: 'Saffron Handi', price: 190, veg: 'non_veg', category: 'kebabs', photo: require('../../assets/food/kebab.jpg') },
  { name: 'Mutton Curry', from: 'Saffron Handi', price: 280, veg: 'non_veg', category: 'biryani', photo: require('../../assets/food/biryani-mutton.jpg') },
  { name: 'Idli Sambar (3 pcs)', from: 'Ghee Roast Corner', price: 40, veg: 'veg', category: 'tiffins', photo: require('../../assets/food/idli.jpg') },
  { name: 'Veg Pulao', from: 'Green Plate Meals', price: 140, veg: 'veg', category: 'biryani', photo: require('../../assets/food/biryani-veg.jpg') },
  { name: 'Veg Meals Plate', from: 'Green Plate Meals', price: 120, veg: 'veg', category: 'tiffins', photo: require('../../assets/food/pesarattu.jpg') },
  { name: 'Gulab Jamun (4 pcs)', from: 'Mithai Mahal', price: 80, veg: 'veg', category: 'sweets', photo: require('../../assets/food/meetha.jpg') },
  { name: 'Bakery Tarts', from: 'Mithai Mahal', price: 45, veg: 'egg', category: 'sweets', photo: require('../../assets/food/puff.jpg') },
  { name: 'Irani Chai', from: 'Ghee Roast Corner', price: 20, veg: 'veg', category: 'drinks', photo: require('../../assets/food/chai.jpg') },
  { name: 'Filter Coffee', from: 'Ghee Roast Corner', price: 25, veg: 'veg', category: 'drinks', photo: require('../../assets/food/coffee.jpg') },
];

export function Showcase() {
  const space = useTabBarSpace();
  const { status, location } = useLocation();
  const [mode, setMode] = useState<Mode>('food');
  const [category, setCategory] = useState<Category | null>(null);
  const [allShops, setAllShops] = useState(false);
  const food = mode === 'food';
  const switchMode = (next: Mode) => {
    setMode(next);
    setCategory(null);
    setAllShops(false);
  };
  const [ask, setAsk] = useState(false);
  const open = () => setAsk(true);

  // Location just turned on from the sheet: close it; the nearby shops take over this screen.
  useEffect(() => {
    if (ask && location) setAsk(false);
  }, [ask, location]);

  const shops = food ? KITCHENS : STORES;
  const tiles = (food ? CATEGORIES : ITEM_CATEGORIES).map((c) => ({ key: c.key, name: c.name, photo: c.photo }));
  const menu = food
    ? (category ? DISHES.filter((d) => d.category === category) : DISHES).map((d) => ({ name: d.name, price: d.price, photo: d.photo, from: d.from }))
    : (category ? ITEMS.filter((d) => d.category === category) : ITEMS).map((d) => ({ name: d.name, price: d.price, photo: d.photo, from: d.from }));
  const categoryName = (food ? CATEGORIES : ITEM_CATEGORIES).find((c) => c.key === category)?.name;

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <HomeHeader label={location?.label ?? (status === 'locating' ? 'Finding you…' : 'Turn on location')} onPress={open} />
      <SearchAndMode mode={mode} onMode={switchMode} />

      <ScrollView contentContainerStyle={{ paddingBottom: space + 20, gap: 20, paddingTop: 16 }}>
        <HeroCarousel slides={food ? FOOD_SLIDES : ITEM_SLIDES} onAction={open} />

        <CategoryTiles tiles={tiles} active={category} onPick={(key) => setCategory(key as Category | null)} />

        {!category ? (
          <View style={{ gap: 12 }}>
            <SectionHeader icon="storefront" title={food ? 'Top Restaurants' : 'Top Stores'} onSeeAll={() => setAllShops((v) => !v)} seeAllLabel={allShops ? 'Less' : 'See all'} />
            {allShops ? (
              <View style={{ paddingHorizontal: 16, gap: 12 }}>
                {shops.map((k) => (
                  <RestaurantCard key={k.name} name={k.name} image={k.photo} meta={k.kind} metaIcon="restaurant-outline" width={null} onPress={open} />
                ))}
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
                {shops.map((k) => (
                  <RestaurantCard key={k.name} name={k.name} image={k.photo} meta={k.kind} metaIcon="restaurant-outline" onPress={open} />
                ))}
              </ScrollView>
            )}
          </View>
        ) : null}

        <View style={{ gap: 12 }}>
          <SectionHeader
            icon={category ? 'pricetag' : 'flame'}
            title={category ? categoryName ?? 'Menu' : food ? 'Popular Menu Items' : 'Daily Essentials'}
            onSeeAll={category ? () => setCategory(null) : undefined}
            seeAllLabel="Clear"
          />
          <MenuGrid>
            {menu.map((m) => (
              <MenuTile key={m.name} name={m.name} price={formatRupees(m.price)} image={m.photo} meta={m.from} onOpen={open} action={<PlusButton label={`Add ${m.name}`} onPress={open} />} />
            ))}
          </MenuGrid>
        </View>
      </ScrollView>

      <LocationSheet visible={ask} onClose={() => setAsk(false)} />
    </View>
  );
}

const FOOD_SLIDES: Slide[] = [
  { tag: 'Craving something?', title: 'Delicious food', highlight: 'near you!', body: 'Explore top restaurants & order your favourite dishes', cta: 'Explore restaurants', image: require('../../assets/food/biryani-chicken.jpg') },
  { tag: 'Zero commission', title: 'Counter prices,', highlight: 'no mark-up', body: 'No platform fee. Pay what the shop charges.', cta: 'Find shops near me', image: require('../../assets/food/dosa.jpg') },
  { tag: 'Pay on delivery', title: 'Order now,', highlight: 'pay in cash', body: 'Pay the rider when your food arrives.', cta: 'Explore restaurants', image: require('../../assets/food/kebab.jpg') },
];

const ITEM_SLIDES: Slide[] = [
  { tag: 'Daily essentials', title: 'Groceries from', highlight: 'your kirana', body: 'Milk, rice, dal and more from shops nearby', cta: 'Explore stores', image: require('../../assets/food/kirana.jpg') },
  { tag: 'Zero commission', title: 'Shop prices,', highlight: 'no mark-up', body: 'No platform fee on your order.', cta: 'Find stores near me', image: require('../../assets/grocery/rice.jpg') },
  { tag: 'Pay on delivery', title: 'Order now,', highlight: 'pay in cash', body: 'Pay when your items arrive.', cta: 'Explore stores', image: require('../../assets/grocery/tomatoes.jpg') },
];

/** Asked when someone picks a sample dish: turn location on, choose how far to look. */
function LocationSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { status, error, useCurrent, openSettings, radiusKm, setRadius } = useLocation();
  const blocked = status === 'denied' && error.includes('Settings');
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 18 }]}>
          <View style={styles.handle} />
          <View style={styles.sheetPin}>
            <Ionicons name="location" size={30} color={color.brand} />
          </View>
          <Text style={styles.sheetTitle}>Turn on location to order</Text>
          <Text style={styles.sheetBody}>We show the shops that deliver to you, so you only see food that can reach you.</Text>
          <RadiusPicker value={radiusKm} onChange={setRadius} />
          {error ? <Notice tone="error">{error}</Notice> : null}
          {blocked ? (
            <Button label="Open Settings" tone="brand" onPress={openSettings} />
          ) : (
            <Button label={status === 'locating' ? 'Finding your location…' : 'Turn on location'} tone="brand" busy={status === 'locating'} onPress={useCurrent} />
          )}
          <Button label="Not now" tone="ghost" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(28,22,20,0.45)' },
  sheet: { backgroundColor: color.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 10, gap: 12 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: color.line },
  sheetPin: { alignSelf: 'center', width: 60, height: 60, borderRadius: 30, backgroundColor: color.brandSoft, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  sheetTitle: { textAlign: 'center', fontFamily: font.display, fontSize: 20, color: color.text },
  sheetBody: { textAlign: 'center', fontFamily: font.medium, fontSize: 13.5, lineHeight: 20, color: color.muted },
});
