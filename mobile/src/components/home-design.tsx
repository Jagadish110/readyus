import { createContext, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Bell } from '@/components/bell';
import { useSession } from '@/lib/session';
import { color, font, radius } from '@/lib/theme';

/**
 * The customer home design, shared by the guest showcase and the real home: location header, search with a
 * Food / Items switch, a hero carousel, square category tiles, "Top restaurants" cards and a three-column grid of
 * dishes with an orange + button. Data comes from the screen; these pieces only draw.
 */

export type Mode = 'food' | 'items';
/** A bundled photo (require) or a web address. */
type Src = number | string;
const ORANGE = color.brand;

// ---------------------------------------------------------------- header

/**
 * The home's top bar (location, search, Food / Items), pinned over the page with a see-through paper background,
 * so the dishes stay visible as they scroll underneath. Reports its height so the page can start below it.
 */
export function FloatingTop({ children, onHeight }: { children: ReactNode; onHeight: (height: number) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" onLayout={(e) => onHeight(e.nativeEvent.layout.height)} style={[styles.floatingTop, { paddingTop: insets.top }]}>
      {children}
    </View>
  );
}

/**
 * The home's top, pinned above the page on a solid background with a line underneath:
 *   row 1: profile (left), location in the middle, notifications (right);
 *   row 2: the search box with the Food / Items switch beside it.
 * With no location yet the middle is an orange "Turn on location" button; once on, it shows the place name.
 */
