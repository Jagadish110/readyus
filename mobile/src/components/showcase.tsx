import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { RadiusPicker } from '@/components/location-bits';
import { useTabBarSpace } from '@/components/mode-tabs';
import { CategoryTiles, HeroCarousel, FloatingTop, MenuGrid, MenuTile, HomeTop, SectionHeader, type Mode, type Slide } from '@/components/home-design';
import { Button, Notice } from '@/components/ui';
import { useLocation } from '@/lib/location';
import { color, font, radius } from '@/lib/theme';

/**
 * What a new customer sees before the app knows where they are. Nothing on it is made up: no shop names, prices or
 * ratings, only categories and dish photos, and a prompt to turn on location. Every shop, price and rating the
 * customer sees comes from real shops in range, which replace this screen as soon as location is on.
 *
 * Guests too: logging in is asked at checkout.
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

const ITEMS: Array<{ name: string; unit: string; category: Category; photo: number }> = [
  { name: 'Fresh tomatoes', unit: '1 kg', category: 'veggies', photo: require('../../assets/grocery/tomatoes.jpg') },
  { name: 'Onions', unit: '1 kg', category: 'veggies', photo: require('../../assets/grocery/onions.jpg') },
  { name: 'Toned milk', unit: '1 litre', category: 'dairy', photo: require('../../assets/grocery/milk.jpg') },
  { name: 'Farm eggs', unit: '12 pcs', category: 'dairy', photo: require('../../assets/grocery/eggs.jpg') },
  { name: 'Sona masoori rice', unit: '5 kg', category: 'staples', photo: require('../../assets/grocery/rice.jpg') },
  { name: 'Whole wheat atta', unit: '5 kg', category: 'staples', photo: require('../../assets/grocery/atta.jpg') },
  { name: 'Toor dal', unit: '1 kg', category: 'staples', photo: require('../../assets/grocery/dal.jpg') },
  { name: 'Sugar', unit: '1 kg', category: 'staples', photo: require('../../assets/grocery/sugar.jpg') },
  { name: 'Sunflower oil', unit: '1 litre', category: 'staples', photo: require('../../assets/grocery/oil.jpg') },
  { name: 'Fresh bread loaf', unit: '400 g', category: 'bakery', photo: require('../../assets/grocery/bread.jpg') },
  { name: 'Bath soap', unit: '4 × 100 g', category: 'care', photo: require('../../assets/grocery/soap.jpg') },
  { name: 'Toothpaste', unit: '150 g', category: 'care', photo: require('../../assets/grocery/toothpaste.jpg') },
];



const DISHES: Array<{ name: string; veg: 'veg' | 'non_veg' | 'egg'; category: Category; photo: number }> = [
  { name: 'Crispy Fried Chicken (4 pcs)', veg: 'non_veg', category: 'chicken', photo: require('../../assets/food/fried-chicken.jpg') },
  { name: 'Chicken Dum Biryani', veg: 'non_veg', category: 'biryani', photo: require('../../assets/food/biryani-chicken.jpg') },
  { name: 'Chicken Burger Meal', veg: 'non_veg', category: 'burgers', photo: require('../../assets/food/burger.jpg') },
  { name: 'Cheese Pizza', veg: 'veg', category: 'pizza', photo: require('../../assets/food/pizza.jpg') },
  { name: 'Salted French Fries', veg: 'veg', category: 'burgers', photo: require('../../assets/food/fries.jpg') },
  { name: 'Chilled Cola (500 ml)', veg: 'veg', category: 'cold', photo: require('../../assets/food/cola.jpg') },
  { name: 'Masala Dosa', veg: 'veg', category: 'tiffins', photo: require('../../assets/food/dosa.jpg') },
  { name: 'Ice Cream Cone', veg: 'veg', category: 'icecream', photo: require('../../assets/food/ice-cream.jpg') },
  { name: 'Seekh Kebab', veg: 'non_veg', category: 'kebabs', photo: require('../../assets/food/kebab.jpg') },
  { name: 'Mutton Curry', veg: 'non_veg', category: 'biryani', photo: require('../../assets/food/biryani-mutton.jpg') },
  { name: 'Idli Sambar (3 pcs)', veg: 'veg', category: 'tiffins', photo: require('../../assets/food/idli.jpg') },
  { name: 'Veg Pulao', veg: 'veg', category: 'biryani', photo: require('../../assets/food/biryani-veg.jpg') },
  { name: 'Veg Meals Plate', veg: 'veg', category: 'tiffins', photo: require('../../assets/food/pesarattu.jpg') },
  { name: 'Gulab Jamun (4 pcs)', veg: 'veg', category: 'sweets', photo: require('../../assets/food/meetha.jpg') },
  { name: 'Bakery Tarts', veg: 'egg', category: 'sweets', photo: require('../../assets/food/puff.jpg') },
  { name: 'Irani Chai', veg: 'veg', category: 'drinks', photo: require('../../assets/food/chai.jpg') },
  { name: 'Filter Coffee', veg: 'veg', category: 'drinks', photo: require('../../assets/food/coffee.jpg') },
];

export function Showcase() {
  const space = useTabBarSpace();
  // Height of the pinned top bar, so the page starts just below it (a guess until it is measured).
  const [topHeight, setTopHeight] = useState(80);
  const { status, location, useCurrent } = useLocation();
  const [mode, setMode] = useState<Mode>('food');
  const [category, setCategory] = useState<Category | null>(null);
  const food = mode === 'food';
  const switchMode = (next: Mode) => {
    setMode(next);
    setCategory(null);
  };
  const [ask, setAsk] = useState(false);
  const open = () => setAsk(true);
  // The top button asks the phone for its location straight away; the sheet (with Settings help) opens only if that is refused.
  const [tried, setTried] = useState(false);
  const turnOn = () => {
    setTried(true);
    void useCurrent();
  };
  useEffect(() => {
    if (tried && status === 'denied') setAsk(true);
  }, [tried, status]);

  // Location just turned on from the sheet: close it; the nearby shops take over this screen.
  useEffect(() => {
    if (ask && location) setAsk(false);
  }, [ask, location]);

  const tiles = (food ? CATEGORIES : ITEM_CATEGORIES).map((c) => ({ key: c.key, name: c.name, photo: c.photo }));
  const menu = food
    ? (category ? DISHES.filter((d) => d.category === category) : DISHES).map((d) => ({ name: d.name, photo: d.photo }))
    : (category ? ITEMS.filter((d) => d.category === category) : ITEMS).map((d) => ({ name: d.name, photo: d.photo }));
  const categoryName = (food ? CATEGORIES : ITEM_CATEGORIES).find((c) => c.key === category)?.name;

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView contentContainerStyle={{ paddingBottom: space + 20, gap: 20, paddingTop: topHeight + 16 }}>
        <HeroCarousel slides={food ? FOOD_SLIDES : ITEM_SLIDES} onAction={open} />

        <CategoryTiles tiles={tiles} active={category} onPick={(key) => setCategory(key as Category | null)} />

        {!category ? <NearYouCard food={food} locating={status === 'locating'} onPress={open} /> : null}

        <View style={{ gap: 12 }}>
          <SectionHeader
            icon={category ? 'pricetag' : 'flame'}
            title={category ? categoryName ?? 'Menu' : food ? 'Popular dishes' : 'Daily essentials'}
            onSeeAll={category ? () => setCategory(null) : undefined}
            seeAllLabel="Clear"
          />
          <MenuGrid>
            {menu.map((m) => (
              <MenuTile key={m.name} name={m.name} price="" meta="See prices near you" image={m.photo} onOpen={open} action={<SeeNearYou label={`See ${m.name} near you`} onPress={open} />} />
            ))}
          </MenuGrid>
        </View>
      </ScrollView>

      {/* Pinned over the page: the dishes show through as they scroll underneath. */}
      <FloatingTop onHeight={setTopHeight}>
        <HomeTop place={location?.label ?? null} locating={status === 'locating'} onLocation={turnOn} mode={mode} onMode={switchMode} />
      </FloatingTop>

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

