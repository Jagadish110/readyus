'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatPaise } from '@/lib/utils';

type Closure = {
  user_id: string;
  kinds: string[];
  reason: string;
  requested_at: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  shop_name: string | null;
  open_orders: number;
  shop_cash_paise: number;
  rider_active: number;
  rider_cash_paise: number;
};

/** What the database answers when something is still open. */
const ERRORS: Record<string, string> = {
  NO_OPEN_REQUEST: 'This request was already completed.',
  SHOP_HAS_OPEN_ORDERS: 'The shop still has an open order. Wait until it is delivered or cancelled.',
  SHOP_CASH_WITH_RIDERS: 'A rider still holds cash for this shop. The shop confirms it on its dashboard first.',
  RIDER_HAS_ACTIVE_DELIVERY: 'This rider has a delivery in progress. Wait until it is finished.',
  RIDER_HOLDS_CASH: 'This rider still holds cash for a shop. The shop confirms the handover first.',
  ACTIVE_ORDERS: 'This person has an order of their own in progress.'
};

const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** Shop owners and delivery partners who asked to close their account, and the button to finish each one. */
export function ClosuresList() {
  const [rows, setRows] = useState<Closure[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    const result = await api<{ closures: Closure[] }>('GET', '/v1/admin/closures');
    if (result.ok) setRows(result.data.closures);
    else setError(result.status === 403 ? 'This page is for admins only.' : result.error);
  }, []);
  useEffect(() => void load(), [load]);

  async function complete(row: Closure) {
    const who = row.shop_name || row.full_name || row.email || 'this account';
    if (!window.confirm(`Close ${who} for good? Their details, payout account and shop documents are deleted. This cannot be undone.`)) return;
    setBusy(row.user_id);
    setError('');
    const result = await api<{ loginClosed: boolean }>('POST', `/v1/admin/closures/${row.user_id}/complete`, {});
    setBusy('');
    if (!result.ok) return setError(ERRORS[result.error] ?? result.error);
    if (!result.data.loginClosed) setError(`${who} is closed, but closing the login failed. Try again later from Supabase Auth.`);
    await load();
  }

  if (!rows && !error) return <p className="text-sm text-[var(--text-muted)]">Loading…</p>;

  return (
    <div className="grid gap-3">
      {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
      {rows?.length === 0 && <Card className="p-5 text-sm text-[var(--text-muted)]">No one has asked to close their account.</Card>}
      {rows?.map((row) => {
        const blockers = [
          row.open_orders > 0 && `${row.open_orders} open order${row.open_orders === 1 ? '' : 's'}`,
          row.shop_cash_paise > 0 && `${formatPaise(row.shop_cash_paise)} cash still with riders`,
          row.rider_active > 0 && 'a delivery in progress',
          row.rider_cash_paise > 0 && `${formatPaise(row.rider_cash_paise)} cash in hand as a rider`
        ].filter(Boolean) as string[];
        return (
          <Card key={row.user_id} className="grid gap-2 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-bold">{row.shop_name || row.full_name || 'Unnamed account'}</p>
                <p className="text-sm text-[var(--text-muted)]">
                  {row.kinds.map((k) => (k === 'shop' ? 'Shop owner' : 'Delivery partner')).join(' · ')} · asked {day(row.requested_at)}
                </p>
                <p className="text-sm text-[var(--text-muted)]">{[row.full_name, row.email, row.phone].filter(Boolean).join(' · ')}</p>
                {row.reason && <p className="mt-1 text-sm">“{row.reason}”</p>}
              </div>
              <Button size="sm" variant="danger" disabled={blockers.length > 0 || busy !== ''} loading={busy === row.user_id} onClick={() => complete(row)}>
                Close account
              </Button>
            </div>
            <p className={blockers.length > 0 ? 'text-sm font-semibold text-warning' : 'text-sm font-semibold text-[var(--leaf-ink)]'}>
              {blockers.length > 0 ? `Still open: ${blockers.join(', ')}.` : 'Nothing open. The shop is hidden and can be closed now.'}
            </p>
          </Card>
        );
      })}
    </div>
  );
}
