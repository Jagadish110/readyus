import type { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Wordmark } from '@/components/brand/logo';
import { BikeIcon, CartIcon, ChevronIcon, StoreIcon } from '@/components/shell/icons';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Choose how you use Localty' };

/**
 * "How will you use the app?": the same three doors as the Android app's first screen. Each card goes to that
 * role's own pages. A guest is asked to log in on the way (the proxy sends /business and /delivery to the right
 * login), and someone who has not got the role yet lands on its application form.
 */
export default async function ChooseRolePage() {
  const supabase = await createClient();
  const signedIn = Boolean(supabase && (await supabase.auth.getUser()).data.user);

  const roles = [
    {
      href: signedIn ? '/browse' : '/sign-in',
      name: 'Customer',
      line: 'Order from nearby shops',
      Icon: CartIcon,
      tile: 'bg-[var(--leaf-soft)] text-[var(--leaf-ink)]'
    },
    {
      href: '/business',
      name: 'Shop owner',
      line: 'Run my shop and take orders',
      Icon: StoreIcon,
      tile: 'bg-brand-500/12 text-brand-600'
    },
    {
      href: '/delivery',
      name: 'Driver',
      line: 'Deliver orders for shops',
      Icon: BikeIcon,
      tile: 'bg-saffron-500/15 text-saffron-600'
    }
  ];

  return (
    <main className="paper min-h-dvh bg-[var(--page)]">
      <div className="mx-auto flex w-full max-w-md flex-col px-5 pt-10 pb-14 max-sm:pt-8 max-sm:pb-6 sm:pt-14">
        <Link href="/" className="mb-10 hidden self-center sm:block">
          <Wordmark size={44} />
        </Link>

        <p className="text-eyebrow text-[var(--leaf-ink)] uppercase">Welcome to Localty</p>
        <h1 className="mt-1.5 font-display text-[1.8rem] text-balance leading-[1.05] font-bold tracking-[-0.02em]">
          How will you use the app?
        </h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">Pick one to start. You can switch any time from your account.</p>

        <ul className="mt-6 grid gap-2.5">
          {roles.map(({ href, name, line, Icon, tile }) => (
            <li key={name}>
              <Link
                href={href}
                transitionTypes={['nav-forward']}
                className="flex items-center gap-3.5 rounded-[20px] bg-[var(--surface)] px-3.5 py-3 shadow-sm ring-1 ring-[var(--line)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-leaf-400 active:scale-[0.99]"
              >
                <span className={cn('grid size-11 shrink-0 place-items-center rounded-[14px]', tile)}>
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-base leading-tight font-bold">{name}</span>
                  <span className="mt-0.5 block text-sm leading-snug text-[var(--text-muted)]">{line}</span>
                </span>
                <ChevronIcon className="size-5 shrink-0 text-[var(--text-muted)]" />
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-4 text-center">
          <Link href="/browse" className="inline-flex h-11 items-center text-sm font-semibold text-[var(--text-muted)] hover:text-[var(--leaf-ink)]">
            Skip for now, just browse
          </Link>
        </p>
      </div>
    </main>
  );
}
