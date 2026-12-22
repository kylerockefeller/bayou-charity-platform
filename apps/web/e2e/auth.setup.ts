import { test as setup } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { authCookies, signInForE2E } from './target';

// Signs in the staging E2E admin WITHOUT touching the OAuth UI.
//
// The staging sign-in page offers Google, Facebook, and email. Apple stays
// hidden unless NEXT_PUBLIC_APPLE_SIGN_IN is true. Those providers block
// automation, and the email link is not used here. Supabase still accepts the
// email/password grant for the dedicated staging test admin
// (staging-pin-test-admin@bayoucharity.test). That account is an approved
// admin, which the member pages and the gallery approve path both require.
// Credentials come only from E2E_EMAIL / E2E_PASSWORD.
//
// How: POST the password grant → get a session → write it into the browser as
// the same cookie @supabase/ssr would have written (`sb-<ref>-auth-token`,
// `base64-` prefixed JSON, chunked at ~3180 chars). The app's middleware then
// sees a normal logged-in member. Project URL, anon key, and cookie name come
// from e2e/target.ts so this file is not pinned to a hardcoded project.

setup('authenticate member', async () => {
  const { target, rawSession } = await signInForE2E();
  const cookies = authCookies(rawSession, target);
  const statePath = path.join(__dirname, '.auth', 'member.json');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, JSON.stringify({ cookies, origins: [] }, null, 2));
});
