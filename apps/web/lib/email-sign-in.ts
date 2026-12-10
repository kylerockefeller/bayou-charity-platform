import { isExactStagingHost } from './staging-host.ts';

// A new auth user gets a profiles row from handle_new_user and can open the
// members area. Refusing create_user keeps this form from making a membership
// for an address that is not already an auth user.
export const EMAIL_SIGN_IN_CALLBACK_PATH = '/auth/callback';

export const EMAIL_FORMAT_MESSAGE = 'Enter the email address on your member account.';
export const NOT_A_MEMBER_MESSAGE =
  'No member account uses that email. Sign in with Google or Facebook, or join Bayou Charity.';
export const EMAIL_UNAVAILABLE_MESSAGE =
  "We couldn't send the sign-in email. Email sending is unavailable right now. Continue with Google or Facebook, or try again later.";
export const RATE_LIMIT_MESSAGE =
  'Too many sign-in emails were requested. Wait a few minutes and try again.';
export const GENERIC_SEND_MESSAGE =
  "We couldn't send the sign-in email. Try again, or continue with Google or Facebook.";
export const NETWORK_MESSAGE =
  "We couldn't reach the sign-in service. Check your connection and try again.";
export const CODE_FORMAT_MESSAGE = 'Enter the 6-digit code from the email.';
export const CODE_MISMATCH_MESSAGE = "That code doesn't match. Check the email and try again.";
export const CODE_EXPIRED_MESSAGE = 'That code has expired. Request a new email.';
export const CALLBACK_ERROR_MESSAGE =
  "Sign-in didn't finish. Request a new email, or continue with Google or Facebook.";

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

function hostname(host: string): string {
  const first = host.split(',')[0].trim().toLowerCase();
  if (first.startsWith('[')) {
    const end = first.indexOf(']');
    return end === -1 ? first : first.slice(1, end);
  }
  return first.split(':')[0];
}

/** Staging worker, plus local dev. Production hosts stay on Google and Facebook. */
export function isEmailSignInHost(host: string | null | undefined): boolean {
  if (!host?.trim()) return false;
  if (LOCAL_HOSTS.has(hostname(host))) return true;
  return isExactStagingHost(host);
}

export function emailSignInOptions(origin: string): {
  shouldCreateUser: false;
  emailRedirectTo: string;
} {
  if (!/^https?:\/\/[^/?#]+$/i.test(origin)) {
    throw new Error('Sign-in redirect origin is not a valid URL.');
  }
  return {
    shouldCreateUser: false,
    emailRedirectTo: `${origin}${EMAIL_SIGN_IN_CALLBACK_PATH}`,
  };
}

export function normalizeSignInEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  if (email.length < 3 || email.length > 320) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

export function normalizeEmailCode(value: string): string | null {
  const code = value.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(code)) return null;
  return code;
}

export type AuthFailure = {
  code?: string | null;
  message?: string | null;
  status?: number | null;
};

function detail(error: AuthFailure): { code: string; message: string } {
  return {
    code: (error.code ?? '').trim().toLowerCase(),
    message: (error.message ?? '').trim().toLowerCase(),
  };
}

export function emailRequestErrorMessage(error: AuthFailure): string {
  const { code, message } = detail(error);
  if (
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    error.status === 429
  ) {
    return RATE_LIMIT_MESSAGE;
  }
  if (
    code === 'email_address_not_authorized' ||
    code === 'email_provider_disabled' ||
    code === 'hook_timeout' ||
    code === 'hook_timeout_after_retry' ||
    code === 'unexpected_failure' ||
    message.includes('error sending') ||
    message.includes('email address not authorized')
  ) {
    return EMAIL_UNAVAILABLE_MESSAGE;
  }
  if (code === 'otp_disabled' && message.includes('disabled') && !message.includes('signup')) {
    return EMAIL_UNAVAILABLE_MESSAGE;
  }
  if (
    code === 'otp_disabled' ||
    code === 'signup_disabled' ||
    code === 'user_not_found' ||
    message.includes('signups not allowed')
  ) {
    return NOT_A_MEMBER_MESSAGE;
  }
  if (code === 'validation_failed' || code === 'email_address_invalid') {
    return EMAIL_FORMAT_MESSAGE;
  }
  return GENERIC_SEND_MESSAGE;
}

export function emailCodeErrorMessage(error: AuthFailure): string {
  const { code, message } = detail(error);
  if (code === 'otp_expired' || message.includes('expired')) return CODE_EXPIRED_MESSAGE;
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit' || error.status === 429) {
    return RATE_LIMIT_MESSAGE;
  }
  if (code === 'otp_disabled' || code === 'signup_disabled' || code === 'user_not_found') {
    return NOT_A_MEMBER_MESSAGE;
  }
  return CODE_MISMATCH_MESSAGE;
}
