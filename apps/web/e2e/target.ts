// Staging-only target for the customer-path Playwright suite.
//
// The browser target and the Supabase project are configurable through env so
// CI is not stuck on a URL baked into the spec. Defaults match the staging
// Worker and the public anon key in wrangler.jsonc (`env.staging`). Production
// (bayoucharity.org and project osiramhnynhwmlfyuqcp) is refused: this suite
// signs in and the gallery round-trip writes storage objects.
//
// Credentials are never read from this file. E2E_EMAIL / E2E_PASSWORD come
// from the environment (GitHub Actions secrets in CI).

export const STAGING_BASE_URL = 'https://bayou-charity-web-staging.bayoucharity.workers.dev';
export const STAGING_SUPABASE_URL = 'https://sycwrikoirwwqnqtznru.supabase.co';
// Public anon key for the test project. Same value as
// wrangler.jsonc env.staging.vars.NEXT_PUBLIC_SUPABASE_ANON_KEY.
// Override with E2E_SUPABASE_ANON_KEY when that key is rotated.
export const STAGING_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN5Y3dyaWtvaXJ3d3FucXR6bnJ1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ4Nzk1NzksImV4cCI6MjExMDQ1NTU3OX0.rCbNtlvXaYbEo5EfqRbjs9yvu_Fjq85PbVsFPvM7rCw';

const PRODUCTION_SUPABASE_REF = 'osiramhnynhwmlfyuqcp';
const STAGING_TEST_ADMIN = 'staging-pin-test-admin@bayoucharity.test';
const COOKIE_CHUNK_SIZE = 3180;

const ALLOWED_BASE_HOSTS = new Set([
  'bayou-charity-web-staging.bayoucharity.workers.dev',
  'localhost',
  '127.0.0.1',
]);

export type E2EEnv = Record<string, string | undefined>;

export type E2ETarget = {
  baseURL: string;
  supabaseURL: string;
  supabaseAnonKey: string;
  projectRef: string;
};

export type E2ESession = {
  access_token: string;
  user: { id: string };
};

type PasswordGrantSecrets = {
  email?: string;
  password?: string;
};

