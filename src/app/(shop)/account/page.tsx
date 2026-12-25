import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { serverApi } from '@/lib/api/server';
import { GridIcon, HeartIcon, OrdersIcon } from '@/components/shell/icons';
import { AppAccount, AppList, AppRow } from '@/components/account/app-account';
import { signOut } from './actions';
import { SignOutForm } from '@/components/account/sign-out-form';
import { AddressBook } from '@/components/account/address-book';
import { DataControls } from '@/components/account/data-controls';

export const metadata: Metadata = { title: 'Your account' };

export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  // A guest sees the app's guest Account screen: log in, the roles, and the legal pages.
  if (!user) return <AppAccount name="Guest" sub="Not logged in" signedIn={false} />;

  type ProfileRow = {
    full_name: string;
    phone: string | null;
    email: string | null;
    avatar_url: string | null;
    search_radius_km: number;
    created_at: string;
  };
  const me = await serverApi<{ profile: ProfileRow | null; roles: string[] }>('/v1/me');
  // A server outage must not show a signed-in person an empty account.
  if (!me.ok) throw new Error('We could not load your account right now. Please try again.');
  const profile = me.data.profile;
  const roles = me.data.roles.map((role) => ({ role }));

  const email = profile?.email ?? user.email ?? '';
  const phone = profile?.phone ?? user.phone ?? '';
  const name = profile?.full_name || user.user_metadata?.full_name || user.user_metadata?.name || '';
  const avatar = profile?.avatar_url ?? user.user_metadata?.avatar_url ?? null;
  const held = (roles ?? []).map((row) => String(row.role));
  const since = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
    : '';

  return (
    <AppAccount name={name || 'No name yet'} sub={email || phone || (since ? 'Member since ' + since : '')} avatar={avatar} signedIn held={held}>
      <AppList>
        <AppRow href="/orders" title="Your orders" hint="Track them and get help" icon={<OrdersIcon className="size-5" />} />
        <AppRow href="/favourites" title="Favourites" hint="Shops you saved" icon={<HeartIcon className="size-5" />} />
        <AppRow href="/choose-role" title="Change role" hint="Order, run a shop or deliver" icon={<GridIcon className="size-5" />} />
      </AppList>
      <AddressBook />
      <DataControls />
      <SignOutForm action={signOut} />
    </AppAccount>
  );
}
