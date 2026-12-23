import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { api } from '@/lib/api';
import { useSession } from '@/lib/session';

type Liked = { isLiked: (productId: string) => boolean; toggle: (productId: string) => void };

const LikedContext = createContext<Liked>({ isLiked: () => false, toggle: () => {} });

/**
 * Dishes and items the customer has hearted, saved on their account (favourite_products), so the hearts match on
 * every phone. A guest's heart asks them to log in.
 */
export function LikedProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const [ids, setIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!session) {
      setIds(new Set());
      return;
    }
    let alive = true;
    api<{ products?: Array<{ id: string }> }>('/v1/favourites')
      .then((data) => alive && setIds(new Set((data.products ?? []).map((p) => p.id))))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [session?.user.id]);

  const toggle = useCallback(
    (productId: string) => {
      if (!session) {
        router.push({ pathname: '/sign-in', params: { mode: 'customer' } });
        return;
      }
      const on = !ids.has(productId);
      const flip = (want: boolean) =>
        setIds((current) => {
          const next = new Set(current);
          if (want) next.add(productId);
          else next.delete(productId);
          return next;
        });
      flip(on); // show it at once; undo if the server says no
      api(`/v1/favourites/products/${productId}`, { method: 'POST', body: { on } }).catch(() => {
        flip(!on);
        Alert.alert('Could not save', 'Check your internet connection and try again.');
      });
    },
    [session, ids]
  );

  const value = useMemo(() => ({ isLiked: (id: string) => ids.has(id), toggle }), [ids, toggle]);
  return <LikedContext.Provider value={value}>{children}</LikedContext.Provider>;
}

export function useLiked() {
  return useContext(LikedContext);
}
