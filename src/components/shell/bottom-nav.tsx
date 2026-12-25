'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCart } from '@/lib/state/cart';
import { cn } from '@/lib/utils';
import { useChangePulse } from '@/components/motion/use-change-pulse';
import { CartIcon, HomeIcon, OrdersIcon, UserIcon } from './icons';

const TABS = [
  { href: '/browse', label: 'Home', Icon: HomeIcon },
  { href: '/cart', label: 'Cart', Icon: CartIcon },
  { href: '/orders', label: 'Orders', Icon: OrdersIcon },
  { href: '/account', label: 'Profile', Icon: UserIcon }
];

export function BottomNav() {
  const pathname = usePathname();
  const { count, ready } = useCart();
  // The badge bounces when something lands in the cart.
  const cartPulse = useChangePulse(count, ready);

  return (
    <nav
      aria-label="Primary"
      // Named so it holds still while pages slide (see the page transition rules in globals.css).
      style={{ viewTransitionName: 'bottom-nav' }}
      // The app's tab bar: a white pill floating above the bottom edge, four tabs, the open one in orange.
      className="fixed inset-x-4 bottom-[calc(10px+env(safe-area-inset-bottom))] z-40 rounded-[30px] bg-[var(--surface)] shadow-[0_10px_34px_rgb(28_22_20/0.16)] ring-1 ring-[var(--line)] md:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-between px-3 py-1">
        {TABS.map(({ href, label, Icon }) => {
          // On a phone "/" shows the home screen too, so Home is lit there as well.
          const active = pathname === href || pathname.startsWith(`${href}/`) || (href === '/browse' && pathname === '/');
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                transitionTypes={['nav-tab']}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative isolate flex flex-col items-center gap-1 py-2.5 text-[0.75rem] font-semibold',
                  'transition-[transform,color] duration-150 ease-[var(--ease-spring)] active:scale-90',
                  active ? 'text-brand-500' : 'text-[var(--text-muted)]'
                )}
              >
                {active && (
                  // One highlight, named, so a tab change glides it from the old tab to the new one.
                  <span
                    aria-hidden
                    style={{ viewTransitionName: 'nav-pill' }}
                    className="absolute top-0 left-1/2 h-1 w-8 -translate-x-1/2 rounded-full bg-brand-500"
                  />
                )}
                <span className="relative">
                  <Icon className="size-[22px]" />
                  {href === '/cart' && count > 0 && (
                    <span
                      key={cartPulse.count}
                      className={cn(
                        'absolute -top-1.5 -right-2 grid min-w-[18px] place-items-center rounded-full border-2 border-[var(--surface)] bg-brand-500 px-1 text-[0.6rem] font-bold text-white',
                        cartPulse.count > 0 && cartPulse.up && 'animate-bump'
                      )}
                    >
                      {count > 99 ? '99+' : count}
                    </span>
                  )}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
