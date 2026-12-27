'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { createClient } from '@/lib/supabase/client';
import { NOT_CONFIGURED, isSupabaseConfigured } from '@/lib/supabase/config';
import { Button } from '@/components/ui/button';
import { cn, safeNext } from '@/lib/utils';
import { Field } from './field';

type Method = 'phone' | 'email';
type Mode = 'sign-in' | 'sign-up';

// Mobile OTP sends an SMS, which needs an SMS provider (cost, and registration in India). It stays hidden
// until NEXT_PUBLIC_PHONE_LOGIN=true, so a fresh install signs in with email or Google and works at once.
const PHONE_LOGIN = process.env.NEXT_PUBLIC_PHONE_LOGIN === 'true';
const METHODS: Array<{ id: Method; label: string }> = [
  ...(PHONE_LOGIN ? [{ id: 'phone' as const, label: 'Mobile OTP' }] : []),
  { id: 'email', label: 'Email' }
];

const CALLBACK_ERRORS: Record<string, string> = {
  auth_failed: 'That sign-in link did not work or has expired. Please try again.',
  link_used: 'That email link has already been used or has expired. If you just confirmed your email, log in below.'
};

function GoogleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
    </svg>
  );
}

type Audience = 'customer' | 'rider' | 'admin';

/**
 * Words and links that differ for delivery partners, who have their own door at /delivery/login, and for
 * staff, whose door at /admin/login takes an email and password only: no Google, no codes, no sign-up.
 */
const COPY: Record<
  Audience,
  {
    eyebrow: string;
    signUp: string;
    signIn: string;
    signUpBody: string;
    signInBody: string;
    home: string;
    signInHref: string;
    signUpHref: string;
    next: string;
  }
> = {
  customer: {
    eyebrow: 'Localty account',
    signUp: 'Create your account',
    signIn: 'Welcome back',
    signUpBody: 'One account to shop, sell and deliver.',
    signInBody: 'Log in to see your cart and orders.',
    home: '/browse',
    signInHref: '/sign-in',
    signUpHref: '/sign-up',
    next: '/browse'
  },
  rider: {
    eyebrow: 'Delivery partner',
    signUp: 'Join as a driver',
    signIn: 'Welcome back',
    signUpBody: 'Sign up, then ask a shop for its rider code.',
    signInBody: 'Log in to see the orders you are delivering.',
    home: '/',
    signInHref: '/delivery/login',
    signUpHref: '/delivery/login?mode=sign-up',
    next: '/delivery'
  },
  admin: {
    eyebrow: 'Localty admin',
    signUp: 'Admin log in',
    signIn: 'Admin log in',
    signUpBody: 'For Localty staff only.',
    signInBody: 'For Localty staff only. Log in with your email and password.',
    home: '/',
    signInHref: '/admin/login',
    signUpHref: '/admin/login',
    next: '/admin'
  }
};

/** A seller sent here on the way to their dashboard (/business) is told so. */
const SELLER = { eyebrow: 'Shop owner', signInBody: 'Log in to run your shop and see its orders.', signUpBody: 'Create your account, then list your shop.' };

type Role = 'customer' | 'owner' | 'driver';

const ROLES: Array<{ id: Role; label: string; signIn: string; signUp: string }> = [
  { id: 'customer', label: 'Customer', signIn: '/sign-in', signUp: '/sign-up' },
  { id: 'owner', label: 'Shop owner', signIn: '/sign-in?next=/business', signUp: '/sign-up?next=/business' },
  { id: 'driver', label: 'Driver', signIn: '/delivery/login', signUp: '/delivery/login?mode=sign-up' }
];

