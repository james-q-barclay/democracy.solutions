import { test, expect } from '@playwright/test';

test.describe('Home Page', () => {
  test('should display Democracy Solutions heading', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('h1')).toContainText('Democracy Solutions');
  });

  test('should show login button when not authenticated', async ({ page }) => {
    await page.goto('/');

    const loginButton = page.locator('a[href="/login"]').first();
    await expect(loginButton).toBeVisible();
  });

  test('should display active meetings section', async ({ page }) => {
    await page.goto('/');

    // Wait for page to load
    await page.waitForLoadState('networkidle');

    // Check for meetings or elections section
    const hasContent = await page.locator('section').count();
    expect(hasContent).toBeGreaterThan(0);
  });

  test('should navigate to login page when clicking login button', async ({ page }) => {
    await page.goto('/');

    await page.click('a[href="/login"]');
    await expect(page).toHaveURL('/login');
  });
});
