import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CALLBACK_ERROR_MESSAGE,
  CODE_EXPIRED_MESSAGE,
  CODE_FORMAT_MESSAGE,
  CODE_MISMATCH_MESSAGE,
  EMAIL_FORMAT_MESSAGE,
  EMAIL_SIGN_IN_CALLBACK_PATH,
  EMAIL_UNAVAILABLE_MESSAGE,
  GENERIC_SEND_MESSAGE,
  NOT_A_MEMBER_MESSAGE,
  RATE_LIMIT_MESSAGE,
  emailCodeErrorMessage,
  emailRequestErrorMessage,
  emailSignInOptions,
  isEmailSignInHost,
  normalizeEmailCode,
  normalizeSignInEmail,
} from './email-sign-in.ts';

test('email sign-in is the staging host and local dev only', () => {
  assert.equal(isEmailSignInHost('bayou-charity-web-staging.bayoucharity.workers.dev'), true);
  assert.equal(isEmailSignInHost('bayou-charity-web-staging.bayoucharity.workers.dev:443'), true);
  assert.equal(isEmailSignInHost('localhost'), true);
  assert.equal(isEmailSignInHost('localhost:3000'), true);
  assert.equal(isEmailSignInHost('127.0.0.1:3000'), true);
  assert.equal(isEmailSignInHost('[::1]:3000'), true);
  assert.equal(isEmailSignInHost('bayoucharity.org'), false);
  assert.equal(isEmailSignInHost('www.bayoucharity.org'), false);
  assert.equal(isEmailSignInHost('bayou-charity-web.bayoucharity.workers.dev'), false);
  assert.equal(isEmailSignInHost(''), false);
  assert.equal(isEmailSignInHost(null), false);
});

test('the email request never asks Auth to create a user', () => {
  const options = emailSignInOptions('https://bayou-charity-web-staging.bayoucharity.workers.dev');
  assert.equal(options.shouldCreateUser, false);
  assert.equal(
    options.emailRedirectTo,
    `https://bayou-charity-web-staging.bayoucharity.workers.dev${EMAIL_SIGN_IN_CALLBACK_PATH}`,
  );
  assert.throws(() => emailSignInOptions('javascript:alert(1)'));
  assert.throws(() => emailSignInOptions('https://bayoucharity.org/sign-in'));
});

test('email and code values are normalized before they are sent', () => {
  assert.equal(normalizeSignInEmail('  Member@BayouCharity.org '), 'member@bayoucharity.org');
  assert.equal(normalizeSignInEmail('not-an-email'), null);
  assert.equal(normalizeSignInEmail(''), null);
  assert.equal(normalizeSignInEmail('a@b'), null);
  assert.equal(normalizeEmailCode(' 123 456 '), '123456');
  assert.equal(normalizeEmailCode('12345'), null);
  assert.equal(normalizeEmailCode('1234567'), null);
  assert.equal(normalizeEmailCode('12ab56'), null);
  assert.equal(CODE_FORMAT_MESSAGE.length > 0, true);
  assert.equal(CALLBACK_ERROR_MESSAGE.length > 0, true);
});

test('request errors say when the address is not a member or mail cannot be sent', () => {
  assert.equal(
    emailRequestErrorMessage({ code: 'otp_disabled', message: 'Signups not allowed for otp' }),
    NOT_A_MEMBER_MESSAGE,
  );
  assert.equal(emailRequestErrorMessage({ code: 'user_not_found' }), NOT_A_MEMBER_MESSAGE);
  assert.equal(emailRequestErrorMessage({ code: 'signup_disabled' }), NOT_A_MEMBER_MESSAGE);
  assert.equal(
    emailRequestErrorMessage({ code: 'otp_disabled', message: 'Sign in with OTPs is disabled' }),
    EMAIL_UNAVAILABLE_MESSAGE,
  );
  assert.equal(
    emailRequestErrorMessage({ code: 'email_address_not_authorized' }),
    EMAIL_UNAVAILABLE_MESSAGE,
  );
  assert.equal(
    emailRequestErrorMessage({ message: 'Error sending magic link email' }),
    EMAIL_UNAVAILABLE_MESSAGE,
  );
  assert.equal(emailRequestErrorMessage({ code: 'unexpected_failure' }), EMAIL_UNAVAILABLE_MESSAGE);
  assert.equal(emailRequestErrorMessage({ code: 'email_provider_disabled' }), EMAIL_UNAVAILABLE_MESSAGE);
  assert.equal(emailRequestErrorMessage({ code: 'over_email_send_rate_limit' }), RATE_LIMIT_MESSAGE);
  assert.equal(emailRequestErrorMessage({ status: 429 }), RATE_LIMIT_MESSAGE);
  assert.equal(emailRequestErrorMessage({ code: 'validation_failed' }), EMAIL_FORMAT_MESSAGE);
  assert.equal(emailRequestErrorMessage({ code: 'email_address_invalid' }), EMAIL_FORMAT_MESSAGE);
  assert.equal(emailRequestErrorMessage({ code: 'bad_json' }), GENERIC_SEND_MESSAGE);
});

test('code errors distinguish an expired code from a mismatch', () => {
  assert.equal(emailCodeErrorMessage({ code: 'otp_expired' }), CODE_EXPIRED_MESSAGE);
  assert.equal(emailCodeErrorMessage({ message: 'Token has expired or is invalid' }), CODE_EXPIRED_MESSAGE);
  assert.equal(emailCodeErrorMessage({ code: 'otp_disabled' }), NOT_A_MEMBER_MESSAGE);
  assert.equal(emailCodeErrorMessage({ status: 429 }), RATE_LIMIT_MESSAGE);
  assert.equal(emailCodeErrorMessage({ code: 'invalid_credentials' }), CODE_MISMATCH_MESSAGE);
});
