import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { WorkAccount } from '@/components/account/work-account';
import { signOutRider } from '../actions';

export const metadata: Metadata = { title: 'Account' };
export const dynamic = 'force-dynamic';

/** The delivery partner's own account: details, a copy of their data, closing the account, and signing out. */
export default async function DeliveryAccountPage() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect('/delivery/login?next=/delivery/account');

  return <WorkAccount role="Delivery partner" title="Your account" signOutAction={signOutRider} />;
}
