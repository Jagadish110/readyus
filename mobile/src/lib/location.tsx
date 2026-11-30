import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Linking, Platform } from 'react-native';
import * as Location from 'expo-location';

/**
 * Where to deliver. Like the website, the phone's position is read fresh on every launch instead of
 * reusing an old pin: an old pin is how a customer ends up shown shops from another area.
 * Only the radius is remembered.
 */
export type DeliveryLocation = {
  lat: number;
  lng: number;
  label: string;
  radiusKm: number;
  /** How far off the phone said the reading could be, in metres. Only for a reading from the device. */
  accuracyM?: number;
  source: 'device' | 'address';
};

export type LocationStatus = 'idle' | 'locating' | 'ready' | 'denied' | 'error';

export const RADII = [1, 3, 5, 10] as const;
const RADIUS_KEY = 'localty.radiusKm';
const ROUGH_ACCURACY_M = 1000;

type LocationState = {
  location: DeliveryLocation | null;
  status: LocationStatus;
  error: string;
  radiusKm: number;
  useCurrent: () => Promise<void>;
  useAddress: (place: { lat: number; lng: number; label: string }) => void;
  setRadius: (km: number) => void;
  openSettings: () => void;
};

const Ctx = createContext<LocationState | null>(null);

function savedRadius(): number {
  try {
    const value = Number(localStorage.getItem(RADIUS_KEY));
    return (RADII as readonly number[]).includes(value) ? value : 5;
  } catch {
    return 5;
  }
}

/** "Banjara Hills, Hyderabad" from the phone's own reverse lookup; a plain label when that fails. */
async function placeName(lat: number, lng: number, rough: boolean): Promise<string> {
  try {
    const [place] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    const name = [place?.district || place?.subregion || place?.street, place?.city].filter(Boolean).join(', ');
    if (name) return rough ? `${name} (approximate)` : name;
  } catch {
    // The lookup is a nicety; the pin itself is what finds shops.
  }
  return rough ? 'Current location (approximate)' : 'Current location';
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<DeliveryLocation | null>(null);
  const [status, setStatus] = useState<LocationStatus>('idle');
  const [error, setError] = useState('');
  const [radiusKm, setRadiusState] = useState(savedRadius);
  const radiusRef = useRef(radiusKm);
  radiusRef.current = radiusKm;

  const useCurrent = useCallback(async () => {
    setError('');
    setStatus('locating');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setStatus('denied');
        setError(
          permission.canAskAgain
            ? 'Localty needs your location to show shops that deliver to you. Tap Use my current location and choose Allow.'
            : 'Location is turned off for Localty. Open Settings, allow location for Localty, then come back.'
        );
        return;
      }
      if (Platform.OS !== 'web' && !(await Location.hasServicesEnabledAsync())) {
        // Android can switch location on from a dialog, without leaving the app.
        try {
          if (Platform.OS !== 'android') throw new Error('OFF');
          await Location.enableNetworkProviderAsync();
        } catch {
          setStatus('error');
          setError('Your phone’s location is switched off. Turn on Location in quick settings, then try again.');
          return;
        }
      }
      let position: Location.LocationObject | null = null;
      try {
        position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      } catch {
        // Indoors GPS can take longer than the phone waits: fall back to a recent network position.
        position = await Location.getLastKnownPositionAsync({ maxAge: 120_000 });
      }
      if (!position) throw new Error('NO_POSITION');
      const accuracyM = Math.round(position.coords.accuracy ?? 0) || undefined;
      const rough = (accuracyM ?? 0) > ROUGH_ACCURACY_M;
      const { latitude: lat, longitude: lng } = position.coords;
      setLocation({ lat, lng, label: await placeName(lat, lng, rough), radiusKm: radiusRef.current, accuracyM, source: 'device' });
      setStatus('ready');
    } catch {
      setStatus('error');
      setError('Finding your location took too long. Check that Location is on, move near a window or turn on Wi-Fi, and try again.');
    }
  }, []);

  // On launch, read the position straight away if Localty is already allowed to; otherwise wait for a tap.
  useEffect(() => {
    let alive = true;
    Location.getForegroundPermissionsAsync()
      .then((permission) => {
        if (alive && permission.status === 'granted') void useCurrent();
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [useCurrent]);

  const useAddress = useCallback((place: { lat: number; lng: number; label: string }) => {
    setLocation({ ...place, radiusKm: radiusRef.current, source: 'address' });
    setStatus('ready');
    setError('');
  }, []);

  const setRadius = useCallback((km: number) => {
    setRadiusState(km);
    setLocation((current) => (current ? { ...current, radiusKm: km } : current));
    try {
      localStorage.setItem(RADIUS_KEY, String(km));
    } catch {
      // Remembering the radius is a convenience.
    }
  }, []);

  const openSettings = useCallback(() => {
    void Linking.openSettings();
  }, []);

  const value = useMemo(
    () => ({ location, status, error, radiusKm, useCurrent, useAddress, setRadius, openSettings }),
    [location, status, error, radiusKm, useCurrent, useAddress, setRadius, openSettings]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLocation(): LocationState {
  const value = useContext(Ctx);
  if (!value) throw new Error('useLocation must be used inside LocationProvider');
  return value;
}

/** The place to search around, or null before a location is chosen. */
export function usePlace() {
  const { location } = useLocation();
  return useMemo(
    () => (location ? { lat: location.lat, lng: location.lng, radiusKm: location.radiusKm } : null),
    [location]
  );
}
