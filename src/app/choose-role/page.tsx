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
      eyebrow: 'Customer',
      title: 'Order from nearby shops',
      body: 'Food and groceries from shops on your street, delivered to your door.',
      Icon: CartIcon,
      tone: 'text-[var(--leaf-ink)]',
      tile: 'bg-[var(--leaf-soft)] text-[var(--leaf-ink)]'
    },
    {
      href: '/business',
      eyebrow: 'Seller',
      title: 'Run my shop',
      body: 'Take orders, update your menu and hand orders to your riders.',
      Icon: StoreIcon,
      tone: 'text-brand-600',
      tile: 'bg-brand-500/12 text-brand-600'
    },
    {
      href: '/delivery',
      eyebrow: 'Rider',
      title: 'Deliver orders',
      body: 'Join a shop’s team, pick up orders and collect cash from customers.',
      Icon: BikeIcon,
      tone: 'text-saffron-600',
      tile: 'bg-saffron-500/15 text-saffron-600'
    }
  ];

  return (
    <main className="paper min-h-dvh bg-[var(--page)]">
      <div className="mx-auto flex w-full max-w-xl flex-col px-5 pt-10 pb-14 sm:pt-14">
        <Link href="/" className="mb-10 hidden self-center sm:block">
          <Wordmark size={44} />
        </Link>

        <p className="text-eyebrow text-[var(--leaf-ink)] uppercase">Welcome to Localty</p>
        <h1 className="mt-3 font-display text-[2.3rem] leading-[1.05] font-bold tracking-[-0.02em] sm:text-[2.6rem]">
          How will you use the app?
        </h1>
        <p className="mt-3 text-base text-[var(--text-muted)]">Pick one to start. You can switch any time from your account.</p>

        <ul className="mt-8 grid gap-4">
          {roles.map(({ href, eyebrow, title, body, Icon, tone, tile }) => (
            <li key={eyebrow}>
              <Link
                href={href}
                transitionTypes={['nav-forward']}
                className="flex items-center gap-4 rounded-[28px] bg-[var(--surface)] p-5 shadow-sm ring-1 ring-[var(--line)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-leaf-400 active:scale-[0.99] sm:p-6"
              >
                <span className={cn('grid size-16 shrink-0 place-items-center rounded-[20px] sm:size-[72px]', tile)}>
                  <Icon className="size-8" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block text-xs font-extrabold tracking-[0.14em] uppercase', tone)}>{eyebrow}</span>
                  <span className="mt-1 block font-display text-xl leading-tight font-bold">{title}</span>
                  <span className="mt-1.5 block text-sm leading-relaxed text-[var(--text-muted)]">{body}</span>
                </span>
                <ChevronIcon className="size-5 shrink-0 text-[var(--text-muted)]" />
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-8 text-center">
          <Link href="/browse" className="inline-flex h-11 items-center text-sm font-semibold text-[var(--text-muted)] hover:text-[var(--leaf-ink)]">
            Skip for now, just browse
          </Link>
        </p>
      </div>
    </main>
  );
}
