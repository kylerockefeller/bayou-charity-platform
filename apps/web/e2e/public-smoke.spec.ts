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
