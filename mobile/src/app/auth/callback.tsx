import { Redirect } from 'expo-router';

/** The return link from Google (localty://auth/callback) opens this route; the sign-in itself finishes in lib/google.ts. */
export default function AuthCallback() {
  return <Redirect href="/" />;
}
