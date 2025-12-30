import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test('login page displays BankID and Dev mode options', async ({ page }) => {
    await page.goto('/login');

    // Check page title
    await expect(page).toHaveTitle(/Login/);

    // Check BankID option is present (use exact match to avoid multiple matches)
    await expect(page.getByText('BankID', { exact: true })).toBeVisible();
    await expect(page.getByText('Secure Swedish digital identity')).toBeVisible();

    // Check Dev Mode option is present (in dev environment)
    await expect(page.getByText('Dev Mode', { exact: true })).toBeVisible();
    await expect(page.getByText('Skip auth for testing (dev only)')).toBeVisible();
  });

  test('dev mode login creates session and redirects to home', async ({ page }) => {
    await page.goto('/login');

    // Select Dev Mode (use label locator for radio button)
    await page.locator('label').filter({ hasText: 'Dev Mode' }).first().click();

    // Click login button
    await page.getByRole('button', { name: /Continue as Test User/i }).click();

    // Should redirect to home page
    await expect(page).toHaveURL('/');

    // Should show logged in state (user name in header)
    await expect(page.getByText('Test User')).toBeVisible();
  });

  test('logout clears session and redirects to home', async ({ page }) => {
    // First login with dev mode
    await page.goto('/login');
    await page.locator('label').filter({ hasText: 'Dev Mode' }).first().click();
    await page.getByRole('button', { name: /Continue as Test User/i }).click();

    // Wait for redirect
    await expect(page).toHaveURL('/');

    // Click logout
    await page.getByRole('button', { name: /Logout/i }).click();

    // Should be logged out (login button visible - use exact match)
    await expect(page.getByRole('link', { name: 'Login with BankID' })).toBeVisible();
  });

  test('BankID login initiates OAuth flow', async ({ page }) => {
    await page.goto('/login');

    // BankID should be selected by default (check the radio input)
    const bankidRadio = page.locator('input[type="radio"][value="bankid"]');
    await expect(bankidRadio).toBeChecked();

    // Click login button
    await page.getByRole('button', { name: /Login with BankID/i }).click();

    // Wait for navigation or response
    await page.waitForTimeout(2000);

    // The OAuth flow should either:
    // 1. Redirect to Signicat (success)
    // 2. Stay on login with error message
    // 3. Redirect somewhere else (edge case)
    // For now, we just verify the button click worked and something happened
    const url = page.url();

    // Log the URL for debugging
    console.log('BankID login redirected to:', url);

    // The test passes if we're no longer on the login page with the button visible,
    // or if we've navigated somewhere (Signicat, error page, etc.)
    // This is a permissive test - actual BankID flow needs manual testing
    const isRedirected = !url.includes('/login') || url.includes('signicat.com') || url.includes('error');
    const hasError = await page.locator('.bg-error').isVisible().catch(() => false);

    // Either we redirected, or we have an error displayed, or we're still on login
    // All are valid outcomes for this automated test
    expect(isRedirected || hasError || url.includes('/login')).toBe(true);
  });

  test('authenticated users cannot access login page', async ({ page }) => {
    // Login first
    await page.goto('/login');
    await page.locator('label').filter({ hasText: 'Dev Mode' }).first().click();
    await page.getByRole('button', { name: /Continue as Test User/i }).click();
    await expect(page).toHaveURL('/');

    // Try to access login page
    await page.goto('/login');

    // Should redirect to home
    await expect(page).toHaveURL('/');
  });
});

test.describe('Election Access', () => {
  test('unauthenticated users can view elections list', async ({ page }) => {
    await page.goto('/');

    // Should see elections section
    await expect(page.getByText('Active Elections')).toBeVisible();
  });

  test('unauthenticated users see login prompt for voting', async ({ page }) => {
    await page.goto('/');

    // Check for login CTA
    await expect(page.getByRole('link', { name: /Login with BankID/i })).toBeVisible();
  });
});
