import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { api } from './api';
import { useSession } from './session';

/**
 * The cart, kept on the phone. Same line shape and rules as the website's src/lib/state/cart.tsx:
 * one line per product, size and set of extras, grouped by shop because each shop becomes its own order.
 * While someone is logged in it is also saved to their account, so the website and the app show the same cart:
 * a guest's cart joins the account's at login, each change is saved, and it is re-read when the app comes back.
 */
export type CartLine = {
  productId: string;
  sellerId: string;
  sellerName: string;
  name: string;
  unit: string;
  price: number;
  mrp: number | null;
  vegType: string;
  image?: string | null;
  variantId?: string;
  variantLabel?: string;
  extras?: Array<{ id: string; label: string; price: number }>;
  quantity: number;
};

export const lineKey = (line: { productId: string; variantId?: string; extras?: Array<{ id: string }> }) => {
  const base = line.variantId ? `${line.productId}:${line.variantId}` : line.productId;
  const ids = (line.extras ?? []).map((extra) => extra.id).sort();
  return ids.length ? `${base}+${ids.join('+')}` : base;
};

const STORAGE_KEY = 'localty.cart';
const OWNER_KEY = 'localty.cartOwner';
const PUSH_AFTER_MS = 400;
const MAX_QTY = 50;

type CartState = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  groups: Array<{ sellerId: string; sellerName: string; lines: CartLine[]; subtotal: number }>;
  quantityOf: (productId: string, variantId?: string, extraIds?: string[]) => number;
  add: (line: Omit<CartLine, 'quantity'>, quantity?: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeSeller: (sellerId: string) => void;
  clear: () => void;
  replace: (lines: CartLine[]) => void;
  /** Re-reads the account's cart (logged in only). */
  refresh: () => Promise<void>;
};

const Ctx = createContext<CartState | null>(null);

function load(): CartLine[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((line) => line && typeof line.productId === 'string' && line.quantity > 0) : [];
  } catch {
    return [];
  }
}

function save(lines: CartLine[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // The cart just will not survive a restart.
  }
}

