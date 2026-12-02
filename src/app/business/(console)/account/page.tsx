import type { Metadata } from 'next';
import { requireShop } from '@/lib/business/shop';
import { WorkAccount } from '@/components/account/work-account';
import { signOut } from '@/app/(shop)/account/actions';

export const metadata: Metadata = { title: 'Account' };
export const dynamic = 'force-dynamic';

/** The shop owner's own account: details, a copy of their data, closing the account, and signing out. */
export default async function BusinessAccountPage() {
  const { shop } = await requireShop();
  return (
    <WorkAccount
      role={shop.shop_name}
      title="Your account"
      extra={[{ label: 'Shop', value: shop.shop_name }]}
      signOutAction={signOut}
    />
  );
}