/** In place of a shop list: the shops shown are always real ones, so until location is on there are none to show. */
function NearYouCard({ food, locating, onPress }: { food: boolean; locating: boolean; onPress: () => void }) {
  return (
    <View style={{ paddingHorizontal: 16 }}>
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.near, pressed && { opacity: 0.85 }]}>
        <View style={styles.nearPin}>
          <Ionicons name={food ? 'restaurant' : 'storefront'} size={24} color={color.brand} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={styles.nearTitle}>{food ? 'Restaurants near you' : 'Stores near you'}</Text>
          <Text style={styles.nearBody}>
            {food ? 'Turn on location to see the kitchens that deliver to you, with their prices and ratings.' : 'Turn on location to see the shops that deliver to you, with their prices.'}
          </Text>
        </View>
        <View style={styles.nearGo}>
          <Ionicons name={locating ? 'hourglass-outline' : 'location'} size={18} color={color.white} />
        </View>
      </Pressable>
    </View>
  );
}

/** The round button on a sample dish: prices come from real shops, so it asks for location instead of adding to cart. */
function SeeNearYou({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={({ pressed }) => [styles.seeGo, pressed && { transform: [{ scale: 0.92 }] }]}>
      <Ionicons name="location-outline" size={18} color={color.brand} />
    </Pressable>
  );
}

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
  near: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 20, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  nearPin: { width: 48, height: 48, borderRadius: 24, backgroundColor: color.brandSoft, alignItems: 'center', justifyContent: 'center' },
  nearTitle: { fontFamily: font.display, fontSize: 16.5, color: color.text },
  nearBody: { fontFamily: font.medium, fontSize: 13, lineHeight: 18, color: color.muted },
  nearGo: { width: 38, height: 38, borderRadius: 19, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center' },
  seeGo: { width: 34, height: 34, borderRadius: 17, backgroundColor: color.brandSoft, alignItems: 'center', justifyContent: 'center' },
  sheetBody: { textAlign: 'center', fontFamily: font.medium, fontSize: 13.5, lineHeight: 20, color: color.muted },
});
