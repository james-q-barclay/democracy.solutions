import { test } from '@playwright/test';

test.describe('UI Screenshots for Review', () => {
  test('capture home page', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: 'test-results/screenshots/home.png', fullPage: true });
  });

  test('capture login page', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: 'test-results/screenshots/login.png', fullPage: true });
  });

  test('capture meeting page', async ({ page }) => {
    await page.goto('/meeting/cccccccc-cccc-cccc-cccc-cccccccccccc');
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: 'test-results/screenshots/meeting.png', fullPage: true });
  });

  test('capture admin page (unauthenticated)', async ({ page }) => {
    await page.goto('/admin');
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: 'test-results/screenshots/admin.png', fullPage: true });
  });
});
