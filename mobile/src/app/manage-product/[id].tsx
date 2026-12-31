import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button, Eyebrow, Field, Notice } from '@/components/ui';
import { api } from '@/lib/api';
import { isOwnCategory, sectionName } from '@/lib/format';
import { friendlyError } from '@/lib/orders';
import type { CategoryRow, ProductRow, ProductVariantRow, ShopRow } from '@/lib/seller';
import { pickAndUploadPhoto } from '@/lib/upload';
import { useLoad } from '@/lib/use-load';
import { color, font, radius } from '@/lib/theme';

const SERVING_CHIPS = ['1 plate', 'Half plate', '1 piece', '1 bowl', '1 glass', '1 box'];
const UNIT_CHIPS = ['1 kg', '500 g', '250 g', '1 litre', '1 piece', '1 pack'];
const VEG = [['veg', 'Veg'], ['non_veg', 'Non-veg'], ['egg', 'Egg']] as const;
const SPICE = [['', 'Not specified'], ['mild', 'Mild'], ['medium', 'Medium'], ['hot', 'Hot']] as const;
const VARIANT_NAMES = ['Size', 'Flavour', 'Pizza', 'Portion'];

type ShopWithExtras = ShopRow & { extras?: Array<{ id: string; label: string; price: number }> };
type VariantDraft = { id?: string; label: string; price: string; mrp: string };

