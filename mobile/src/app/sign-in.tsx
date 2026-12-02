import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button, Field, Notice } from '@/components/ui';
import { GoogleLogo } from '@/components/google-logo';
import { signInWithGoogle } from '@/lib/google';
import { MODES } from '@/lib/modes';
import { homeFor, useSession, type Mode } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { color, font, radius } from '@/lib/theme';

/** Where email links (confirm, reset password) open. The website handles them. */
const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL ?? 'https://localty.in').replace(/\/$/, '');

/** The website page a confirm-email link opens, so a new shop or rider lands on their own setup, not the shop list. */
const CONFIRMED_PAGE: Record<Mode, string> = { customer: '/browse', seller: '/business', rider: '/delivery' };

type Step = 'sign-in' | 'sign-up' | 'forgot';

/** Log in or create an account, with a tab for each mode so the words match what the person came to do. */
export default function SignIn() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ mode?: string }>();
  const { mode: savedMode, setMode } = useSession();
  const initial: Mode =
    params.mode === 'customer' || params.mode === 'seller' || params.mode === 'rider' ? params.mode : savedMode ?? 'customer';

  const mode: Mode = initial;
  const [step, setStep] = useState<Step>('sign-in');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const passwordRef = useRef<TextInputInstance>(null);
  const m = MODES[mode];

  function switchStep(next: Step) {
    setStep(next);
    setError('');
    setNotice('');
  }

  async function submit() {
    setError('');
    setNotice('');
    const address = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(address)) return setError('Enter your email address.');

    if (step === 'forgot') {
      setBusy(true);
      const { error: failed } = await supabase.auth.resetPasswordForEmail(address, {
        redirectTo: `${SITE_URL}/auth/callback?next=${encodeURIComponent('/reset-password')}`,
      });
      setBusy(false);
      if (failed?.status === 429) return setError('Please wait a minute before asking for another link.');
      if (failed && (!failed.status || failed.status >= 500)) return setError('We could not send the email just now. Please try again in a few minutes.');
      // Same answer whether or not the email has an account.
      return setNotice(`If ${address} has an account, a link to set a new password is on its way. Open it, then come back and log in.`);
    }

    if (password.length < 8) return setError('Enter a password of at least 8 characters.');
    if (step === 'sign-up' && !fullName.trim()) return setError('Enter your name.');

    setBusy(true);
    const { data, error: failed } =
      step === 'sign-up'
        ? await supabase.auth.signUp({
            email: address,
            password,
            options: {
              data: { full_name: fullName.trim() },
              emailRedirectTo: `${SITE_URL}/auth/callback?next=${encodeURIComponent(CONFIRMED_PAGE[mode])}`,
            },
          })
        : await supabase.auth.signInWithPassword({ email: address, password });
    setBusy(false);

    if (failed) return setError(failed.message === 'Invalid login credentials' ? 'That email and password do not match. Try again or reset your password.' : failed.message);
    if (step === 'sign-up' && !data.session) {
      setStep('sign-in');
      return setNotice('Check your inbox to confirm your email, then log in here.');
    }
    setMode(mode);
    router.replace(homeFor(mode));
  }

  async function google() {
    setError('');
    setNotice('');
    setGoogleBusy(true);
    const result = await signInWithGoogle();
    setGoogleBusy(false);
    if (!result.ok) {
      if (!result.cancelled) setError(result.message);
      return;
    }
    setMode(mode);
    router.replace(homeFor(mode));
  }

  const title = step === 'forgot' ? 'Reset your password' : step === 'sign-up' ? 'Create your account' : mode === 'seller' ? 'Open your shop' : mode === 'rider' ? 'Ready to deliver' : 'Welcome back';
  const body = step === 'forgot' ? 'We will email you a link to set a new one.' : step === 'sign-up' ? m.signUp : m.signIn;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, paddingHorizontal: 20, gap: 18 }}
      >
        <View style={styles.top}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={12}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/choose-mode'))}
            style={styles.back}
          >
            <Ionicons name="chevron-back" size={22} color={color.text} />
          </Pressable>
        </View>

        <View style={{ gap: 8, marginTop: 10 }}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
        </View>

        {error ? <Notice tone="error">{error}</Notice> : null}
        {notice ? <Notice tone="info">{notice}</Notice> : null}

        <View style={{ gap: 14 }}>
          {step === 'sign-up' ? (
            <Field label="Your name" value={fullName} onChangeText={setFullName} autoComplete="name" textContentType="name" placeholder="Full name" returnKeyType="next" />
          ) : null}
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType={step === 'forgot' ? 'send' : 'next'}
            onSubmitEditing={() => (step === 'forgot' ? submit() : passwordRef.current?.focus())}
          />
          {step !== 'forgot' ? (
            <View>
              <Field
                ref={passwordRef}
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="At least 8 characters"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete={step === 'sign-up' ? 'new-password' : 'current-password'}
                textContentType={step === 'sign-up' ? 'newPassword' : 'password'}
                returnKeyType="go"
                onSubmitEditing={submit}
                style={{ paddingRight: 52 }}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                onPress={() => setShowPassword((v) => !v)}
                hitSlop={10}
                style={styles.eye}
              >
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={color.muted} />
              </Pressable>
            </View>
          ) : null}

          {step === 'sign-in' ? (
            <Pressable onPress={() => switchStep('forgot')} hitSlop={8} style={{ alignSelf: 'flex-end' }}>
              <Text style={styles.link}>Forgot password?</Text>
            </Pressable>
          ) : null}
        </View>

        <Button
          label={step === 'forgot' ? 'Send reset link' : step === 'sign-up' ? 'Create account' : 'Log in'}
          tone={mode === 'seller' ? 'brand' : 'leaf'}
          busy={busy}
          onPress={submit}
        />

        {step !== 'forgot' ? (
          <>
            <View style={styles.or}>
              <View style={styles.orLine} />
              <Text style={styles.orText}>or</Text>
              <View style={styles.orLine} />
            </View>
            <Button
              label="Continue with Google"
              tone="outline"
              busy={googleBusy}
              icon={<GoogleLogo size={22} />}
              onPress={google}
            />
          </>
        ) : null}

        <View style={styles.switchRow}>
          {step === 'sign-in' ? (
            <>
              <Text style={styles.body}>New to Localty?</Text>
              <Pressable onPress={() => switchStep('sign-up')} hitSlop={8}>
                <Text style={styles.link}>Create an account</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.body}>{step === 'forgot' ? 'Remembered it?' : 'Already have an account?'}</Text>
              <Pressable onPress={() => switchStep('sign-in')} hitSlop={8}>
                <Text style={styles.link}>Log in</Text>
              </Pressable>
            </>
          )}
        </View>

        {mode === 'customer' ? (
          <Button label="Skip for now, just browse" tone="ghost" onPress={() => router.replace('/customer')} />
        ) : null}

        <Pressable accessibilityRole="button" onPress={() => router.replace('/choose-mode')} hitSlop={10} style={{ alignSelf: 'center' }}>
          <Text style={styles.roleLink}>
            Not {mode === 'customer' ? 'a customer' : mode === 'seller' ? 'a seller' : 'a rider'}? <Text style={styles.roleLinkBold}>Change role</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row' },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleLink: { fontFamily: font.medium, fontSize: 13, color: color.muted },
  roleLinkBold: { fontFamily: font.bold, color: color.text },
  modeBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.pill },
  modeBarText: { fontFamily: font.heavy, fontSize: 13.5 },
  changeLink: { fontFamily: font.bold, fontSize: 13.5, color: color.text, textDecorationLine: 'underline' },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: color.tile, borderWidth: 1, borderColor: color.line },
  tab: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: radius.pill },
  tabOn: { backgroundColor: color.surface, shadowColor: '#1c1614', shadowOpacity: 0.1, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  tabText: { fontFamily: font.bold, fontSize: 14, color: color.muted },
  badge: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 38, letterSpacing: -0.8, color: color.text },
  body: { fontFamily: font.regular, fontSize: 14.5, lineHeight: 20, color: color.muted },
  eye: { position: 'absolute', right: 14, bottom: 15 },
  link: { fontFamily: font.bold, fontSize: 14.5, color: color.leafInk },
  or: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  orLine: { flex: 1, height: 1, backgroundColor: color.line },
  orText: { fontFamily: font.semibold, fontSize: 13, color: color.faint },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
});
