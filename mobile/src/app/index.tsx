import { Redirect } from 'expo-router';
import { homeFor, useSession } from '@/lib/session';

/** Sends each launch to the right place: intro, mode picker, sign-in, or straight into the chosen mode. */
export default function Start() {
  const { introSeen, mode, session } = useSession();
  if (!introSeen) return <Redirect href="/welcome" />;
  if (!mode) return <Redirect href="/choose-mode" />;
  // Customers may look around first; shops and riders sign in before anything else.
  if (!session && mode !== 'customer') return <Redirect href={{ pathname: '/sign-in', params: { mode } }} />;
  return <Redirect href={homeFor(mode)} />;
}
