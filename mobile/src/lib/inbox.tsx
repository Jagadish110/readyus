import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { api } from './api';
import { allowAlerts, firebaseActive, presentLocally, setUpChannels, type InboxItem } from './notifications';
import { useSession } from './session';

/**
 * The signed-in person's notifications from the server: the list behind the bell, the unread count, and the
 * alerts the app shows on the phone by itself. It checks every 15 seconds while the app is open (and again the
 * moment it comes back to the screen), and alerts only for notifications that arrived since the last check, so
 * nothing old pops up after a login or a restart.
 */

const EVERY_MS = 15_000;
const SEEN_KEY = 'localty.inboxSeen';

type InboxState = {
  items: InboxItem[];
  unread: number;
  loading: boolean;
  refresh: () => Promise<void>;
  markRead: (ids?: string[]) => Promise<void>;
};

const Ctx = createContext<InboxState | null>(null);

const isPlanReminder = (item: InboxItem) => (item.href ?? '').startsWith('/business/billing');

function readSeen(userId: string): Set<string> | null {
  try {
    const raw = localStorage.getItem(`${SEEN_KEY}:${userId}`);
    return raw ? new Set(JSON.parse(raw) as string[]) : null;
  } catch {
    return null;
  }
}

function writeSeen(userId: string, ids: Set<string>) {
  try {
    localStorage.setItem(`${SEEN_KEY}:${userId}`, JSON.stringify([...ids].slice(-200)));
  } catch {
    // Without it, the next launch simply treats today's list as already seen.
  }
}

export function InboxProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  const [items, setItems] = useState<InboxItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const seen = useRef<Set<string> | null>(null);
  const running = useRef(false);

  const refresh = useCallback(async () => {
    if (!userId || running.current) return;
    running.current = true;
    try {
      const raw = await api<{ items: InboxItem[]; unread: number }>('/v1/notifications');
      // Plan payment reminders ("pay now", "set up automatic payment") are for the website only: Google Play does
      // not allow an app to point people to paying outside Play. The shop's plan status shows on the dashboard instead.
      const hidden = raw.items.filter(isPlanReminder);
      const result = { items: raw.items.filter((item) => !isPlanReminder(item)), unread: Math.max(0, raw.unread - hidden.filter((item) => !item.read_at).length) };
      setItems(result.items);
      setUnread(result.unread);
      if (seen.current === null) {
        // First look on this phone for this account: everything already there counts as seen.
        seen.current = readSeen(userId) ?? new Set(result.items.map((item) => item.id));
      } else if (!firebaseActive()) {
        const fresh = result.items.filter((item) => !seen.current!.has(item.id) && !item.read_at).reverse();
        for (const item of fresh) await presentLocally(item).catch(() => {});
      }
      for (const item of result.items) seen.current.add(item.id);
      writeSeen(userId, seen.current);
    } catch {
      // Offline or the server is waking up: try again on the next tick.
    } finally {
      running.current = false;
      setLoading(false);
    }
  }, [userId]);

  // Per account: start fresh on login, stop on logout.
  useEffect(() => {
    seen.current = null;
    setItems([]);
    setUnread(0);
    if (!userId) return;
    setLoading(true);
    if (Platform.OS === 'android') {
      void setUpChannels().catch(() => {});
      void allowAlerts().catch(() => false);
    }
    void refresh();
    const timer = setInterval(() => void refresh(), EVERY_MS);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [userId, refresh]);

  const markRead = useCallback(
    async (ids?: string[]) => {
      if (!userId) return;
      const now = new Date().toISOString();
      setItems((current) => current.map((item) => (!ids || ids.includes(item.id) ? { ...item, read_at: item.read_at ?? now } : item)));
      setUnread((current) => (ids ? Math.max(0, current - ids.length) : 0));
      try {
        await api('/v1/notifications/read', { body: ids ? { ids } : { all: true } });
      } catch {
        void refresh();
      }
    },
    [userId, refresh]
  );

  const value = useMemo(() => ({ items, unread, loading, refresh, markRead }), [items, unread, loading, refresh, markRead]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useInbox(): InboxState {
  const value = useContext(Ctx);
  if (!value) throw new Error('useInbox must be used inside InboxProvider');
  return value;
}
