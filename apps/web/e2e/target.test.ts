import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { isExactStagingHost } from '../lib/staging-host.ts';
import {
  STAGING_BASE_URL,
  STAGING_SUPABASE_ANON_KEY,
  STAGING_SUPABASE_URL,
  assertAnonKey,
  authCookies,
  formatPasswordGrantError,
  requireE2ECredentials,
  resolveE2ETarget,
} from './target.ts';

const stagingEnv = {
  E2E_EMAIL: 'staging-pin-test-admin@bayoucharity.test',
  E2E_PASSWORD: 'example-password-value',
};

test('defaults target the staging Worker and the test Supabase project', () => {
  const target = resolveE2ETarget({});
  assert.equal(target.baseURL, STAGING_BASE_URL);
  assert.equal(target.supabaseURL, STAGING_SUPABASE_URL);
  assert.equal(target.projectRef, 'sycwrikoirwwqnqtznru');
  assert.equal(target.supabaseAnonKey, STAGING_SUPABASE_ANON_KEY);
  assert.equal(isExactStagingHost(new URL(target.baseURL).host), true);
});

test('the default anon key and URL are the staging values committed in wrangler.jsonc', () => {
  const wrangler = fs.readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  const stagingBlock = wrangler.slice(wrangler.indexOf('"staging"'));
  assert.ok(stagingBlock.includes(STAGING_SUPABASE_URL));
  assert.ok(stagingBlock.includes(STAGING_SUPABASE_ANON_KEY));
  assert.equal(stagingBlock.includes('osiramhnynhwmlfyuqcp'), false);
});

test('empty env overrides fall back to staging defaults', () => {
  const target = resolveE2ETarget({
    E2E_BASE_URL: '   ',
    E2E_SUPABASE_URL: '',
    E2E_SUPABASE_ANON_KEY: '',
  });
  assert.equal(target.baseURL, STAGING_BASE_URL);
  assert.equal(target.projectRef, 'sycwrikoirwwqnqtznru');
});

test('localhost is allowed and does not mark the session cookie Secure', () => {
  const target = resolveE2ETarget({ E2E_BASE_URL: 'http://localhost:3000/' });
  assert.equal(target.baseURL, 'http://localhost:3000');
  const cookies = authCookies({ access_token: 'token' }, target, 1_700_000_000);
  assert.equal(cookies.length, 1);
  assert.equal(cookies[0].name, 'sb-sycwrikoirwwqnqtznru-auth-token');
  assert.equal(cookies[0].secure, false);
  assert.equal(cookies[0].domain, 'localhost');
  assert.equal(cookies[0].expires, 1_700_003_600);
});

test('a long session is split into the supabase cookie chunks', () => {
  const target = resolveE2ETarget({});
  const cookies = authCookies({ access_token: 'x'.repeat(8_000) }, target, 10);
  assert.ok(cookies.length > 1);
  assert.equal(cookies[0].name, 'sb-sycwrikoirwwqnqtznru-auth-token.0');
  assert.equal(cookies[1].name, 'sb-sycwrikoirwwqnqtznru-auth-token.1');
  assert.equal(cookies.every((cookie) => cookie.secure), true);
});

test('production web and supabase hosts are refused', () => {
  const refused = [
    { E2E_BASE_URL: 'https://bayoucharity.org' },
    { E2E_BASE_URL: 'https://www.bayoucharity.org/members' },
    { E2E_BASE_URL: 'https://bayou-charity-web.bayoucharity.workers.dev' },
    { E2E_SUPABASE_URL: 'https://osiramhnynhwmlfyuqcp.supabase.co' },
    { E2E_SUPABASE_URL: 'https://evil.example/auth' },
    { E2E_BASE_URL: 'http://bayou-charity-web-staging.bayoucharity.workers.dev' },
  ];
  for (const env of refused) {
    assert.throws(() => resolveE2ETarget(env), /staging-only|not allowed|must be https|supabase\.co/);
  }
});

test('anon key guard rejects secret and service-role keys', () => {
  assert.doesNotThrow(() => assertAnonKey(STAGING_SUPABASE_ANON_KEY));
  assert.doesNotThrow(() => assertAnonKey('sb_publishable_example'));
  assert.throws(() => assertAnonKey('sb_secret_example'), /not a secret key/);
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const service = Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url');
  assert.throws(() => assertAnonKey(`${header}.${service}.sig`), /service_role/);
});

test('missing credentials name the staging admin and do not echo a password', () => {
  assert.throws(() => requireE2ECredentials({}), /staging-pin-test-admin@bayoucharity\.test/);
  assert.throws(() => requireE2ECredentials({ E2E_EMAIL: 'a@b.c', E2E_PASSWORD: '' }), /E2E_PASSWORD/);
});

test('password-grant errors include the status, code, and host, and scrub the password', () => {
  const target = resolveE2ETarget({});
  const password = 'example-password-value';
  const message = formatPasswordGrantError(
    400,
    JSON.stringify({
      code: 400,
      error_code: 'invalid_credentials',
      msg: `Invalid login credentials ${password}`,
    }),
    target,
    { email: stagingEnv.E2E_EMAIL, password },
  );
  assert.match(message, /400 invalid_credentials: Invalid login credentials/);
  assert.match(message, /sycwrikoirwwqnqtznru\.supabase\.co/);
  assert.match(message, /staging-pin-test-admin@bayoucharity\.test/);
  assert.equal(message.includes(password), false);
  assert.match(message, /\[redacted\]/);
});
