import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { api } from './api';
import { unregisterFromAlerts } from './notifications';

/** The three ways to use the app. Each one has its own screens. */
export type Mode = 'customer' | 'seller' | 'rider';

/** Roles as the database names them: a rider is 'delivery' there. */
export type Role = 'customer' | 'seller' | 'delivery' | 'admin';

export type Me = {
  profile: { full_name: string | null; phone: string | null; email: string | null; avatar_url: string | null } | null;
  roles: Role[];
};

const MODE_KEY = 'localty.mode';
const INTRO_KEY = 'localty.introSeen';

/** The role a mode needs before its screens open. Customers need none: anyone can shop. */
export const ROLE_FOR_MODE: Record<Mode, Role | null> = { customer: null, seller: 'seller', rider: 'delivery' };

type SessionState = {
  ready: boolean;
  /** False while the account's roles are still being fetched after login (the server may be waking up). */
  meLoaded: boolean;
  session: Session | null;
  me: Me | null;
  mode: Mode | null;
  introSeen: boolean;
  setMode: (mode: Mode | null) => void;
  finishIntro: () => void;
  /** Forget the chosen mode and show Get Started again (used when someone logs out). */
  restart: () => void;
  refreshMe: () => Promise<Me | null>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionState | null>(null);

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage is a convenience: the app still works, it just asks again next launch.
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [meLoaded, setMeLoaded] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [mode, setModeState] = useState<Mode | null>(() => {
    const saved = read(MODE_KEY);
    return saved === 'customer' || saved === 'seller' || saved === 'rider' ? saved : null;
  });
  const [introSeen, setIntroSeen] = useState(() => read(INTRO_KEY) === '1');

  const refreshMe = useCallback(async () => {
    try {
      const next = await api<Me>('/v1/me');
      setMe(next);
      return next;
    } catch {
      setMe(null);
      return null;
    } finally {
      setMeLoaded(true);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      setSession(data.session);
      // Roles load in the background: the app opens at once even while the server is waking up.
      if (data.session) void refreshMe();
      else setMeLoaded(true);
      if (alive) setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (next) {
        setMeLoaded(false);
        void refreshMe();
      } else {
        setMe(null);
        setMeLoaded(true);
      }
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, [refreshMe]);

  const setMode = useCallback((next: Mode | null) => {
    setModeState(next);
    write(MODE_KEY, next);
  }, []);

  const finishIntro = useCallback(() => {
    setIntroSeen(true);
    write(INTRO_KEY, '1');
  }, []);

  const restart = useCallback(() => {
    setIntroSeen(false);
    write(INTRO_KEY, null);
    setModeState(null);
    write(MODE_KEY, null);
  }, []);

  const signOut = useCallback(async () => {
    // While still signed in, so the server forgets this phone and the next person on it gets no alerts.
    await unregisterFromAlerts();
    await supabase.auth.signOut();
    setMe(null);
  }, []);

  const value = useMemo(
    () => ({ ready, meLoaded, session, me, mode, introSeen, setMode, finishIntro, restart, refreshMe, signOut }),
    [ready, meLoaded, session, me, mode, introSeen, setMode, finishIntro, restart, refreshMe, signOut]
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}

export function hasRole(me: Me | null, role: Role | null): boolean {
  return role === null || Boolean(me?.roles.includes(role));
}

/** Where the app should be for this person right now. */
export function homeFor(mode: Mode): '/customer' | '/seller' | '/rider' {
  return mode === 'customer' ? '/customer' : mode === 'seller' ? '/seller' : '/rider';
}
