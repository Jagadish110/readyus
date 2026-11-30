import { useCallback, useState } from 'react';
import * as Location from 'expo-location';

export type Pin = { lat: number; lng: number; accuracyM?: number; city?: string; pincode?: string; street?: string };

/** Reads the phone's position (for a shop's door or a delivery address) and, where the phone can, the city and pincode. */
export function useDevicePin() {
  const [pin, setPin] = useState<Pin | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');

  const read = useCallback(async (): Promise<Pin | null> => {
    setError('');
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setError('Allow location for Localty, then try again.');
        return null;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
      const next: Pin = { lat: position.coords.latitude, lng: position.coords.longitude, accuracyM: Math.round(position.coords.accuracy ?? 0) || undefined };
      try {
        const [place] = await Location.reverseGeocodeAsync({ latitude: next.lat, longitude: next.lng });
        next.city = place?.city ?? place?.subregion ?? undefined;
        next.pincode = place?.postalCode ?? undefined;
        next.street = [place?.name, place?.street, place?.district].filter(Boolean).join(', ') || undefined;
      } catch {
        // Typing the address works too.
      }
      setPin(next);
      return next;
    } catch {
      setError('We could not read your location. Check that Location is on and try again.');
      return null;
    } finally {
      setLocating(false);
    }
  }, []);

  return { pin, locating, error, read, setPin };
}
