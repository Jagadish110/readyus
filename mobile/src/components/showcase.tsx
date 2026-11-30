import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { RadiusPicker } from '@/components/location-bits';
import { useTabBarSpace } from '@/components/mode-tabs';
import { AddButton, VegMark } from '@/components/product-bits';
import { Button, Notice } from '@/components/ui';
import { formatRupees, mealPrompt } from '@/lib/format';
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
type Mode = 'food' | 'items';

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
  const insets = useSafeAreaInsets();
  const space = useTabBarSpace();
  const { status, location } = useLocation();
  const [mode, setMode] = useState<Mode>('food');
  const [category, setCategory] = useState<Category | null>(null);
  const food = mode === 'food';
  const switchMode = (next: Mode) => {
    setMode(next);
    setCategory(null);
  };
  const [ask, setAsk] = useState(false);
  const dishes = category ? DISHES.filter((d) => d.category === category) : DISHES;
  const items = category ? ITEMS.filter((d) => d.category === category) : ITEMS;
  // Once location is on, the real shops replace this screen, so nobody here needs to log in first.
  const needsLogin = false;
  const logIn = () => router.push({ pathname: '/sign-in', params: { mode: 'customer' } });
  const open = () => (needsLogin ? logIn() : setAsk(true));

  // Location just turned on from the sheet: close it; the nearby shops take over this screen.
  useEffect(() => {
    if (ask && location) setAsk(false);
  }, [ask, location]);

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={needsLogin ? 'Log in to see shops near you' : 'Turn on location to see shops near you'} onPress={open} style={styles.loc}>
          <View style={styles.pin}>
            <Ionicons name="location" size={18} color={color.brand} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.locSmall}>Deliver to</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={styles.locText} numberOfLines={1}>{location?.label ?? (status === 'locating' ? 'Finding you…' : 'Turn on location')}</Text>
              <Ionicons name="chevron-down" size={14} color={color.text} />
            </View>
          </View>
        </Pressable>
        <View style={styles.switch} accessibilityRole="tablist">
          {(['food', 'items'] as const).map((key) => (
            <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: mode === key }} onPress={() => switchMode(key)} style={[styles.switchTab, mode === key && styles.switchOn]}>
              <Ionicons name={key === 'food' ? 'restaurant-outline' : 'basket-outline'} size={15} color={mode === key ? color.white : color.text} />
              <Text style={[styles.switchText, mode === key && { color: color.white }]}>{key === 'food' ? 'Food' : 'Items'}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: space + 20, gap: 18, paddingTop: 14 }}>
        <Pressable accessibilityRole="button" onPress={open} style={styles.banner}>
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={styles.bannerTitle}>{food ? mealPrompt() : 'Daily essentials from shops nearby'}</Text>
            <Text style={styles.bannerBody}>{needsLogin ? 'Log in or sign up to order from shops near you.' : 'Turn on location to order from shops near you.'}</Text>
            <View style={styles.bannerButton}>
              <Ionicons name={needsLogin ? 'person' : 'navigate'} size={14} color={color.leafInk} />
              <Text style={styles.bannerButtonText}>{needsLogin ? 'Log in or sign up' : 'Use my location'}</Text>
            </View>
          </View>
          <Image source={food ? require('../../assets/food/biryani.jpg') : require('../../assets/food/kirana.jpg')} style={styles.bannerPhoto} contentFit="cover" />
        </Pressable>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}>
          {(food ? CATEGORIES : ITEM_CATEGORIES).map((c) => {
            const on = category === c.key;
            return (
              <Pressable key={c.key} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setCategory(on ? null : c.key)} style={styles.category}>
                <View style={[styles.categoryRing, on && { borderColor: color.brand }]}>
                  <Image source={c.photo} style={styles.categoryPhoto} contentFit="cover" />
                </View>
                <Text style={[styles.categoryName, on && { color: color.brandDark }]}>{c.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {!category ? (
          <View style={{ gap: 10 }}>
            <SectionHead title={food ? 'Kitchens' : 'Shops'} />
            <Marquee key={mode} width={(food ? KITCHENS : STORES).length * (KITCHEN_WIDTH + KITCHEN_GAP)}>
              {(copy) =>
                (food ? KITCHENS : STORES).map((k) => (
                  <Pressable
                    key={`${copy}-${k.name}`}
                    accessibilityRole="button"
                    accessibilityLabel={`${k.name}, ${k.kind}`}
                    onPress={open}
                    style={[styles.kitchen, { marginRight: KITCHEN_GAP }]}
                  >
                    <Image source={k.photo} style={styles.kitchenPhoto} contentFit="cover" />
                    <View style={{ padding: 10, gap: 2 }}>
                      <Text style={styles.name} numberOfLines={1}>{k.name}</Text>
                      <Text style={styles.small} numberOfLines={1}>{k.kind}</Text>
                    </View>
                  </Pressable>
                ))
              }
            </Marquee>
          </View>
        ) : null}

        {!food ? (
          <View style={{ gap: 10 }}>
            <SectionHead title="Daily essentials" />
            <View style={styles.list}>
              {items.map((item, index) => (
                <View key={item.name} style={[styles.dish, index > 0 && styles.dishLine]}>
                  <Pressable accessibilityRole="imagebutton" accessibilityLabel={`Photo of ${item.name}`} onPress={open}>
                    <Image source={item.photo} style={styles.itemPhoto} contentFit="cover" />
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={item.name} onPress={open} style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.name}>{item.name}</Text>
                    <Text style={styles.small}>{item.unit} · {item.from}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                      <Text style={styles.price}>{formatRupees(item.price)}</Text>
                      {item.mrp ? <Text style={styles.mrp}>{formatRupees(item.mrp)}</Text> : null}
                    </View>
                  </Pressable>
                  <AddButton onPress={open} label={`Add ${item.name}`} />
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {food ? (
        <View style={{ gap: 10 }}>
          <SectionHead title="Popular dishes" />
          <View style={styles.list}>
            {dishes.map((dish, index) => (
              <View key={dish.name} style={[styles.dish, index > 0 && styles.dishLine]}>
                <Pressable accessibilityRole="button" accessibilityLabel={dish.name} onPress={open} style={{ flex: 1, gap: 3 }}>
                  <VegMark type={dish.veg} size={13} />
                  <Text style={styles.name}>{dish.name}</Text>
                  <Text style={styles.price}>{formatRupees(dish.price)}</Text>
                  <Text style={styles.small}>{dish.from}</Text>
                </Pressable>
                <View style={{ alignItems: 'center' }}>
                  <Pressable accessibilityRole="imagebutton" accessibilityLabel={`Photo of ${dish.name}`} onPress={open}>
                    <Image source={dish.photo} style={styles.dishPhoto} contentFit="cover" />
                  </Pressable>
                  <View style={{ marginTop: -19 }}>
                    <AddButton onPress={open} label={`Add ${dish.name}`} />
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>
        ) : null}
      </ScrollView>

      <LocationSheet visible={ask} onClose={() => setAsk(false)} />
    </View>
  );
}

function SectionHead({ title }: { title: string }) {
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.section}>{title}</Text>
    </View>
  );
}

const KITCHEN_WIDTH = 190;
const KITCHEN_GAP = 12;
/** Points per second: slow enough to read a card as it passes. */
const DRIFT_SPEED = 34;

/**
 * A row that drifts left to right without end: the cards are drawn twice side by side, and the pair slides by
 * exactly one set's width before starting again, so the join is invisible. With "remove animations" on in the
 * phone's settings it is an ordinary swipeable row instead.
 */
function Marquee({ width, children }: { width: number; children: (copy: number) => ReactNode }) {
  const x = useRef(new Animated.Value(-width)).current;
  const [still, setStill] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {});
  }, []);

  useEffect(() => {
    if (still) return;
    x.setValue(-width);
    const loop = Animated.loop(
      Animated.timing(x, { toValue: 0, duration: (width / DRIFT_SPEED) * 1000, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' })
    );
    loop.start();
    return () => loop.stop();
  }, [still, width, x]);

  if (still) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
        {children(0)}
      </ScrollView>
    );
  }
  return (
    <View style={{ overflow: 'hidden' }}>
      <Animated.View style={{ flexDirection: 'row', width: width * 2, transform: [{ translateX: x }] }}>
        {children(0)}
        {children(1)}
      </Animated.View>
    </View>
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
  switch: { flexDirection: 'row', gap: 8, marginTop: 10 },
  switchTab: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', height: 38, borderRadius: radius.pill, borderWidth: 1.5, borderColor: color.line, backgroundColor: color.surface },
  switchOn: { backgroundColor: color.leaf, borderColor: color.leaf },
  switchText: { fontFamily: font.bold, fontSize: 14, color: color.text },
  itemPhoto: { width: 64, height: 64, borderRadius: 14, backgroundColor: color.tile },
  mrp: { fontFamily: font.semibold, fontSize: 12.5, color: color.faint, textDecorationLine: 'line-through' },
  top: { paddingHorizontal: 16, paddingBottom: 10, backgroundColor: color.paper, borderBottomWidth: 1, borderBottomColor: color.line },
  loc: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pin: { width: 38, height: 38, borderRadius: 19, backgroundColor: color.brandSoft, alignItems: 'center', justifyContent: 'center' },
  locSmall: { fontFamily: font.semibold, fontSize: 11, color: color.muted },
  locText: { fontFamily: font.bold, fontSize: 15, color: color.text },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, padding: 16, borderRadius: 24, backgroundColor: color.leafInk },
  bannerTitle: { fontFamily: font.display, fontSize: 21, lineHeight: 27, color: color.white },
  bannerBody: { fontFamily: font.medium, fontSize: 13, lineHeight: 19, color: 'rgba(255,255,255,0.85)' },
  bannerButton: { flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: color.white },
  bannerButtonText: { fontFamily: font.bold, fontSize: 12.5, color: color.leafInk },
  bannerPhoto: { width: 104, height: 104, borderRadius: 52 },
  category: { alignItems: 'center', gap: 6 },
  categoryRing: { padding: 2, borderRadius: 36, borderWidth: 2, borderColor: 'transparent' },
  categoryPhoto: { width: 62, height: 62, borderRadius: 31 },
  categoryName: { fontFamily: font.semibold, fontSize: 12.5, color: color.text },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 16 },
  section: { fontFamily: font.display, fontSize: 19, color: color.text },
  kitchen: { width: KITCHEN_WIDTH, borderRadius: 18, overflow: 'hidden', backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  kitchenPhoto: { width: '100%', height: 112 },
  sampleTag: { position: 'absolute', top: 8, left: 8, fontFamily: font.bold, fontSize: 10.5, color: color.white, backgroundColor: 'rgba(28,22,20,0.7)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  name: { fontFamily: font.bold, fontSize: 15, color: color.text },
  small: { fontFamily: font.medium, fontSize: 12, color: color.muted },
  price: { fontFamily: font.display, fontSize: 15, color: color.brandDark },
  list: { marginHorizontal: 16, borderRadius: 20, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, paddingHorizontal: 14 },
  dish: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  dishLine: { borderTopWidth: 1, borderTopColor: color.line },
  dishPhoto: { width: 104, height: 92, borderRadius: 16 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(28,22,20,0.45)' },
  sheet: { backgroundColor: color.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 10, gap: 12 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: color.line },
  sheetPin: { alignSelf: 'center', width: 60, height: 60, borderRadius: 30, backgroundColor: color.brandSoft, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  sheetTitle: { textAlign: 'center', fontFamily: font.display, fontSize: 20, color: color.text },
  sheetBody: { textAlign: 'center', fontFamily: font.medium, fontSize: 13.5, lineHeight: 20, color: color.muted },
});
