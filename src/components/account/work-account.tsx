import Link from 'next/link';
import { serverApi } from '@/lib/api/server';
import { Card, Eyebrow } from '@/components/ui/card';
import { DataControls } from '@/components/account/data-controls';
import { SignOutForm } from '@/components/account/sign-out-form';

type Me = { profile: { full_name: string | null; email: string | null; phone: string | null } | null };

/**
 * The account page inside the seller dashboard and the rider area: who is signed in, a copy of their data, closing
 * the account (a shop or delivery account is closed on request, which DataControls offers), and signing out.
 */
export async function WorkAccount({
  role,
  title,
  extra,
  signOutAction
}: {
  role: string;
  title: string;
  extra?: Array<{ label: string; value: string }>;
  signOutAction: () => Promise<void>;
}) {
  const me = await serverApi<Me>('/v1/me');
  const profile = me.ok ? me.data.profile : null;
  const rows = [
    { label: 'Name', value: profile?.full_name ?? '' },
    { label: 'Email', value: profile?.email ?? '' },
    { label: 'Mobile', value: profile?.phone ?? '' },
    ...(extra ?? [])
  ].filter((row) => row.value);

  return (
    <div className="mx-auto grid max-w-2xl gap-5">
      <div className="animate-rise">
        <Eyebrow>{role}</Eyebrow>
        <h1 className="mt-2 font-display text-[1.9rem] leading-[1.05] font-bold tracking-[-0.015em]">{title}</h1>
      </div>

      <Card className="animate-rise grid gap-2 p-5 sm:p-6">
        {rows.length > 0 ? (
          rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-4 text-sm">
              <span className="text-[var(--text-muted)]">{row.label}</span>
              <span className="text-right font-bold break-all">{row.value}</span>
            </div>
          ))
        ) : (
          <p className="text-sm text-[var(--text-muted)]">We could not load your details right now.</p>
        )}
      </Card>

      <DataControls />

      <SignOutForm action={signOutAction} />

      <p className="text-center text-sm text-[var(--text-muted)]">
        <Link className="font-semibold text-[var(--leaf-ink)] underline" href="/choose-role">Change role</Link>
        {' · '}
        <Link className="font-semibold text-[var(--leaf-ink)] underline" href="/delete-account">How account closure works</Link>
        {' · '}
        <Link className="font-semibold text-[var(--leaf-ink)] underline" href="/legal/privacy">Privacy</Link>
      </p>
    </div>
  );
}