function fromEnv(env: E2EEnv, name: string, fallback: string): string {
  const value = env[name];
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function parseUrl(value: string, label: string): URL {
  try {
    return new URL(value);
  } catch {
    throw new Error(`${label} is not a valid URL (${value}).`);
  }
}

export function assertAnonKey(key: string): void {
  if (key.startsWith('sb_secret_') || key.startsWith('sb_service_')) {
    throw new Error('E2E_SUPABASE_ANON_KEY must be the anon or publishable key, not a secret key.');
  }
  if (!key.startsWith('eyJ')) return;

  const payload = key.split('.')[1];
  if (!payload) {
    throw new Error('E2E_SUPABASE_ANON_KEY is not a usable anon key.');
  }
  let role = '';
  try {
    const json = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { role?: unknown };
    role = typeof json.role === 'string' ? json.role : '';
  } catch {
    throw new Error('E2E_SUPABASE_ANON_KEY could not be read as an anon JWT.');
  }
  if (role && role !== 'anon') {
    throw new Error(`E2E_SUPABASE_ANON_KEY is a ${role} key. Use the anon or publishable key.`);
  }
}

export function resolveE2ETarget(env: E2EEnv = process.env): E2ETarget {
  const baseURL = fromEnv(env, 'E2E_BASE_URL', STAGING_BASE_URL).replace(/\/$/, '');
  const supabaseURL = fromEnv(env, 'E2E_SUPABASE_URL', STAGING_SUPABASE_URL).replace(/\/$/, '');
  const supabaseAnonKey = fromEnv(env, 'E2E_SUPABASE_ANON_KEY', STAGING_SUPABASE_ANON_KEY);
  const base = parseUrl(baseURL, 'E2E_BASE_URL');
  const supabase = parseUrl(supabaseURL, 'E2E_SUPABASE_URL');
  const webHost = base.hostname.toLowerCase();
  const supabaseHost = supabase.hostname.toLowerCase();

  if (supabase.protocol !== 'https:' || !supabaseHost.endsWith('.supabase.co')) {
    throw new Error(
      `E2E_SUPABASE_URL must be an https://<project-ref>.supabase.co host. Got ${supabaseHost}.`,
    );
  }

  const projectRef = supabaseHost.slice(0, -'.supabase.co'.length);
  if (!projectRef || projectRef.includes('.')) {
    throw new Error(`E2E_SUPABASE_URL must be an https://<project-ref>.supabase.co host. Got ${supabaseHost}.`);
  }
  if (projectRef === PRODUCTION_SUPABASE_REF) {
    throw new Error(
      'E2E is staging-only and will not call the production Supabase project osiramhnynhwmlfyuqcp. ' +
        `Use ${STAGING_SUPABASE_URL}.`,
    );
  }

  const loopback = webHost === 'localhost' || webHost === '127.0.0.1';
  if (!ALLOWED_BASE_HOSTS.has(webHost)) {
    throw new Error(
      `E2E_BASE_URL host ${webHost} is not allowed. Use ${STAGING_BASE_URL} or http://localhost. ` +
        'These tests do not run against bayoucharity.org.',
    );
  }
  if (!loopback && base.protocol !== 'https:') {
    throw new Error(`E2E_BASE_URL must be https for ${webHost}.`);
  }

  assertAnonKey(supabaseAnonKey);
  return { baseURL, supabaseURL, supabaseAnonKey, projectRef };
}

export function requireE2ECredentials(env: E2EEnv = process.env): { email: string; password: string } {
  const email = typeof env.E2E_EMAIL === 'string' ? env.E2E_EMAIL.trim() : '';
  const password = typeof env.E2E_PASSWORD === 'string' ? env.E2E_PASSWORD : '';
  if (!email || !password) {
    throw new Error(
      'E2E_EMAIL and E2E_PASSWORD are required. Set them to the staging test admin ' +
        `${STAGING_TEST_ADMIN} on Supabase project sycwrikoirwwqnqtznru (GitHub Actions secrets in CI). ` +
        'Do not use a production member, and do not commit the password.',
    );
  }
  return { email, password };
}

function redact(text: string, secrets: string[]): string {
  let out = text;
  for (const secret of secrets) {
    if (secret.length < 6) continue;
    out = out.split(secret).join('[redacted]');
  }
  return out;
}

export function formatPasswordGrantError(
  status: number,
  body: string,
  target: E2ETarget,
  secrets: PasswordGrantSecrets = {},
): string {
  const safeBody = redact(body, [secrets.password ?? '', secrets.email ?? '']);
  let detail = '';
  try {
    const parsed = JSON.parse(safeBody) as {
      error_code?: unknown;
      error?: unknown;
      msg?: unknown;
      error_description?: unknown;
      message?: unknown;
    };
    const code = typeof parsed.error_code === 'string' ? parsed.error_code : typeof parsed.error === 'string' ? parsed.error : '';
    const msg =
      typeof parsed.msg === 'string'
        ? parsed.msg
        : typeof parsed.error_description === 'string'
          ? parsed.error_description
          : typeof parsed.message === 'string'
            ? parsed.message
            : '';
    detail = [code, msg].filter(Boolean).join(': ');
  } catch {
    detail = safeBody.replace(/\s+/g, ' ').slice(0, 180);
  }

  const host = new URL(target.supabaseURL).host;
  const invalid = status === 400 || detail.includes('invalid_credentials');
  const hint = invalid
    ? ` Set E2E_EMAIL and E2E_PASSWORD to the staging test admin ${STAGING_TEST_ADMIN} on project ${target.projectRef}. ` +
      'Production has no E2E user; credentials that signed in there will not work on this project. Do not commit the password.'
    : '';
  return `Password grant failed (${status}${detail ? ` ${detail}` : ''}) against ${host}.${hint}`;
}

function assertSession(value: unknown): E2ESession {
  if (!value || typeof value !== 'object') {
    throw new Error('Password grant returned a session without an access token.');
  }
  const session = value as { access_token?: unknown; user?: { id?: unknown } };
  if (typeof session.access_token !== 'string' || session.access_token.length === 0) {
    throw new Error('Password grant returned a session without an access token.');
  }
  if (!session.user || typeof session.user.id !== 'string' || session.user.id.length === 0) {
    throw new Error('Password grant returned a session without a user id.');
  }
  return { access_token: session.access_token, user: { id: session.user.id } };
}

export async function signInForE2E(env: E2EEnv = process.env): Promise<{ target: E2ETarget; session: E2ESession; rawSession: unknown }> {
  const target = resolveE2ETarget(env);
  const { email, password } = requireE2ECredentials(env);
  const res = await fetch(`${target.supabaseURL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: target.supabaseAnonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const body = await res.text();
  if (!res.ok) {
    throw new Error(formatPasswordGrantError(res.status, body, target, { email, password }));
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    throw new Error(`Password grant returned non-JSON from ${new URL(target.supabaseURL).host}.`);
  }
  return { target, session: assertSession(parsed), rawSession: parsed };
}

export function authCookies(session: unknown, target: E2ETarget, nowSeconds = Math.floor(Date.now() / 1000)) {
  const value = 'base64-' + Buffer.from(JSON.stringify(session)).toString('base64');
  const baseUrl = new URL(target.baseURL);
  const base = {
    domain: baseUrl.hostname,
    path: '/',
    httpOnly: false,
    secure: baseUrl.protocol === 'https:',
    sameSite: 'Lax' as const,
    expires: nowSeconds + 3600,
  };
  if (value.length <= COOKIE_CHUNK_SIZE) {
    return [{ name: `sb-${target.projectRef}-auth-token`, value, ...base }];
  }
  const chunks = Math.ceil(value.length / COOKIE_CHUNK_SIZE);
  return Array.from({ length: chunks }, (_, i) => ({
    name: `sb-${target.projectRef}-auth-token.${i}`,
    value: value.slice(i * COOKIE_CHUNK_SIZE, (i + 1) * COOKIE_CHUNK_SIZE),
    ...base,
  }));
}
