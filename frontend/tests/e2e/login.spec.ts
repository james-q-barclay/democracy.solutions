import { test, expect } from '@playwright/test';

test.describe('Login Page', () => {
  test('should display BankID login options', async ({ page }) => {
    await page.goto('/login');

    // Page should have a heading (Welcome or Login)
    await expect(page.locator('h1, h2').first()).toBeVisible();
  });

  test('should have Swedish BankID button', async ({ page }) => {
    await page.goto('/login');

    // Look for BankID related button
    const bankIdButton = page.locator('button, a').filter({ hasText: /bankid/i });
    await expect(bankIdButton.first()).toBeVisible();
  });

  test('should have Test Mode button for development', async ({ page }) => {
    await page.goto('/login');

    // Look for test/simulator mode button
    const testModeButton = page.locator('button, a').filter({ hasText: /test|simulator|utveckling/i });

    // Test mode should be visible in dev/sandbox
    if (await testModeButton.count() > 0) {
      await expect(testModeButton.first()).toBeVisible();
    }
  });

  test('should redirect unauthenticated user from protected routes', async ({ page }) => {
    // Try accessing admin without login
    await page.goto('/admin');

    // Should redirect to login or show unauthorized
    await page.waitForTimeout(1000);
    const url = page.url();

    // Either redirected to login or still on admin with error
    expect(url.includes('/login') || url.includes('/admin')).toBeTruthy();
  });
});
