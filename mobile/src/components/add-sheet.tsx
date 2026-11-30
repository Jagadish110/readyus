import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AddButton, Stepper, useProductInCart, VegMark } from '@/components/product-bits';
import { Button } from '@/components/ui';
import { choosePrompt, comboSummary, extraPrice, formatRupees } from '@/lib/format';
import type { NearbyProduct, ProductVariant, ShopExtra } from '@/lib/types';
import { color, font, radius } from '@/lib/theme';

/**
 * Picking a size, and extras where the dish offers them, in a sheet over the menu.
 * Without extras each size gets its own Add or − count +, like the website's variant sheet.
 * With extras the customer picks one size and any extras, then adds that exact line.
 */
export function AddSheet({ product, visible, onClose }: { product: NearbyProduct; visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const hasExtras = (product.extras?.length ?? 0) > 0;
  const combo = comboSummary(product.combo_items);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 18 }]}>
          <View style={styles.handle} />
          <View style={styles.head}>
            <VegMark type={product.veg_type} />
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{product.name}</Text>
              <Text style={styles.muted}>{hasExtras ? 'Customise it' : choosePrompt(product.variant_name)}</Text>
              {combo ? <Text style={styles.muted}>Comes with {combo}</Text> : null}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={10} style={styles.close}>
              <Ionicons name="close" size={20} color={color.text} />
            </Pressable>
          </View>
          {hasExtras ? <ExtrasPicker product={product} onDone={onClose} /> : <VariantList product={product} />}
          {!hasExtras ? <Button label="Done" tone="outline" onPress={onClose} style={{ marginTop: 4 }} /> : null}
        </View>
      </View>
    </Modal>
  );
}

function VariantList({ product }: { product: NearbyProduct }) {
  return (
    <ScrollView style={{ maxHeight: 380 }} contentContainerStyle={{ gap: 10 }}>
      {product.variants.map((variant) => (
        <VariantRow key={variant.id} product={product} variant={variant} />
      ))}
    </ScrollView>
  );
}

function VariantRow({ product, variant }: { product: NearbyProduct; variant: ProductVariant }) {
  const cart = useProductInCart(product, variant);
  const soldOut = cart.soldOut || (variant.stock != null && variant.stock <= 0);
  return (
    <View style={styles.option}>
      <View style={{ flex: 1 }}>
        <Text style={styles.optionLabel}>{variant.label}</Text>
        <Text style={styles.price}>{formatRupees(Number(variant.price))}</Text>
      </View>
      {soldOut ? (
        <Text style={styles.soldOut}>Sold out</Text>
      ) : cart.quantity > 0 ? (
        <Stepper quantity={cart.quantity} onLess={cart.less} onMore={cart.more} atMax={cart.atMax} label={`${product.name}, ${variant.label}`} />
      ) : (
        <AddButton onPress={cart.addFirst} label={`Add ${product.name}, ${variant.label}`} />
      )}
    </View>
  );
}

function ExtrasPicker({ product, onDone }: { product: NearbyProduct; onDone: () => void }) {
  const sized = product.variants.length > 0;
  const [variant, setVariant] = useState<ProductVariant | undefined>(sized ? product.variants[0] : undefined);
  const [picked, setPicked] = useState<string[]>([]);
  const extras: ShopExtra[] = (product.extras ?? []).filter((extra) => picked.includes(extra.id));
  const cart = useProductInCart(product, variant, extras);

  function toggle(id: string) {
    setPicked((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  }

  return (
    <>
      <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: 16 }}>
        {sized ? (
          <View style={{ gap: 8 }}>
            <Text style={styles.group}>{choosePrompt(product.variant_name)}</Text>
            {product.variants.map((option) => {
              const selected = option.id === variant?.id;
              return (
                <Pressable
                  key={option.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => setVariant(option)}
                  style={[styles.option, selected && styles.optionOn]}
                >
                  <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={22} color={selected ? color.leaf : color.faint} />
                  <Text style={[styles.optionLabel, { flex: 1 }]}>{option.label}</Text>
                  <Text style={styles.price}>{formatRupees(Number(option.price))}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        <View style={{ gap: 8 }}>
          <Text style={styles.group}>Add extras</Text>
          {(product.extras ?? []).map((extra) => {
            const on = picked.includes(extra.id);
            return (
              <Pressable
                key={extra.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => toggle(extra.id)}
                style={[styles.option, on && styles.optionOn]}
              >
                <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? color.leaf : color.faint} />
                <Text style={[styles.optionLabel, { flex: 1 }]}>{extra.label}</Text>
                <Text style={styles.muted}>+{formatRupees(extraPrice(extra, variant?.label))}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      {cart.soldOut ? (
        <Text style={[styles.soldOut, { textAlign: 'center' }]}>Sold out right now</Text>
      ) : cart.quantity > 0 ? (
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Stepper quantity={cart.quantity} onLess={cart.less} onMore={cart.more} atMax={cart.atMax} label={product.name} size="lg" />
          <Button label="Done" tone="outline" onPress={onDone} style={{ flex: 1 }} />
        </View>
      ) : (
        <Button label={`Add item · ${formatRupees(cart.unitPrice)}`} tone="brand" onPress={cart.addFirst} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(28,22,20,0.45)' },
  sheet: {
    backgroundColor: color.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 16,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: color.line },
  head: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  title: { fontFamily: font.display, fontSize: 20, letterSpacing: -0.5, color: color.text },
  muted: { fontFamily: font.regular, fontSize: 13.5, color: color.muted },
  close: { width: 34, height: 34, borderRadius: 17, backgroundColor: color.tile, alignItems: 'center', justifyContent: 'center' },
  group: { fontFamily: font.heavy, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: color.leafInk },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 58,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: color.line,
  },
  optionOn: { borderColor: color.leaf, backgroundColor: color.leafSoft },
  optionLabel: { fontFamily: font.bold, fontSize: 15.5, color: color.text },
  price: { fontFamily: font.display, fontSize: 16, color: color.brandDark },
  soldOut: { fontFamily: font.bold, fontSize: 13.5, color: color.danger },
});
