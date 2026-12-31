import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { Image } from 'expo-image';
import { NoPhoto } from '@/components/product-bits';
import { color, font } from '@/lib/theme';

/**
 * A dish's photos as the seller added them: one photo is shown on its own; two or more swipe sideways, with dots and
 * a "2 / 4" counter so the customer knows there are more. The whole photo always shows, whatever its shape. No photo at all shows the dish's initial.
 */
export function PhotoGallery({ images, name, height = 300 }: { images: string[]; name: string; height?: number }) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const photos = images.filter(Boolean);

  if (photos.length === 0) {
    return (
      <View style={[styles.frame, { height }]}>
        <NoPhoto name={name} big />
      </View>
    );
  }
  if (photos.length === 1) {
    return (
      <View style={[styles.frame, { height }]}>
        <Image source={photos[0]} style={StyleSheet.absoluteFill} contentFit="contain" transition={150} accessibilityLabel={name} />
      </View>
    );
  }

  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    if (next !== index) setIndex(Math.max(0, Math.min(photos.length - 1, next)));
  }

  return (
    <View style={[styles.frame, { height }]}>
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16}>
        {photos.map((url, i) => (
          <Image
            key={`${url}-${i}`}
            source={url}
            style={{ width, height }}
            contentFit="contain"
            transition={150}
            accessibilityLabel={`${name}, photo ${i + 1} of ${photos.length}`}
          />
        ))}
      </ScrollView>
      <View style={styles.counter} pointerEvents="none">
        <Text style={styles.counterText}>
          {index + 1} / {photos.length}
        </Text>
      </View>
      <View style={styles.dots} pointerEvents="none">
        {photos.map((url, i) => (
          <View key={`${url}-dot-${i}`} style={[styles.dot, i === index && styles.dotOn]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { backgroundColor: color.tile, overflow: 'hidden' },
  counter: { position: 'absolute', right: 14, bottom: 14, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(28,22,20,0.6)' },
  counterText: { fontFamily: font.bold, fontSize: 12, color: color.white },
  dots: { position: 'absolute', left: 0, right: 0, bottom: 16, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.55)' },
  dotOn: { width: 18, backgroundColor: color.white },
});
