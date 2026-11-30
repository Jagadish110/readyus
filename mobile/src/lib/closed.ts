import { Alert } from 'react-native';
import { router } from 'expo-router';

/** The one answer for anything picked from a closed restaurant: say so and offer the others. No options to choose. */
export function showClosed(shopName: string) {
  Alert.alert(`${shopName} is closed`, 'This restaurant is not taking orders right now. Please choose another.', [
    { text: 'OK', style: 'cancel' },
    { text: 'See other restaurants', onPress: () => router.navigate('/customer') },
  ]);
}