/** Add or edit one product (id "new" adds). Photos, price, sizes and the shop's extras, like the website's product form. */
export default function ManageProduct() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const editing = id !== 'new';
  const insets = useSafeAreaInsets();
  const shop = useLoad(() => api<{ shop: ShopWithExtras | null }>('/v1/seller/me'), []);
  const cats = useLoad(() => api<{ categories: CategoryRow[] }>('/v1/seller/categories'), []);
  const existing = useLoad(editing ? () => api<{ product: ProductRow }>(`/v1/seller/products/${id}`) : null, [id]);
  // The shop's other products, for the category names it has typed before.
  const menu = useLoad(() => api<{ products: ProductRow[] }>('/v1/seller/products'), []);

  const mode = shop.data?.shop?.listing_mode ?? 'food';
  const food = mode === 'food';
  const [loaded, setLoaded] = useState(!editing);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryKey, setCategoryKey] = useState('');
  // True while the seller is typing a category of their own instead of picking one.
  const [typingCategory, setTypingCategory] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [price, setPrice] = useState('');
  const [mrp, setMrp] = useState('');
  const [unit, setUnit] = useState('');
  const [stock, setStock] = useState('999');
  const [vegType, setVegType] = useState('');
  const [spice, setSpice] = useState('');
  const [prep, setPrep] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [sized, setSized] = useState(false);
  const [variantName, setVariantName] = useState('Size');
  const [variants, setVariants] = useState<VariantDraft[]>([]);
  const [extraIds, setExtraIds] = useState<string[]>([]);
  const [comboItems, setComboItems] = useState<Array<{ name: string; qty: number }>>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Fill the form once from the saved product.
  useEffect(() => {
    const p = existing.data?.product;
    if (!p || loaded) return;
    setName(p.name);
    setDescription(p.description ?? '');
    setCategoryKey(p.category_key);
    setPrice(String(Number(p.price)));
    setMrp(p.mrp ? String(Number(p.mrp)) : '');
    setUnit(p.unit ?? '');
    setStock(String(p.stock));
    setVegType(p.veg_type ?? '');
    setSpice(p.spice_level ?? '');
    setPrep(p.prep_minutes != null ? String(p.prep_minutes) : '');
    setImages(p.images ?? []);
    setSized((p.variants?.length ?? 0) > 0);
    setVariantName(p.variant_name || 'Size');
    setVariants((p.variants ?? []).map((v) => ({ id: v.id, label: v.label, price: String(Number(v.price)), mrp: v.mrp ? String(Number(v.mrp)) : '' })));
    setExtraIds(p.extra_ids ?? []);
    setComboItems(p.combo_items ?? []);
    setLoaded(true);
  }, [existing.data, loaded]);

  const categories = useMemo(() => (cats.data?.categories ?? []).filter((c) => c.mode === mode), [cats.data, mode]);
  const extras = shop.data?.shop?.extras ?? [];
  // The shop's own category names for this kind of listing, A to Z, so each is typed once.
  const ownCategories = useMemo(() => {
    const names = (menu.data?.products ?? []).filter((p) => p.listing_mode === mode).map((p) => p.category_key);
    if (isOwnCategory(categoryKey)) names.push(categoryKey);
    return [...new Set(names)].filter(isOwnCategory).sort((a, b) => a.localeCompare(b));
  }, [menu.data, mode, categoryKey]);
  // A dish listed under an older category keeps it in the list until the seller picks another.
  const keptCategory = categoryKey && !isOwnCategory(categoryKey) && cats.data && !categories.some((c) => c.key === categoryKey) ? categoryKey : null;

  /** What gets saved: a typed name matching a listed or earlier category (any case) uses that one. */
  function chosenCategory() {
    if (!typingCategory) return categoryKey;
    const typed = newCategory.trim().replace(/\s+/g, ' ');
    const listed = categories.find((c) => c.name.toLowerCase() === typed.toLowerCase());
    const own = ownCategories.find((key) => key.toLowerCase() === typed.toLowerCase());
    return listed?.key ?? own ?? typed;
  }

  function pickCategory(key: string) {
    setTypingCategory(false);
    setCategoryKey(key);
  }

  async function addPhoto(source: 'gallery' | 'camera') {
    setError('');
    setUploading(true);
    const result = await pickAndUploadPhoto('product', source);
    setUploading(false);
    if (result.ok) setImages((current) => [...current, result.url].slice(0, 4));
    else if (!result.cancelled) setError(result.message);
  }

  function askPhotoSource() {
    Alert.alert('Add a photo', undefined, [
      { text: 'Take a photo', onPress: () => void addPhoto('camera') },
      { text: 'Choose from gallery', onPress: () => void addPhoto('gallery') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  function updateVariant(index: number, patch: Partial<VariantDraft>) {
    setVariants((current) => current.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  }

  async function save() {
    setError('');
    if (name.trim().length < 2) return setError('Enter the product’s name.');
    if (typingCategory) {
      const typed = newCategory.trim();
      if (typed.length < 2) return setError('Type a name for your category, like Chef’s Specials.');
      if (typed.length > 40) return setError('Keep the category name under 40 characters.');
      if (!/\p{L}/u.test(typed)) return setError('The category name needs at least one letter.');
    } else if (!categoryKey) return setError('Choose a category.');
    let variantRows: ProductVariantRow[] = [];
    if (sized) {
      if (variants.length === 0) return setError('Add at least one size, or switch sizes off.');
      for (const v of variants) {
        if (!v.label.trim()) return setError('Name each size, like Half or Full.');
        if (!(Number(v.price) >= 0) || v.price.trim() === '') return setError(`Enter a price for ${v.label || 'each size'}.`);
      }
      variantRows = variants.map((v) => ({ ...(v.id ? { id: v.id } : {}), label: v.label.trim(), price: Number(v.price), mrp: v.mrp.trim() ? Number(v.mrp) : null }));
    } else if (price.trim() === '' || !(Number(price) >= 0)) {
      return setError('Enter the price.');
    }
    if (!unit.trim() && !sized) return setError(food ? 'Choose how it is served, like 1 plate.' : 'Choose how it is sold, like 1 kg or 1 pack.');
    const stockNumber = Number(stock);
    if (!Number.isInteger(stockNumber) || stockNumber < 0) return setError('Quantity available must be a whole number.');

    const body = {
      name: name.trim(),
      description: description.trim(),
      category_key: chosenCategory(),
      listing_mode: mode,
      price: sized ? Math.min(...variantRows.map((v) => v.price)) : Number(price),
      mrp: !sized && mrp.trim() ? Number(mrp) : null,
      unit: unit.trim(),
      stock: stockNumber,
      images,
      veg_type: food ? vegType : '',
      spice_level: food ? spice : '',
      prep_minutes: food && prep.trim() ? Number(prep) : null,
      variants: variantRows,
      variant_name: variantName || 'Size',
      // Combos are set up on the website; keep whatever is already there.
      combo_items: comboItems,
      extra_ids: extraIds,
    };
    setSaving(true);
    try {
      await api(editing ? `/v1/seller/products/${id}` : '/v1/seller/products', { body });
      router.back();
    } catch (failed) {
      setError(friendlyError(failed instanceof Error ? failed.message : null));
    }
    setSaving(false);
  }

  function remove() {
    Alert.alert(`Delete ${name || 'this product'}?`, 'It leaves your menu for good. Past orders keep their own copy.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/v1/seller/products/${id}/delete`, { body: {} });
            router.back();
          } catch (failed) {
            setError(friendlyError(failed instanceof Error ? failed.message : null));
          }
        },
      },
    ]);
  }

  const back = (
    <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}>
      <Ionicons name="chevron-back" size={22} color={color.text} />
    </Pressable>
  );

  if ((editing && existing.loading) || shop.loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={color.brand} size="large" />
      </View>
    );
  }
  if (existing.error || shop.error) {
    return (
      <View style={[styles.center, { paddingHorizontal: 24 }]}>
        <Notice tone="error">{existing.error || shop.error}</Notice>
        <Button label="Back" tone="outline" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 40, gap: 16 }}>
        {back}
        <View>
          <Eyebrow tint={color.brandDark}>{editing ? 'Edit product' : 'New product'}</Eyebrow>
          <Text style={styles.title}>{editing ? name || 'Edit product' : 'Add a product'}</Text>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={styles.label}>Photos (up to 4)</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {images.map((url, index) => (
              <View key={url} style={styles.photo}>
                <Image source={url} style={StyleSheet.absoluteFill} contentFit="contain" />
                <Pressable accessibilityRole="button" accessibilityLabel="Remove photo" onPress={() => setImages((c) => c.filter((_, i) => i !== index))} style={styles.photoX} hitSlop={6}>
                  <Ionicons name="close" size={14} color={color.white} />
                </Pressable>
              </View>
            ))}
            {images.length < 4 ? (
              <Pressable accessibilityRole="button" disabled={uploading} onPress={askPhotoSource} style={[styles.photo, styles.addPhoto]}>
                {uploading ? <ActivityIndicator color={color.brand} /> : <Ionicons name="camera-outline" size={26} color={color.brandDark} />}
                <Text style={styles.addPhotoText}>{uploading ? 'Uploading…' : 'Add photo'}</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>

        <Field label="Name" value={name} onChangeText={setName} placeholder={food ? 'Chicken Dum Biryani' : 'Toor dal'} />
        <Field label="Description (optional)" value={description} onChangeText={setDescription} placeholder="What makes it good" multiline style={{ minHeight: 80, paddingTop: 12, textAlignVertical: 'top' }} />

        <View style={{ gap: 8 }}>
          <Text style={styles.label}>Category</Text>
          {ownCategories.length > 0 ? (
            <>
              <Text style={styles.small}>Your categories</Text>
              <View style={styles.chips}>
                {ownCategories.map((key) => (
                  <CategoryChip key={key} label={key} on={!typingCategory && categoryKey === key} onPress={() => pickCategory(key)} />
                ))}
              </View>
              <Text style={styles.small}>All categories</Text>
            </>
          ) : null}
          <View style={styles.chips}>
            {keptCategory ? <CategoryChip label={`${sectionName(keptCategory)} (current)`} on={!typingCategory} onPress={() => pickCategory(keptCategory)} /> : null}
            {categories.map((c) => (
              <CategoryChip key={c.key} label={c.name} on={!typingCategory && categoryKey === c.key} onPress={() => pickCategory(c.key)} />
            ))}
            <CategoryChip label="+ Add my own" on={typingCategory} onPress={() => setTypingCategory(true)} />
          </View>
          {typingCategory ? (
            <Field
              label="Your category name"
              value={newCategory}
              onChangeText={setNewCategory}
              maxLength={40}
              autoFocus
              placeholder="Chef’s Specials"
              hint="Your own menu section. Customers see it on your shop page."
            />
          ) : null}
        </View>

        {food ? (
          <View style={{ gap: 8 }}>
            <Text style={styles.label}>Veg or non-veg</Text>
            <View style={styles.chips}>
              {VEG.map(([key, label]) => (
                <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: vegType === key }} onPress={() => setVegType(key)} style={[styles.chip, vegType === key && styles.chipOn]}>
                  <Text style={[styles.chipText, vegType === key && { color: color.white }]}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.strong}>Sold in sizes</Text>
            <Text style={styles.small}>Half and Full, 500 ml and 1 L. Each size has its own price.</Text>
          </View>
          <Switch value={sized} onValueChange={(v) => { setSized(v); if (v && variants.length === 0) setVariants([{ label: '', price: price, mrp: '' }]); }} trackColor={{ true: color.leaf, false: color.line }} thumbColor={color.white} />
        </View>

        {sized ? (
          <View style={styles.box}>
            <Text style={styles.label}>What are the choices?</Text>
            <View style={styles.chips}>
              {VARIANT_NAMES.map((n) => (
                <Pressable key={n} accessibilityRole="button" onPress={() => setVariantName(n)} style={[styles.chip, variantName === n && styles.chipOn]}>
                  <Text style={[styles.chipText, variantName === n && { color: color.white }]}>{n}</Text>
                </Pressable>
              ))}
            </View>
            {variants.map((v, index) => (
              <View key={index} style={styles.variantRow}>
                <View style={{ flex: 1.3 }}>
                  <Field label={index === 0 ? variantName : ' '} value={v.label} onChangeText={(t) => updateVariant(index, { label: t })} placeholder="Half" />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label={index === 0 ? 'Price ₹' : ' '} value={v.price} onChangeText={(t) => updateVariant(index, { price: t })} placeholder="120" keyboardType="decimal-pad" />
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Remove this choice" onPress={() => setVariants((c) => c.filter((_, i) => i !== index))} hitSlop={8} style={{ paddingBottom: 14 }}>
                  <Ionicons name="trash-outline" size={20} color={color.danger} />
                </Pressable>
              </View>
            ))}
            {variants.length < 8 ? <Button label="+ Add another" tone="outline" onPress={() => setVariants((c) => [...c, { label: '', price: '', mrp: '' }])} /> : null}
          </View>
        ) : (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Field label="Price ₹" value={price} onChangeText={setPrice} placeholder="120" keyboardType="decimal-pad" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="MRP ₹ (optional)" value={mrp} onChangeText={setMrp} placeholder="150" keyboardType="decimal-pad" />
            </View>
          </View>
        )}

        <View style={{ gap: 8 }}>
          <Field label={food ? 'Served as' : 'Sold as'} value={unit} onChangeText={setUnit} placeholder={food ? '1 plate' : '1 kg'} />
          <View style={styles.chips}>
            {(food ? SERVING_CHIPS : UNIT_CHIPS).map((chip) => (
              <Pressable key={chip} accessibilityRole="button" onPress={() => setUnit(chip)} style={[styles.chip, unit === chip && styles.chipOn]}>
                <Text style={[styles.chipText, unit === chip && { color: color.white }]}>{chip}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Field label="Quantity available" value={stock} onChangeText={setStock} keyboardType="number-pad" hint="Customers cannot order more than this. Use 0 to mark it sold out." />

        {food ? (
          <>
            <Field label="Preparation time, minutes (optional)" value={prep} onChangeText={setPrep} placeholder="15" keyboardType="number-pad" />
            <View style={{ gap: 8 }}>
              <Text style={styles.label}>Spice level</Text>
              <View style={styles.chips}>
                {SPICE.map(([key, label]) => (
                  <Pressable key={key || 'none'} accessibilityRole="radio" accessibilityState={{ checked: spice === key }} onPress={() => setSpice(key)} style={[styles.chip, spice === key && styles.chipOn]}>
                    <Text style={[styles.chipText, spice === key && { color: color.white }]}>{label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </>
        ) : null}

        {extras.length > 0 ? (
          <View style={{ gap: 8 }}>
            <Text style={styles.label}>Extras this dish offers</Text>
            {extras.map((extra) => {
              const on = extraIds.includes(extra.id);
              return (
                <Pressable key={extra.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => setExtraIds((c) => (on ? c.filter((x) => x !== extra.id) : [...c, extra.id]))} style={[styles.extra, on && styles.extraOn]}>
                  <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? color.leaf : color.faint} />
                  <Text style={[styles.strong, { flex: 1 }]}>{extra.label}</Text>
                  <Text style={styles.small}>+₹{Number(extra.price)}</Text>
                </Pressable>
              );
            })}
            <Text style={styles.small}>Create or change extras on the website (Business → Shop settings).</Text>
          </View>
        ) : null}

        {comboItems.length > 0 ? <Notice tone="info">This is a combo ({comboItems.map((c) => `${c.qty} × ${c.name}`).join(', ')}). Combos are edited on the website; they are kept as they are.</Notice> : null}
        {error ? <Notice tone="error">{error}</Notice> : null}
        <Button label={editing ? 'Save changes' : 'Save product'} tone="brand" busy={saving} disabled={uploading} onPress={save} />
        {editing ? <Button label="Delete product" tone="ghost" onPress={remove} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function CategoryChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={onPress} style={[styles.chip, on && styles.chipOn]}>
      <Text style={[styles.chipText, on && { color: color.white }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: color.paper },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 28, lineHeight: 31, letterSpacing: -1, color: color.text, marginTop: 4 },
  label: { fontFamily: font.semibold, fontSize: 13.5, color: color.text },
  strong: { fontFamily: font.bold, fontSize: 14.5, color: color.text },
  small: { fontFamily: font.regular, fontSize: 12.5, lineHeight: 18, color: color.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 13, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1.5, borderColor: color.line, backgroundColor: color.surface },
  chipOn: { backgroundColor: color.leaf, borderColor: color.leaf },
  chipText: { fontFamily: font.semibold, fontSize: 13.5, color: color.text },
  photo: { width: 104, height: 104, borderRadius: 16, overflow: 'hidden', backgroundColor: color.tile },
  photoX: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(28,22,20,0.75)', alignItems: 'center', justifyContent: 'center' },
  addPhoto: { alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1.5, borderStyle: 'dashed', borderColor: color.brand, backgroundColor: color.brandSoft },
  addPhotoText: { fontFamily: font.bold, fontSize: 12.5, color: color.brandDark },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.md, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  box: { gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  variantRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-end' },
  extra: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md, borderWidth: 1.5, borderColor: color.line, backgroundColor: color.surface },
  extraOn: { borderColor: color.leaf, backgroundColor: color.leafSoft },
});