function readOwner() {
  try {
    return localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
}

function writeOwner(userId: string | null) {
  try {
    if (userId) localStorage.setItem(OWNER_KEY, userId);
    else localStorage.removeItem(OWNER_KEY);
  } catch {
    // The next login merges again, which only re-adds what is already there.
  }
}

/** What the server stores for a line; it fills in names and prices itself. */
const toSaved = (line: CartLine) => ({
  productId: line.productId,
  variantId: line.variantId ?? '',
  extraIds: (line.extras ?? []).map((extra) => extra.id),
  quantity: line.quantity,
});

/** A guest's cart joining the account's at login. A line in both keeps the larger quantity, so logging in twice never doubles it. */
function merge(saved: CartLine[], guest: CartLine[]) {
  const byKey = new Map(saved.map((line) => [lineKey(line), line]));
  for (const line of guest) {
    const key = lineKey(line);
    const existing = byKey.get(key);
    byKey.set(key, existing ? { ...existing, quantity: Math.max(existing.quantity, line.quantity) } : line);
  }
  return [...byKey.values()];
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(load);
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  const linesRef = useRef(lines);
  linesRef.current = lines;
  const userRef = useRef<string | null>(null);
  const edits = useRef(0);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const syncedEdit = useRef(0);

  const replaceLocal = useCallback((next: CartLine[]) => {
    setLines(next);
    save(next);
  }, []);

  const push = useCallback(async () => {
    pushTimer.current = undefined;
    if (!userRef.current) return;
    const startedAt = edits.current;
    try {
      const result = await api<{ lines: CartLine[] }>('/v1/cart', { body: { lines: linesRef.current.map(toSaved) } });
      // The server drops lines it would refuse at checkout; take its answer unless more edits came in meanwhile.
      if (startedAt === edits.current) replaceLocal(result.lines);
    } catch {
      // Kept on the phone; the next change or app resume saves it again.
    }
  }, [replaceLocal]);

  const pull = useCallback(async () => {
    if (!userRef.current || pushTimer.current !== undefined) return;
    const startedAt = edits.current;
    try {
      const result = await api<{ lines: CartLine[] }>('/v1/cart');
      if (startedAt === edits.current && pushTimer.current === undefined) replaceLocal(result.lines);
    } catch {
      // Offline: keep what the phone has.
    }
  }, [replaceLocal]);

  // Login: merge a guest's cart into the account's. Logout: the account's cart stays with the account.
  useEffect(() => {
    if (!userId) {
      if (userRef.current) {
        userRef.current = null;
        writeOwner(null);
        replaceLocal([]);
      }
      return;
    }
    if (userRef.current === userId) return;
    userRef.current = userId;
    let alive = true;
    (async () => {
      try {
        const saved = await api<{ lines: CartLine[] }>('/v1/cart');
        if (!alive) return;
        // A cart already tied to this account is that account's; only a guest's cart is merged in.
        const local = readOwner() === userId ? [] : linesRef.current;
        const merged = merge(saved.lines, local);
        writeOwner(userId);
        replaceLocal(merged);
        if (local.length) await api('/v1/cart', { body: { lines: merged.map(toSaved) } });
      } catch {
        // Try again on the next change.
      }
    })();
    return () => {
      alive = false;
    };
  }, [userId, replaceLocal]);

  // Each change while logged in is saved shortly after, several quick taps together.
  useEffect(() => {
    if (!userRef.current || edits.current === syncedEdit.current) return;
    syncedEdit.current = edits.current;
    if (pushTimer.current) clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(() => void push(), PUSH_AFTER_MS);
  }, [lines, push]);

  // Coming back to the app picks up changes made on the website.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void pull();
    });
    return () => sub.remove();
  }, [pull]);

  const persist = useCallback((next: CartLine[]) => {
    edits.current += 1;
    setLines(next);
    save(next);
  }, []);

  const add = useCallback((line: Omit<CartLine, 'quantity'>, quantity = 1) => {
    edits.current += 1;
    setLines((current) => {
      const key = lineKey(line);
      const existing = current.find((item) => lineKey(item) === key);
      const next = existing
        ? current.map((item) => (lineKey(item) === key ? { ...item, ...line, quantity: Math.min(MAX_QTY, item.quantity + quantity) } : item))
        : [...current, { ...line, quantity: Math.min(MAX_QTY, quantity) }];
      save(next);
      return next;
    });
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    edits.current += 1;
    setLines((current) => {
      const next =
        quantity <= 0
          ? current.filter((item) => lineKey(item) !== key)
          : current.map((item) => (lineKey(item) === key ? { ...item, quantity: Math.min(MAX_QTY, quantity) } : item));
      save(next);
      return next;
    });
  }, []);

  const quantityOf = useCallback(
    (productId: string, variantId?: string, extraIds?: string[]) => {
      if (extraIds) {
        const key = lineKey({ productId, variantId, extras: extraIds.map((id) => ({ id })) });
        return lines.find((line) => lineKey(line) === key)?.quantity ?? 0;
      }
      if (variantId) return lines.find((line) => lineKey(line) === `${productId}:${variantId}`)?.quantity ?? 0;
      return lines.filter((line) => line.productId === productId).reduce((sum, line) => sum + line.quantity, 0);
    },
    [lines]
  );

  const groups = useMemo(() => {
    const bySeller = new Map<string, { sellerId: string; sellerName: string; lines: CartLine[]; subtotal: number }>();
    for (const line of lines) {
      const group = bySeller.get(line.sellerId) ?? { sellerId: line.sellerId, sellerName: line.sellerName, lines: [], subtotal: 0 };
      group.lines.push(line);
      group.subtotal += line.price * line.quantity;
      bySeller.set(line.sellerId, group);
    }
    return [...bySeller.values()];
  }, [lines]);

  const value = useMemo<CartState>(
    () => ({
      lines,
      count: lines.reduce((sum, line) => sum + line.quantity, 0),
      subtotal: lines.reduce((sum, line) => sum + line.price * line.quantity, 0),
      groups,
      quantityOf,
      add,
      setQuantity,
      removeSeller: (sellerId) => persist(lines.filter((line) => line.sellerId !== sellerId)),
      clear: () => persist([]),
      replace: persist,
      refresh: pull,
    }),
    [lines, groups, quantityOf, add, setQuantity, persist, pull]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart(): CartState {
  const value = useContext(Ctx);
  if (!value) throw new Error('useCart must be used inside CartProvider');
  return value;
}
