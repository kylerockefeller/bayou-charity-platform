import { defineConfig } from '@playwright/test';
import { resolveE2ETarget } from './e2e/target';

// Customer-path E2E (STOP 19). Staging only.
//
// Default target is the staging Worker and the bayou-charity-test Supabase
// project. resolveE2ETarget() refuses bayoucharity.org and the production
// Supabase project, so a stale E2E_BASE_URL cannot point this suite at live
// data. The gallery round-trip is the only write, and it cleans up after
// itself on the test project.
//
// Auth: the staging sign-in page offers Google, Facebook, and email. Apple
// stays hidden unless NEXT_PUBLIC_APPLE_SIGN_IN is true. OAuth and the email
// link can't be automated, so auth.setup.ts signs in the staging test admin
// via the Supabase password grant and injects the session cookie. Credentials
// come from E2E_EMAIL / E2E_PASSWORD and must never be committed.
const target = resolveE2ETarget();

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: target.baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'authenticated',
      testMatch: /(upload|gallery-roundtrip|never-empty)\.spec\.ts/,
      dependencies: ['setup'],
      use: { storageState: 'e2e/.auth/member.json' },
    },
    {
      name: 'public',
      testMatch: /(donate|public-smoke)\.spec\.ts/,
    },
  ],
});
