import type { ComponentProps } from 'react';
import type Ionicons from '@expo/vector-icons/Ionicons';
import type { Mode } from './session';
import { color } from './theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Words and colours for each mode, used on the mode picker, sign-in and the account screen. */
export const MODES: Record<
  Mode,
  { label: string; title: string; body: string; signIn: string; signUp: string; icon: IconName; tint: string; soft: string }
> = {
  customer: {
    label: 'Customer',
    title: 'Order from nearby shops',
    body: 'Food and groceries from shops on your street. Pay cash when it arrives.',
    signIn: 'Log in to see your cart and orders.',
    signUp: 'One account works for shopping, selling and delivering.',
    icon: 'bag-handle',
    tint: color.leaf,
    soft: color.leafSoft,
  },
  seller: {
    label: 'Seller',
    title: 'Run my shop',
    body: 'Take orders, update your menu and hand orders to your riders.',
    signIn: 'Log in to open your shop and take orders.',
    signUp: 'Create an account, then apply as a shop. We check every shop before it goes live.',
    icon: 'storefront',
    tint: color.brand,
    soft: color.brandSoft,
  },
  rider: {
    label: 'Rider',
    title: 'Deliver orders',
    body: 'Join a shop’s team, pick up orders and collect cash from customers.',
    signIn: 'Log in to see the orders shops have assigned to you.',
    signUp: 'Sign up, then ask a shop for its rider code. The shop assigns you orders.',
    icon: 'bicycle',
    tint: color.saffron,
    soft: color.warningSoft,
  },
};

export const MODE_ORDER: Mode[] = ['customer', 'seller', 'rider'];
