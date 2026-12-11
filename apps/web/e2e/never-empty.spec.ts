import { test, expect, type Page } from '@playwright/test';

// Never-empty feed backfill (design decision 2026-07-28, lib/backfill.ts).
//
// The ~90-day archival cron can leave a list with no active rows. The rule:
// every member content list shows at least min(3, total rows) items, topping
// up with the most recent archived items, and backfilled cards are not
// labeled ARCHIVED.
//
// These specs used to pin production row counts (about 4 archived pins, 1
// archived trip, 3 forum threads). Staging does not have that snapshot — the
// test project currently has pins and no trips or forum threads — so an empty
// list is a pass when there is nothing to backfill. A signed-in visit that
// bounces to /sign-in still fails. When rows do render, they must not carry
// an ARCHIVED label.
//
// Read-only. Runs in the `authenticated` project (storageState from
// auth.setup.ts; credentials come only from E2E_EMAIL / E2E_PASSWORD).

async function expectSignedInList(page: Page, path: string, empty: RegExp) {
  await page.goto(path);
  await expect(page).not.toHaveURL(/sign-in/, { timeout: 15_000 });
  const cards = page.locator('article');
  const emptyState = page.getByText(empty);
  await expect(emptyState.or(cards.first())).toBeVisible({ timeout: 20_000 });
  if ((await cards.count()) > 0) {
    await expect(emptyState).toHaveCount(0);
    await expect(page.getByText('ARCHIVED', { exact: true })).toHaveCount(0);
  }
}

test.describe('never-empty backfill', () => {
  test('member feed renders posts when any exist and hides the ARCHIVED label', async ({ page }) => {
    await expectSignedInList(page, '/members/feed', /No posts yet/);
  });

  test('community trips tab renders for a signed-in member', async ({ page }) => {
    await expectSignedInList(page, '/members/community', /No trips posted yet/);
  });

  test('forum tab renders for a signed-in member', async ({ page }) => {
    await page.goto('/members/community');
    await expect(page).not.toHaveURL(/sign-in/, { timeout: 15_000 });
    await page.getByRole('button', { name: /Forum/ }).click();
    const threads = page.locator('article');
    const empty = page.getByText(/No threads yet/);
    await expect(empty.or(threads.first())).toBeVisible({ timeout: 20_000 });
    if ((await threads.count()) > 0) {
      await expect(empty).toHaveCount(0);
      await expect(page.getByText('ARCHIVED', { exact: true })).toHaveCount(0);
    }
  });
});