/** Changes who is logging in without leaving the page. Replaces the address, so Back still leaves the login. */
function RoleSwitch({ role, isSignUp }: { role: Role; isSignUp: boolean }) {
  return (
    <nav aria-label="Log in as" className="flex min-w-0 flex-1 rounded-full bg-[var(--surface)] p-1 ring-1 ring-[var(--line)] sm:mb-6 sm:bg-[var(--tile)]">
      {ROLES.map(({ id, label, signIn, signUp }) => (
        <Link
          key={id}
          href={isSignUp ? signUp : signIn}
          replace
          scroll={false}
          aria-current={id === role ? 'page' : undefined}
          className={cn(
            'flex h-10 flex-auto items-center justify-center rounded-full px-1.5 text-[0.82rem] font-bold whitespace-nowrap transition-colors duration-200 sm:text-sm',
            id === role ? 'bg-leaf-600 text-white shadow-sm' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** The round back button of the phone login, as in the app. Goes back, or home when there is nowhere to go back to. */
function BackButton({ home }: { home: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Back"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(home))}
      className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--surface)] ring-1 ring-[var(--line)] transition-transform active:scale-95 sm:hidden"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-6" aria-hidden>
        <path d="m15 6-6 6 6 6" />
      </svg>
    </button>
  );
}

export function AuthForm({ mode, audience = 'customer' }: { mode: Mode; audience?: Audience }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'), COPY[audience].next);
  const copy = audience === 'customer' && next.startsWith('/business') ? { ...COPY[audience], ...SELLER } : COPY[audience];

  const role: Role = audience === 'rider' ? 'driver' : next.startsWith('/business') ? 'owner' : 'customer';

  // Staff log in with an email and password only.
  const passwordOnly = audience === 'admin';
  const [method, setMethod] = useState<Method>(PHONE_LOGIN && !passwordOnly ? 'phone' : 'email');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState(CALLBACK_ERRORS[params.get('error') ?? ''] ?? '');
  const [notice, setNotice] = useState('');
  const [pending, startTransition] = useTransition();

  const supabase = useMemo(() => createClient(), []);
  const configured = isSupabaseConfigured();
  const isSignUp = mode === 'sign-up';

  function fail(message: string) {
    setError(message);
    setNotice('');
  }

  async function sendOtp() {
    setError('');
    if (!supabase) return fail(NOT_CONFIGURED);
    // Indian numbers are the common case; a typed country code still wins.
    const parsed = parsePhoneNumberFromString(phone, 'IN');
    if (!parsed?.isValid()) return fail('Enter a valid mobile number.');

    const { error } = await supabase.auth.signInWithOtp({
      phone: parsed.number,
      options: { shouldCreateUser: isSignUp }
    });

    if (error) return fail(error.message);
    setOtpSent(true);
    setNotice('We sent a 6-digit code to ' + parsed.formatInternational() + '.');
  }

  async function verifyOtp() {
    setError('');
    if (!supabase) return fail(NOT_CONFIGURED);
    const parsed = parsePhoneNumberFromString(phone, 'IN');
    if (!parsed?.isValid()) return fail('Enter a valid mobile number.');

    const { error } = await supabase.auth.verifyOtp({
      phone: parsed.number,
      token: otp.trim(),
      type: 'sms'
    });

    if (error) return fail(error.message);
    router.replace(next);
    router.refresh();
  }

  async function submitEmail() {
    setError('');
    if (!supabase) return fail(NOT_CONFIGURED);
    if (!email.trim() || password.length < 8) {
      return fail('Enter your email and a password of at least 8 characters.');
    }

    const credentials = { email: email.trim().toLowerCase(), password };
    const { data, error } = isSignUp
      ? await supabase.auth.signUp({
          ...credentials,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: location.origin + '/auth/callback?next=' + encodeURIComponent(next)
          }
        })
      : await supabase.auth.signInWithPassword(credentials);

    if (error) return fail(error.message);

    // With email confirmation off the account is live immediately.
    if (isSignUp && !data.session) {
      setNotice('Check your inbox to confirm your email, then log in.');
      return;
    }
    router.replace(next);
    router.refresh();
  }

  async function withGoogle() {
    setError('');
    if (!supabase) return fail(NOT_CONFIGURED);
    const redirectTo = location.origin + '/auth/callback?next=' + encodeURIComponent(next);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo }
    });
    if (error) fail(error.message);
  }

  function run(action: () => Promise<unknown>) {
    // Waits for the request, so the button stays busy until it is done.
    startTransition(async () => {
      await action();
    });
  }

  const google = (className: string) => (
    <Button size="lg" variant="outline" fullWidth loading={pending} onClick={() => run(withGoogle)} className={className}>
      {!pending && <GoogleMark className="size-5" />}
      {isSignUp ? 'Sign up with Google' : 'Continue with Google'}
    </Button>
  );

  return (
    <div>
      <div className="flex items-center gap-2.5">
        <BackButton home={copy.home} />
        {!passwordOnly && <RoleSwitch role={role} isSignUp={isSignUp} />}
      </div>
      <p className="text-eyebrow uppercase text-[var(--leaf-ink)] max-sm:hidden">{copy.eyebrow}</p>
      <h1 className="mt-2 font-display text-[1.9rem] leading-tight font-bold tracking-[-0.015em] max-sm:mt-[clamp(1rem,3.5svh,2.5rem)]">
        {isSignUp ? copy.signUp : copy.signIn}
      </h1>
      <p className="mt-2 text-sm text-[var(--text-muted)] max-sm:mt-1">
        {isSignUp ? copy.signUpBody : copy.signInBody}
      </p>

      {/* Computers: Google first. Phones get it below the email form, as in the app. */}
      {!passwordOnly && (
        <div className="max-sm:hidden">
          {google('mt-6')}
          <div className="mt-5 flex items-center gap-3 text-xs font-bold tracking-[0.14em] text-[var(--text-muted)] uppercase">
            <span className="h-px flex-1 bg-[var(--line)]" />
            or with
            <span className="h-px flex-1 bg-[var(--line)]" />
          </div>
        </div>
      )}

      {!passwordOnly && METHODS.length > 1 && (
      <>
      <div className="mt-5 inline-flex w-full gap-1 rounded-full border border-[var(--line)] bg-[var(--tile)] p-1.5 shadow-[inset_0_1px_3px_rgb(28_22_20/0.05)]">
        {METHODS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setMethod(item.id);
              setError('');
              setNotice('');
            }}
            className={cn(
              'h-10 flex-1 rounded-full text-sm font-bold transition-all duration-200',
              method === item.id
                ? 'bg-[var(--surface)] text-[var(--leaf-ink)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      </>
      )}

      {!configured && (
        <p className="mt-5 rounded-[18px] bg-warning/12 px-4 py-3 text-sm font-medium text-[var(--text)] ring-1 ring-warning/35">
          Connect a Supabase project to enable sign-in. The screens below are fully built.
        </p>
      )}

      {error && (
        <p className="animate-pop mt-5 rounded-[18px] bg-danger/12 px-4 py-3 text-sm font-medium text-[var(--text)] ring-1 ring-danger/35">
          {error}
        </p>
      )}
      {notice && !error && (
        <p className="mt-5 rounded-[18px] bg-success/12 px-4 py-3 text-sm font-medium text-[var(--text)] ring-1 ring-success/35">
          {notice}
        </p>
      )}

      <div className="mt-5 grid gap-3.5 max-sm:gap-2.5 max-sm:mt-[clamp(0.75rem,2.5svh,1.5rem)]">
        {method === 'phone' && (
          <>
            <Field
              label="Mobile number"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={setPhone}
              disabled={otpSent}
            />
            {otpSent && (
              <Field
                label="6-digit code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Enter the code"
                value={otp}
                onChange={setOtp}
              />
            )}
            <Button
              size="lg"
              variant="leaf"
              fullWidth
              loading={pending}
              onClick={() => run(otpSent ? verifyOtp : sendOtp)}
            >
              {otpSent ? 'Verify and continue' : 'Send code'}
            </Button>
            {otpSent && (
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setOtp('');
                  setNotice('');
                }}
                className="text-sm font-semibold text-[var(--leaf-ink)] hover:underline"
              >
                Use a different number
              </button>
            )}
          </>
        )}

        {method === 'email' && (
          <>
            {isSignUp && (
              <Field label="Full name" type="text" autoComplete="name" placeholder="Your name" value={fullName} onChange={setFullName} />
            )}
            <Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={setEmail} />
            <div className="relative">
              <Field
                label="Password"
                type="password"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                placeholder="At least 8 characters"
                value={password}
                onChange={setPassword}
              />
              {/* On the label's own line, so it takes no extra height. */}
              {!isSignUp && (
                <Link
                  href={next === '/browse' ? '/forgot-password' : `/forgot-password?next=${encodeURIComponent(next)}`}
                  className="absolute -top-2 right-0 inline-flex h-9 items-center text-sm font-semibold text-[var(--leaf-ink)] hover:underline"
                >
                  Forgot password?
                </Link>
              )}
            </div>
            <Button size="lg" variant="leaf" fullWidth loading={pending} onClick={() => run(submitEmail)} className="max-sm:mt-1 max-sm:h-12">
              {isSignUp ? 'Create account' : 'Log in'}
            </Button>
          </>
        )}
      </div>

      {!passwordOnly && (
        <div className="sm:hidden">
          <div className="mt-3 flex items-center gap-4 text-sm text-[var(--text-muted)]">
            <span className="h-px flex-1 bg-[var(--line)]" />
            or
            <span className="h-px flex-1 bg-[var(--line)]" />
          </div>
          {google('mt-3 h-12')}
        </div>
      )}

      {!passwordOnly && (
        <p className="mt-6 text-center text-sm text-[var(--text-muted)] max-sm:mt-2">
          {isSignUp ? 'Already have an account? ' : 'New to Localty? '}
          <Link href={isSignUp ? copy.signInHref : copy.signUpHref} className="inline-flex items-center font-bold text-[var(--leaf-ink)] hover:underline max-sm:h-10">
            {isSignUp ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      )}

      {/* Phones have the Back button for this, so only the customer log in keeps the shortcut there. */}
      <p className={cn('mt-3 text-center max-sm:mt-0', !passwordOnly && (role !== 'customer' || isSignUp) && 'max-sm:hidden')}>
        <Link
          href={audience === 'customer' ? '/browse' : copy.home}
          className={cn(
            'inline-flex h-11 items-center text-sm font-semibold',
            audience === 'customer'
              ? 'text-[var(--leaf-ink)] hover:underline max-sm:h-10'
              : 'text-[var(--text-muted)] hover:text-[var(--leaf-ink)]'
          )}
        >
          {audience === 'customer' ? 'Skip for now, just browse' : 'Back to Localty'}
        </Link>
      </p>
    </div>
  );
}

