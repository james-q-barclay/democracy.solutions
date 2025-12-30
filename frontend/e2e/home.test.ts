import { test, expect } from '@playwright/test';

test.describe('Home Page', () => {
  test('displays the main heading', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Democracy Solutions' })).toBeVisible();
  });

  test('shows login button when not authenticated', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('link', { name: /Login with BankID/i })).toBeVisible();
  });

  test('displays elections section heading', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Active Elections' })).toBeVisible();
  });

  test('login button navigates to login page', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('link', { name: /Login with BankID/i }).click();

    await expect(page).toHaveURL('/login');
  });

  test('has correct page title', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/Democracy Solutions/);
  });
});