export function HomeTop({
  place,
  locating,
  onLocation,
  mode,
  onMode,
}: {
  /** The place name, or null before the customer has a location. */
  place: string | null;
  locating?: boolean;
  onLocation: () => void;
  mode: Mode;
  onMode: (next: Mode) => void;
}) {
  const { session } = useSession();
  const food = mode === 'food';
  return (
    <View style={styles.top}>
      <View style={styles.topRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={() => router.push('/customer/account')} style={styles.round}>
          <Ionicons name="person" size={20} color={color.text} />
        </Pressable>

        <View style={styles.topMiddle}>
          {place ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Deliver to ${place}. Change`} onPress={onLocation} style={styles.placePill}>
              <Ionicons name="location" size={18} color={ORANGE} />
              <View style={{ flexShrink: 1 }}>
                <Text style={styles.placeSmall}>Deliver to</Text>
                <Text style={styles.placeText} numberOfLines={1}>{place}</Text>
              </View>
              <Ionicons name="chevron-down" size={15} color={color.text} />
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" onPress={onLocation} disabled={locating} style={({ pressed }) => [styles.locOn, pressed && { opacity: 0.85 }]}>
              <Ionicons name="navigate" size={16} color={color.white} />
              <Text style={styles.locOnText} numberOfLines={1}>{locating ? 'Finding you…' : 'Turn on location'}</Text>
            </Pressable>
          )}
        </View>

        {session ? (
          <View style={styles.bellBox}>
            <Bell />
          </View>
        ) : (
          // Guests have no notifications yet: the bell asks them to log in.
          <Pressable accessibilityRole="button" accessibilityLabel="Notifications. Log in to see them" onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'customer' } })} style={styles.round}>
            <Ionicons name="notifications-outline" size={20} color={color.text} />
          </Pressable>
        )}
      </View>

      <View style={styles.topRow}>
        <Pressable accessibilityRole="search" accessibilityLabel={food ? 'Search for restaurants or dishes' : 'Search for items'} onPress={() => router.push('/search')} style={styles.search}>
          <Ionicons name="search" size={19} color={color.text} />
          <Text style={styles.searchText} numberOfLines={1}>{food ? 'Search dishes…' : 'Search items…'}</Text>
        </Pressable>

        <View style={styles.modeBox} accessibilityRole="tablist">
        {(['food', 'items'] as const).map((key) => {
          const on = mode === key;
          return (
            <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onMode(key)} style={[styles.modeTab, on && styles.modeOn]}>
              <Ionicons name={key === 'food' ? 'restaurant' : 'basket-outline'} size={15} color={on ? color.white : color.text} />
              <Text style={[styles.modeText, on && { color: color.white }]}>{key === 'food' ? 'Food' : 'Items'}</Text>
            </Pressable>
          );
        })}
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------- hero carousel

export type Slide = { tag: string; title: string; highlight: string; body: string; cta: string; image: Src };

/** Three swipeable banners that move on by themselves every few seconds, with dots underneath the button. */
export function HeroCarousel({ slides, onAction }: { slides: Slide[]; onAction: () => void }) {
  const { width } = useWindowDimensions();
  const cardWidth = width - 32;
  const strip = useRef<ComponentRef<typeof ScrollView>>(null);
  const [index, setIndex] = useState(0);
  const touching = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (touching.current) return;
      setIndex((current) => {
        const next = (current + 1) % slides.length;
        strip.current?.scrollTo({ x: next * cardWidth, animated: true });
        return next;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [cardWidth, slides.length]);

  return (
    <View style={{ marginHorizontal: 16 }}>
      <ScrollView
        ref={strip}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onTouchStart={() => (touching.current = true)}
        onTouchEnd={() => (touching.current = false)}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / cardWidth))}
        style={styles.hero}
      >
        {slides.map((slide) => (
          <View key={slide.title} style={[styles.slide, { width: cardWidth }]}>
            <Image source={slide.image} style={styles.heroPhoto} contentFit="cover" />
            {/* Dark on the left so the words read; the photo shows through on the right. */}
            <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
              <Defs>
                <LinearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor="#1d1310" stopOpacity="1" />
                  <Stop offset="0.48" stopColor="#1d1310" stopOpacity="0.92" />
                  <Stop offset="0.78" stopColor="#1d1310" stopOpacity="0.15" />
                  <Stop offset="1" stopColor="#1d1310" stopOpacity="0" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#fade)" />
            </Svg>
            <View style={styles.heroCopy}>
              <Text style={styles.heroTag}>{slide.tag}</Text>
              <Text style={styles.heroTitle}>
                {slide.title}
                {'\n'}
                <Text style={{ color: '#ff8a3d' }}>{slide.highlight}</Text>
              </Text>
              <Text style={styles.heroBody} numberOfLines={2}>{slide.body}</Text>
              <Pressable accessibilityRole="button" onPress={onAction} style={({ pressed }) => [styles.heroButton, pressed && { opacity: 0.85 }]}>
                <Text style={styles.heroButtonText}>{slide.cta}</Text>
                <Ionicons name="arrow-forward" size={16} color={color.white} />
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={styles.dots} pointerEvents="none">
        {slides.map((slide, i) => (
          <View key={slide.title} style={[styles.dot, i === index && styles.dotOn]} />
        ))}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------- category tiles

export type Tile = { key: string; name: string; photo?: Src | null; icon?: keyof typeof Ionicons.glyphMap };

/** Square photo tiles in a row; the last one is "More", which shows every category. */
export function CategoryTiles({ tiles, active, onPick, show = 5 }: { tiles: Tile[]; active?: string | null; onPick: (key: string | null) => void; show?: number }) {
  const [all, setAll] = useState(false);
  const visible = all ? tiles : tiles.slice(0, show);
  const more = tiles.length > show;
  const tile = (t: Tile) => {
    const on = active === t.key;
    return (
      <Pressable key={t.key} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onPick(on ? null : t.key)} style={styles.tile}>
        <View style={[styles.tileBox, on && styles.tileOn]}>
          {t.photo ? (
            <Image source={t.photo} style={styles.tilePhoto} contentFit="cover" />
          ) : (
            <Ionicons name={t.icon ?? 'restaurant-outline'} size={26} color={color.leafInk} />
          )}
        </View>
        <Text style={[styles.tileName, on && { color: ORANGE }]} numberOfLines={1}>{t.name}</Text>
      </Pressable>
    );
  };
  if (all) {
    return (
      <View style={styles.tileWrap}>
        {visible.map(tile)}
        <MoreTile label="Less" onPress={() => setAll(false)} icon="chevron-up" />
      </View>
    );
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
      {visible.map(tile)}
      {more ? <MoreTile label="More" onPress={() => setAll(true)} icon="apps-outline" /> : null}
    </ScrollView>
  );
}

function MoreTile({ label, onPress, icon }: { label: string; onPress: () => void; icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label} categories`} onPress={onPress} style={styles.tile}>
      <View style={[styles.tileBox, { backgroundColor: color.surface }]}>
        <Ionicons name={icon} size={28} color={color.text} />
      </View>
      <Text style={styles.tileName}>{label}</Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------- section header

export function SectionHeader({ icon, title, onSeeAll, seeAllLabel = 'See all' }: { icon: keyof typeof Ionicons.glyphMap; title: string; onSeeAll?: () => void; seeAllLabel?: string }) {
  return (
    <View style={styles.sectionHead}>
      <View style={styles.sectionIcon}>
        <Ionicons name={icon} size={18} color={ORANGE} />
      </View>
      <Text style={styles.sectionTitle} numberOfLines={1}>{title}</Text>
      {onSeeAll ? (
        <Pressable accessibilityRole="button" onPress={onSeeAll} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text style={styles.seeAll}>{seeAllLabel}</Text>
          <Ionicons name="arrow-forward" size={16} color={ORANGE} />
        </Pressable>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------- restaurant card

export function RestaurantCard({
  name,
  image,
  rating,
  meta,
  metaIcon = 'time-outline',
  delivery,
  freeDelivery,
  closedNote,
  width = 236,
  onPress,
}: {
  name: string;
  image?: Src | null;
  rating?: number | null;
  meta: string;
  metaIcon?: keyof typeof Ionicons.glyphMap;
  delivery?: string;
  freeDelivery?: boolean;
  closedNote?: string | null;
  /** null stretches the card to the full row, for the "See all" list. */
  width?: number | null;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${name}. ${meta}`} onPress={onPress} style={({ pressed }) => [styles.shop, width === null ? { alignSelf: 'stretch' } : { width }, pressed && { transform: [{ scale: 0.98 }] }]}>
      <View style={styles.shopArt}>
        {image ? (
          <Image source={image} style={[StyleSheet.absoluteFill, closedNote ? { opacity: 0.55 } : null]} contentFit="cover" transition={150} />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.noPhoto]}>
            <Text style={styles.noPhotoText}>{name.slice(0, 1).toUpperCase()}</Text>
          </View>
        )}
        {rating ? (
          <View style={styles.rating}>
            <Ionicons name="star" size={12} color={color.white} />
            <Text style={styles.ratingText}>{rating.toFixed(1)}</Text>
          </View>
        ) : null}
        {closedNote ? (
          <View style={styles.closed}>
            <Text style={styles.closedText}>{closedNote}</Text>
          </View>
        ) : null}
      </View>
      <View style={{ padding: 12, gap: 6 }}>
        <Text style={styles.shopName} numberOfLines={1}>{name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name={metaIcon} size={15} color={color.muted} />
          <Text style={styles.shopMeta} numberOfLines={1}>{meta}</Text>
          {delivery ? (
            <View style={[styles.deliveryPill, freeDelivery ? styles.freePill : null]}>
              <Text style={[styles.deliveryText, freeDelivery ? { color: color.success } : null]} numberOfLines={1}>{delivery}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------- dish tiles

const GRID_GAP = 10;
const TileWidth = createContext<number | null>(null);

/** How wide a card is when two sit in a row: measured from the grid itself, so it fits any screen exactly. */
export function useTileWidth() {
  const measured = useContext(TileWidth);
  const { width } = useWindowDimensions();
  return measured ?? Math.floor((width - 32 - GRID_GAP) / 2) - 2;
}

/** Two cards to a row on a phone; more on an unfolded foldable or a tablet, so a card never gets huge. */
const columns = (width: number) => Math.max(2, Math.floor((width + GRID_GAP) / (200 + GRID_GAP)));

export function MenuGrid({ children }: { children: ReactNode }) {
  const [inner, setInner] = useState<number | null>(null);
  return (
    <View style={styles.grid} onLayout={(e) => setInner(e.nativeEvent.layout.width - 32)}>
      {/* 1px of slack: measured widths can round up by a fraction, which would push a card to a new row. */}
      <TileWidth.Provider value={inner ? Math.floor((inner - GRID_GAP * (columns(inner) - 1)) / columns(inner)) - 1 : null}>{children}</TileWidth.Provider>
    </View>
  );
}

/** A dish or item card, two to a row on a phone: square photo with a heart, name, rating, then the price with a round + beside it. */
const MENU_PAD = 12;
export function MenuTile({
  name,
  price,
  pricePrefix,
  image,
  onOpen,
  action,
  dimmed,
  note,
  liked,
  onLike,
  rating,
  ratingCount,
  meta,
}: {
  name: string;
  price: string;
  /** Small words before the price, e.g. "from" for a dish with sizes. */
  pricePrefix?: string;
  image?: Src | null;
  onOpen: () => void;
  action: ReactNode;
  dimmed?: boolean;
  note?: string;
  /** The heart: filled when the customer has liked this dish. Leave onLike out to hide it. */
  liked?: boolean;
  onLike?: () => void;
  /** Average stars and how many customers rated. A real dish with no ratings shows "New". */
  rating?: number | null;
  ratingCount?: number;
  /** Shown in the rating line when there is no rating at all (sample dishes): the shop's name. */
  meta?: string;
}) {
  const width = useTileWidth();
  // Every card is the same size: a square photo as wide as the card allows, one line each for name and rating, then price and +.
  const photo = width - 2 * MENU_PAD;
  const rated = Boolean(rating && rating > 0 && (ratingCount ?? 0) > 0);
  return (
    <View style={[styles.menu, { width }, dimmed && { opacity: 0.55 }]}>
      <Pressable accessibilityRole="imagebutton" accessibilityLabel={`${name}. Open`} onPress={onOpen} style={[styles.menuArt, { width: photo, height: photo }]}>
        {image ? (
          <Image source={image} style={StyleSheet.absoluteFill} contentFit="contain" transition={150} />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.noPhoto]}>
            <Text style={styles.noPhotoText}>{name.slice(0, 1).toUpperCase()}</Text>
          </View>
        )}
      </Pressable>
      {note ? (
        <View style={styles.menuNote}>
          <Text style={styles.menuNoteText}>{note}</Text>
        </View>
      ) : null}
      {onLike ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={liked ? `Remove ${name} from favourites` : `Add ${name} to favourites`}
          accessibilityState={{ selected: Boolean(liked) }}
          onPress={onLike}
          hitSlop={8}
          style={[styles.heart, liked && styles.heartOn]}
        >
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={19} color={liked ? ORANGE : color.text} />
        </Pressable>
      ) : null}
      <Pressable onPress={onOpen} style={{ gap: 3 }}>
        <Text style={styles.menuName} numberOfLines={1}>{name}</Text>
        {/* Always one line tall, so every card keeps the same height. */}
        <View style={styles.rateRow}>
          {rated ? (
            <>
              <Ionicons name="star" size={13} color={color.saffron} />
              <Text style={styles.rateText} numberOfLines={1}>
                {Number(rating).toFixed(1)} <Text style={styles.rateCount}>({ratingCount} {ratingCount === 1 ? 'rating' : 'ratings'})</Text>
              </Text>
            </>
          ) : rating !== undefined ? (
            <>
              <Ionicons name="star-outline" size={13} color={color.saffron} />
              <Text style={styles.rateCount}>New · no ratings yet</Text>
            </>
          ) : (
            <Text style={styles.rateCount} numberOfLines={1}>{meta ?? ' '}</Text>
          )}
        </View>
      </Pressable>
      <View style={styles.menuFoot}>
        <Text style={styles.menuPrice} numberOfLines={1}>
          {pricePrefix ? <Text style={styles.menuFrom}>{pricePrefix} </Text> : null}
          {price}
        </Text>
        {action}
      </View>
    </View>
  );
}

/** The round orange + on a dish card. Once added, a small badge shows how many are in the cart. */
export function PlusButton({ onPress, count = 0, label, disabled }: { onPress: () => void; count?: number; label: string; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${label}, ${count} in cart. Add one more` : label}
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      style={({ pressed }) => [styles.plus, disabled && { backgroundColor: color.faint }, pressed && { transform: [{ scale: 0.92 }] }]}
    >
      <Ionicons name="add" size={22} color={color.white} />
      {count > 0 ? (
        <View style={styles.plusCount}>
          <Text style={styles.plusCountText}>{count > 9 ? '9+' : count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  floatingTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingBottom: 12,
    // Solid, the page's own colour, with a thin line under the search row: dishes scroll up and are cut off at the line.
    backgroundColor: color.paper,
    borderBottomWidth: 1,
    borderBottomColor: color.line,
  },
  top: { gap: 10, paddingHorizontal: 16, paddingTop: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  topMiddle: { flex: 1, alignItems: 'center' },
  round: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
    boxShadow: '0px 2px 10px rgba(28, 22, 20, 0.08)',
  },
  bellBox: { width: 46, alignItems: 'center' },
  placePill: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
    boxShadow: '0px 2px 10px rgba(28, 22, 20, 0.08)',
  },
  placeSmall: { fontFamily: font.medium, fontSize: 11, color: color.muted },
  placeText: { fontFamily: font.bold, fontSize: 14, color: color.text },
  locOn: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 46, paddingHorizontal: 18, borderRadius: radius.pill, backgroundColor: ORANGE, boxShadow: '0px 6px 16px rgba(255, 77, 28, 0.3)' },
  locOnText: { fontFamily: font.bold, fontSize: 14.5, color: color.white },
  search: {
    flex: 1,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
    boxShadow: '0px 2px 10px rgba(28, 22, 20, 0.08)',
  },
  searchText: { flex: 1, fontFamily: font.medium, fontSize: 14, color: color.faint },
  modeBox: { flexDirection: 'row', padding: 4, height: 50, borderRadius: radius.pill, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, boxShadow: '0px 2px 10px rgba(28, 22, 20, 0.08)' },
  modeTab: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, borderRadius: radius.pill },
  modeOn: { backgroundColor: ORANGE },
  modeText: { fontFamily: font.bold, fontSize: 14, color: color.text },
  hero: { borderRadius: 26, overflow: 'hidden' },
  slide: { height: 222, backgroundColor: '#1d1310', overflow: 'hidden' },
  heroPhoto: { position: 'absolute', right: -20, top: 0, bottom: 0, width: '62%' },
  heroCopy: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 28, paddingRight: '38%', gap: 7, flex: 1, justifyContent: 'center' },
  heroTag: { alignSelf: 'flex-start', overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: ORANGE, color: color.white, fontFamily: font.bold, fontSize: 12 },
  heroTitle: { fontFamily: font.display, fontSize: 25, lineHeight: 29, letterSpacing: -0.6, color: color.white },
  heroBody: { fontFamily: font.medium, fontSize: 12.5, lineHeight: 17, color: 'rgba(255,255,255,0.82)' },
  heroButton: { marginTop: 2, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, height: 38, borderRadius: radius.pill, backgroundColor: ORANGE },
  heroButtonText: { fontFamily: font.bold, fontSize: 13.5, color: color.white },
  dots: { position: 'absolute', bottom: 10, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 8, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.45)' },
  dotOn: { width: 20, backgroundColor: ORANGE },
  tile: { width: 72, alignItems: 'center', gap: 7 },
  tileWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16 },
  tileBox: { width: 68, height: 68, borderRadius: 18, backgroundColor: '#fff1e8', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 2, borderColor: 'transparent' },
  tileOn: { borderColor: ORANGE },
  tilePhoto: { width: '100%', height: '100%' },
  tileName: { fontFamily: font.semibold, fontSize: 12, color: color.text, textAlign: 'center' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  sectionIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: color.brandSoft, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { flex: 1, fontFamily: font.display, fontSize: 21, letterSpacing: -0.5, color: color.text },
  seeAll: { fontFamily: font.bold, fontSize: 14.5, color: ORANGE },
  shop: { borderRadius: 18, overflow: 'hidden', backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, boxShadow: '0px 3px 12px rgba(28, 22, 20, 0.06)' },
  shopArt: { height: 118, backgroundColor: color.tile },
  rating: { position: 'absolute', top: 10, right: 10, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: 'rgba(28,22,20,0.75)' },
  ratingText: { fontFamily: font.bold, fontSize: 13, color: color.white },
  closed: { position: 'absolute', left: 10, bottom: 10, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: 'rgba(28,22,20,0.85)' },
  closedText: { fontFamily: font.bold, fontSize: 11.5, color: color.white },
  noPhoto: { alignItems: 'center', justifyContent: 'center', backgroundColor: color.tile },
  noPhotoText: { fontFamily: font.display, fontSize: 30, color: color.faint },
  shopName: { fontFamily: font.bold, fontSize: 16, color: color.text },
  shopMeta: { flexShrink: 1, fontFamily: font.medium, fontSize: 13, color: color.muted },
  deliveryPill: { marginLeft: 'auto', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: color.tile },
  freePill: { backgroundColor: '#e6f7ee' },
  deliveryText: { fontFamily: font.bold, fontSize: 11.5, color: color.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP, paddingHorizontal: 16 },
  // No border or shadow: a plain card on the page.
  menu: { padding: MENU_PAD, gap: 8, borderRadius: 22, backgroundColor: color.surface },
  // Square with rounded corners, like the dish thumbnails on Orders.
  menuArt: { alignSelf: 'center', borderRadius: 16, overflow: 'hidden', backgroundColor: color.tile },
  // Liked: filled heart in the brand orange on a light orange circle, until the customer taps it again.
  heartOn: { backgroundColor: color.brandSoft },
  rateRow: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 17, paddingHorizontal: 2 },
  rateText: { flexShrink: 1, fontFamily: font.bold, fontSize: 12.5, color: color.text },
  rateCount: { fontFamily: font.medium, fontSize: 12, color: color.muted },
  heart: { position: 'absolute', top: 8, right: 8, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface, boxShadow: '0px 2px 8px rgba(28, 22, 20, 0.12)' },
  menuNote: { position: 'absolute', left: 8, top: 8, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, backgroundColor: 'rgba(28,22,20,0.8)' },
  menuNoteText: { fontFamily: font.bold, fontSize: 10, color: color.white },
  menuName: { fontFamily: font.semibold, fontSize: 15, color: color.text, paddingHorizontal: 2 },
  menuFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingLeft: 2 },
  menuPrice: { flexShrink: 1, fontFamily: font.display, fontSize: 18, letterSpacing: -0.3, color: color.text },
  menuFrom: { fontFamily: font.medium, fontSize: 12, color: color.muted },
  plus: { width: 36, height: 36, borderRadius: 12, backgroundColor: ORANGE, alignItems: 'center', justifyContent: 'center' },
  plusCount: { position: 'absolute', top: -6, right: -6, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: color.text, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: color.surface },
  plusCountText: { fontFamily: font.bold, fontSize: 10, color: color.white },
});
