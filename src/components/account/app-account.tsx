import Link from 'next/link';
import type * as React from 'react';
import { BikeIcon, CartIcon, ChevronIcon, ShieldIcon, StoreIcon, WalletIcon } from '@/components/shell/icons';
import { cn } from '@/lib/utils';

/**
 * The Android app's Account screen (mobile/src/components/account-screen.tsx), for the website: a profile card,
 * "Use Localty as" with the three roles, the legal pages, and the cash-on-delivery note. The page adds whatever
 * a signed-in person also needs (orders, addresses, log out) through `children`.
 */

function DocIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" />
    </svg>
  );
}

function CheckCircle({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.7 7.7-5.5 5.5a1 1 0 0 1-1.4 0l-2.5-2.5a1 1 0 1 1 1.4-1.4l1.8 1.8 4.8-4.8a1 1 0 0 1 1.4 1.4Z" />
    </svg>
  );
}

export function AppList({ children }: { children: React.ReactNode }) {
  return <ul className="divide-y divide-[var(--line)] overflow-hidden rounded-[22px] bg-[var(--surface)] ring-1 ring-[var(--line)]">{children}</ul>;
}

export function AppRow({
  href,
  title,
  hint,
  icon,
  tone = 'bg-[var(--tile)] text-[var(--text)]',
  current
}: {
  href: string;
  title: string;
  hint?: string;
  icon: React.ReactNode;
  tone?: string;
  current?: boolean;
}) {
  return (
    <li>
      <Link href={href} transitionTypes={['nav-forward']} aria-current={current ? 'true' : undefined} className="flex min-h-[4.5rem] items-center gap-3.5 px-4 py-3 transition-colors active:bg-[var(--tile)]">
        <span className={cn('grid size-11 shrink-0 place-items-center rounded-[14px]', tone)}>{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{title}</span>
          {hint && <span className="block truncate text-sm text-[var(--text-muted)]">{hint}</span>}
        </span>
        {current ? <CheckCircle className="size-6 shrink-0 text-leaf-600" /> : <ChevronIcon className="size-4 shrink-0 text-[var(--text-muted)]" />}
      </Link>
    </li>
  );
}

export function AppAccount({
  name,
  sub,
  avatar,
  signedIn,
  held = [],
  children
}: {
  name: string;
  sub: string;
  avatar?: string | null;
  signedIn: boolean;
  held?: string[];
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto grid max-w-2xl grid-cols-1 gap-5">
      <h1 className="animate-rise font-display text-[2rem] leading-tight font-bold tracking-[-0.02em]">Account</h1>

      <section className="animate-rise flex items-center gap-4 rounded-[22px] bg-[var(--surface)] p-4 ring-1 ring-[var(--line)]">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatar} alt="" className="size-14 shrink-0 rounded-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-leaf-600 font-display text-xl font-bold text-white">
            {name.trim().charAt(0).toUpperCase() || 'G'}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-bold">{name}</p>
          <p className="truncate text-sm text-[var(--text-muted)]">{sub}</p>
        </div>
      </section>

      {!signedIn && (
        <Link href="/sign-in?next=/account" className="flex h-14 items-center justify-center rounded-full bg-leaf-600 font-semibold text-white transition-colors hover:bg-leaf-700 active:scale-[0.99]">
          Log in or create an account
        </Link>
      )}

      <section className="grid gap-2.5">
        <h2 className="px-1 text-xs font-bold tracking-[0.16em] text-[var(--leaf-ink)] uppercase">Use Localty as</h2>
        <AppList>
          <AppRow href="/browse" title="Customer" hint="Order from nearby shops" icon={<CartIcon className="size-5" />} tone="bg-leaf-600/10 text-leaf-600" current />
          <AppRow href={held.includes('seller') ? '/business' : '/business/apply'} title="Seller" hint="Run my shop" icon={<StoreIcon className="size-5" />} tone="bg-brand-500/10 text-brand-600" />
          <AppRow href="/delivery" title="Rider" hint="Deliver orders" icon={<BikeIcon className="size-5" />} tone="bg-amber-500/12 text-amber-600" />
          {held.includes('admin') && <AppRow href="/admin" title="Admin" hint="Approvals, shops and orders" icon={<ShieldIcon className="size-5" />} tone="bg-sky-500/10 text-sky-600" />}
        </AppList>
      </section>

      {children}

      <AppList>
        <AppRow href="/legal/terms" title="Terms of use" icon={<DocIcon className="size-5" />} />
        <AppRow href="/legal/privacy" title="Privacy policy" icon={<ShieldIcon className="size-5" />} />
        <AppRow href="/legal/refunds" title="Refunds and cancellations" icon={<WalletIcon className="size-5" />} />
      </AppList>

      <p className="flex items-center gap-2.5 rounded-[18px] bg-[var(--leaf-soft)] px-4 py-3.5 text-sm font-medium text-[var(--leaf-ink)]">
        <WalletIcon className="size-5 shrink-0" /> All orders are cash on delivery.
      </p>
    </div>
  );
}
