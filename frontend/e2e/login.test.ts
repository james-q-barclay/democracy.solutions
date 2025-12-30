import { test, expect } from '@playwright/test';

test.describe('Login Page', () => {
  test('displays the login card', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible();
    await expect(page.getByText('Login to participate in elections')).toBeVisible();
  });

  test('shows BankID option by default', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByText('BankID', { exact: true })).toBeVisible();
    await expect(page.getByText('Secure Swedish digital identity')).toBeVisible();
  });

  test('shows dev mode option in development', async ({ page }) => {
    await page.goto('/login');

    // Dev mode should be visible in local development
    await expect(page.getByText('Dev Mode', { exact: true })).toBeVisible();
    await expect(page.getByText('Skip auth for testing (dev only)')).toBeVisible();
  });

  test('shows dev mode warning', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByText(/Dev mode enabled/)).toBeVisible();
  });

  test('login button text changes based on selection', async ({ page }) => {
    await page.goto('/login');

    // Default is BankID
    await expect(page.getByRole('button', { name: /Login with BankID/i })).toBeVisible();

    // Select Dev Mode
    await page.locator('label').filter({ hasText: 'Dev Mode' }).first().click();
    await expect(page.getByRole('button', { name: /Continue as Test User/i })).toBeVisible();
  });

  test('has correct page title', async ({ page }) => {
    await page.goto('/login');

    await expect(page).toHaveTitle(/Login/);
  });

  test('dev mode login redirects to home', async ({ page }) => {
    await page.goto('/login');

    // Select dev mode
    await page.locator('label').filter({ hasText: 'Dev Mode' }).first().click();

    // Submit the form
    await page.getByRole('button', { name: /Continue as Test User/i }).click();

    // Should redirect to home page
    await expect(page).toHaveURL('/');
  });
});
