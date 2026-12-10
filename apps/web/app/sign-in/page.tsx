'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { createClient } from '@bayou/supabase';
import {
  CALLBACK_ERROR_MESSAGE,
  CODE_FORMAT_MESSAGE,
  EMAIL_FORMAT_MESSAGE,
  NETWORK_MESSAGE,
  emailCodeErrorMessage,
  emailRequestErrorMessage,
  emailSignInOptions,
  isEmailSignInHost,
  normalizeEmailCode,
  normalizeSignInEmail,
} from '@/lib/email-sign-in';

export default function SignInPage() {
  const supabase = createClient();
  const [emailSignInEnabled, setEmailSignInEnabled] = useState(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [linkSent, setLinkSent] = useState(false);
  const [pending, setPending] = useState<'send' | 'code' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setEmailSignInEnabled(isEmailSignInHost(window.location.host));
    if (new URLSearchParams(window.location.search).get('error') === 'auth') {
      setNotice(CALLBACK_ERROR_MESSAGE);
    }
  }, []);

  async function signInWithGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  async function signInWithFacebook() {
    await supabase.auth.signInWithOAuth({
      provider: 'facebook',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  // Hidden until Apple is turned on in Supabase and Apple Developer.
  // Set NEXT_PUBLIC_APPLE_SIGN_IN=true to show the button again.
  const appleSignInEnabled = process.env.NEXT_PUBLIC_APPLE_SIGN_IN === 'true';

  async function signInWithApple() {
    await supabase.auth.signInWithOAuth({
      provider: 'apple',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  async function requestEmailLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = normalizeSignInEmail(email);
    if (!address) {
      setNotice(EMAIL_FORMAT_MESSAGE);
      setLinkSent(false);
      return;
    }

    setPending('send');
    setNotice(null);
    try {
      const { data, error } = await supabase.auth.signInWithOtp({
        email: address,
        options: emailSignInOptions(window.location.origin),
      });
      if (error) {
        setLinkSent(false);
        setNotice(emailRequestErrorMessage(error));
        return;
      }
      if (data.session) {
        window.location.assign('/members/feed');
        return;
      }
      setEmail(address);
      setLinkSent(true);
      setNotice(null);
    } catch {
      setLinkSent(false);
      setNotice(NETWORK_MESSAGE);
    } finally {
      setPending(null);
    }
  }

  async function verifyEmailCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = normalizeSignInEmail(email);
    const token = normalizeEmailCode(code);
    if (!address) {
      setNotice(EMAIL_FORMAT_MESSAGE);
      return;
    }
    if (!token) {
      setNotice(CODE_FORMAT_MESSAGE);
      return;
    }

    setPending('code');
    setNotice(null);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: address,
        token,
        type: 'email',
      });
      if (error) {
        setNotice(emailCodeErrorMessage(error));
        return;
      }
      if (!data.session) {
        setNotice(CALLBACK_ERROR_MESSAGE);
        return;
      }
      window.location.assign('/members/feed');
    } catch {
      setNotice(NETWORK_MESSAGE);
    } finally {
      setPending(null);
    }
  }

  return (
    <main className="min-h-screen bg-green-deep flex items-center justify-center px-4">
      <div className="bg-cream dark:bg-green-water rounded-2xl p-8 w-full max-w-md space-y-4 shadow-xl">
        <h1 className="font-display text-3xl text-green-deep dark:text-cream text-center leading-tight">
          Members Sign In
        </h1>
        <p className="font-serif text-text-mid dark:text-cream/70 text-center text-sm">
          {emailSignInEnabled
            ? 'Use the provider you signed up with, or the email on your member account'
            : 'Use the same provider you signed up with'}
        </p>

        <div className="space-y-3 pt-2">
          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full bg-amber hover:bg-amber/90 text-white font-serif py-3 rounded-lg transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            Continue with Google
          </button>
          <button
            type="button"
            onClick={signInWithFacebook}
            className="w-full bg-facebook hover:bg-facebook/90 text-white font-serif py-3 rounded-lg transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            Continue with Facebook
          </button>
          {appleSignInEnabled && (
            <button
              type="button"
              onClick={signInWithApple}
              className="w-full bg-green-deep hover:bg-green-deep/90 dark:bg-white dark:text-green-deep text-white font-serif py-3 rounded-lg transition-all hover:scale-[1.02] active:scale-[0.98] border border-green-water dark:border-transparent"
            >
              Continue with Apple
            </button>
          )}
        </div>

        {emailSignInEnabled && (
          <form noValidate onSubmit={linkSent ? verifyEmailCode : requestEmailLink} className="space-y-3">
            <div className="flex items-center gap-3 pt-1">
              <div className="h-px flex-1 bg-green-deep/15 dark:bg-cream/20" />
              <span className="text-xs font-serif text-text-mid dark:text-cream/50">or</span>
              <div className="h-px flex-1 bg-green-deep/15 dark:bg-cream/20" />
            </div>
            <div>
              <label htmlFor="sign-in-email" className="block text-xs font-serif text-text-mid dark:text-cream/60 mb-1.5">
                Email
              </label>
              <input
                id="sign-in-email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setLinkSent(false);
                }}
                placeholder="you@example.com"
                className="w-full bg-white dark:bg-green-deep/60 rounded-xl px-4 py-2.5 font-serif text-text-dark dark:text-cream text-sm focus:outline-none focus:ring-2 focus:ring-amber/40"
              />
            </div>
            {linkSent && (
              <div>
                <label htmlFor="sign-in-code" className="block text-xs font-serif text-text-mid dark:text-cream/60 mb-1.5">
                  6-digit code
                </label>
                <input
                  id="sign-in-code"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full bg-white dark:bg-green-deep/60 rounded-xl px-4 py-2.5 font-serif text-text-dark dark:text-cream text-sm tracking-[0.3em] focus:outline-none focus:ring-2 focus:ring-amber/40"
                />
                <p className="text-text-mid dark:text-cream/60 text-xs font-serif pt-2">
                  Check your email and open the sign-in link in this browser. If the message includes a 6-digit code, enter it here.
                </p>
              </div>
            )}
            <button
              type="submit"
              disabled={pending !== null}
              className="w-full border border-green-deep/30 dark:border-cream/30 text-green-deep dark:text-cream font-serif py-3 rounded-lg transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 disabled:hover:scale-100"
            >
              {pending === 'send'
                ? 'Sending…'
                : pending === 'code'
                  ? 'Checking code…'
                  : linkSent
                    ? 'Sign in with code'
                    : 'Email me a sign-in link'}
            </button>
            <p className="text-text-mid dark:text-cream/50 text-xs text-center">
              For an existing member account. This does not create a membership.
            </p>
          </form>
        )}

        {notice && (
          <p role="alert" className="font-serif text-sm text-center text-red-700 dark:text-red-300">
            {notice}
          </p>
        )}

        <div className="pt-2 text-center">
          <p className="text-text-mid dark:text-cream/50 text-sm">
            Not a member yet?{' '}
            <a
              href="https://www.zeffy.com/embed/ticketing/bayou-family-fishing-memberships"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber hover:text-amber/80 underline transition-colors"
            >
              Join Bayou Charity →
            </a>
          </p>
        </div>

        <p className="text-text-mid dark:text-cream/50 text-xs text-center pt-2">
          {emailSignInEnabled
            ? 'Email sign-in works only for an address that already has a member account. Otherwise use the same provider you used when you joined.'
            : 'Sign in with the same provider you used when you joined Bayou Charity.'}
        </p>
      </div>
    </main>
  );
}
