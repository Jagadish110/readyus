import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from './supabase';

// Lets the browser tab close itself and hand back to the app when it returns.
WebBrowser.maybeCompleteAuthSession();

/**
 * Where Google's sign-in returns to: localty://auth/callback in the installed app. It must be listed in Supabase →
 * Authentication → URL Configuration → Redirect URLs, or Supabase sends the browser to the Site URL instead.
 */
export const GOOGLE_REDIRECT = Linking.createURL('auth/callback');

export type GoogleResult = { ok: true } | { ok: false; cancelled?: boolean; message: string };

/** "Continue with Google": Google's sign-in page in the phone's browser, then the returned code is traded for a session. */
export async function signInWithGoogle(): Promise<GoogleResult> {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: GOOGLE_REDIRECT, skipBrowserRedirect: true },
  });
  if (error || !data.url) return { ok: false, message: error?.message ?? 'Google sign-in could not start. Please try again.' };

  const result = await WebBrowser.openAuthSessionAsync(data.url, GOOGLE_REDIRECT);
  if (result.type !== 'success') return { ok: false, cancelled: true, message: 'Google sign-in was cancelled.' };

  const returned = new URL(result.url);
  const code = returned.searchParams.get('code');
  const problem = returned.searchParams.get('error_description') ?? returned.searchParams.get('error');
  if (!code) return { ok: false, message: problem ? `Google sign-in failed: ${problem}` : 'Google did not send you back with a sign-in. Please try again.' };

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) return { ok: false, message: exchangeError.message };
  return { ok: true };
}
