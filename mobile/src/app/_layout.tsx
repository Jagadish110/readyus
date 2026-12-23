import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { DancingScript_700Bold } from '@expo-google-fonts/dancing-script';
import { AlertsBridge } from '@/components/alerts-bridge';
import { CartProvider } from '@/lib/cart';
import { InboxProvider } from '@/lib/inbox';
import { LikedProvider } from '@/lib/liked';
import { LocationProvider } from '@/lib/location';
import { SessionProvider, useSession } from '@/lib/session';
import { color } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Root() {
  const { ready } = useSession();
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    DancingScript_700Bold,
  });
  const loaded = ready && (fontsLoaded || Boolean(fontError));

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return null;
  return (
    <>
      <StatusBar style="dark" />
      <AlertsBridge />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper }, animation: 'slide_from_right' }}>
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
        <Stack.Screen name="choose-mode" />
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="customer" options={{ animation: 'fade' }} />
        <Stack.Screen name="seller" options={{ animation: 'fade' }} />
        <Stack.Screen name="rider" options={{ animation: 'fade' }} />
        <Stack.Screen name="location" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="shop/[id]" />
        <Stack.Screen name="product/[id]" />
        <Stack.Screen name="auth/callback" options={{ animation: 'none' }} />
        <Stack.Screen name="apply-shop" />
        <Stack.Screen name="apply-rider" />
        <Stack.Screen name="manage-product/[id]" />
        <Stack.Screen name="shop-settings" />
        <Stack.Screen name="fssai" />
        <Stack.Screen name="delivery-team" />
        <Stack.Screen name="addresses" />
        <Stack.Screen name="favourites" />
        <Stack.Screen name="search" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="checkout" />
        <Stack.Screen name="order/[id]" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <InboxProvider>
          <LocationProvider>
            <CartProvider>
              <LikedProvider>
                <Root />
              </LikedProvider>
            </CartProvider>
          </LocationProvider>
        </InboxProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}
