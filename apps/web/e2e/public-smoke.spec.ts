import { test, expect } from '@playwright/test';

// Cheap tripwires for the public surface: home renders real content and the
// members area actually enforces auth. Not exhaustive — the deep assertions
// live in the per-path specs.

test('home page renders', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/bayou/i);
});

test('sign-in page offers the OAuth providers', async ({ page }) => {
  await page.goto('/sign-in');
  await expect(page.getByRole('button', { name: /continue with google/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /continue with facebook/i })).toBeVisible();
});

test('staging sign-in can request an email link without creating an account', async ({ page }) => {
  // Customer-path runs target the staging Worker unless E2E_BASE_URL says
  // otherwise. Localhost and that staging host are the hosts that show the form.
  const host = new URL(
    process.env.E2E_BASE_URL ?? 'https://bayou-charity-web-staging.bayoucharity.workers.dev',
  ).hostname;
  const enabled =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === 'bayou-charity-web-staging.bayoucharity.workers.dev';
  test.skip(!enabled, 'email sign-in is limited to the staging host');

  await page.goto('/sign-in');
  await expect(page.getByRole('button', { name: /continue with google/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /continue with facebook/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /continue with apple/i })).toHaveCount(0);
  await expect(page.getByLabel('Email')).toBeVisible();

  await page.getByLabel('Email').fill('not-an-email');
  await page.getByRole('button', { name: /email me a sign-in link/i }).click();
  const alert = page.locator('p[role="alert"]');
  await expect(alert).toHaveText(/enter the email address/i);
  await expect(page.getByLabel('6-digit code')).toHaveCount(0);

  const otpRequest = page.waitForRequest(
    (req) => req.url().includes('/auth/v1/otp') && req.method() === 'POST',
  );
  await page.getByLabel('Email').fill('no-such-member@bayoucharity.org');
  await page.getByRole('button', { name: /email me a sign-in link/i }).click();
  const request = await otpRequest;
  const payload = JSON.parse(request.postData() ?? '{}') as { create_user?: boolean; email?: string };
  expect(payload.create_user).toBe(false);
  expect(payload.email).toBe('no-such-member@bayoucharity.org');
  expect(decodeURIComponent(request.url())).toContain('/auth/callback');
  await expect(alert).toHaveText(/no member account uses that email/i, { timeout: 15_000 });
  await expect(page.getByLabel('6-digit code')).toHaveCount(0);
});

test('members area redirects anonymous visitors to sign-in', async ({ page }) => {
  await page.goto('/members/gallery');
  await expect(page).toHaveURL(/sign-in/);
});

test('gallery Fish Pics tab stays visible and asks signed-out visitors to sign in', async ({ page }) => {
  // The tab stays on the public gallery. Pin rows are members-only, so a
  // signed-out visitor sees the invitation instead of catch photos.
  await page.goto('/gallery');
  await page.locator('button:has-text("Fish Pics"), [role="tab"]:has-text("Fish Pics")').first().click();
  await expect(page.getByText('Sign in as a member to see Fish Pics.')).toBeVisible({ timeout: 15_000 });
});

// Cloudflare Web Analytics must never load on private, form or API-adjacent
// routes, whether or not a token is configured for this environment.
for (const path of ['/sign-in', '/data-deletion']) {
  test(`analytics beacon is absent on ${path}`, async ({ page }) => {
    const res = await page.goto(path);
    const html = (await res?.text()) ?? '';
    expect(html).not.toContain('cloudflareinsights');
  });
}
