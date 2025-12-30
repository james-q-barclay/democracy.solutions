import { test, expect } from '@playwright/test';

test.describe('Admin Pages', () => {
  test('should require authentication for admin dashboard', async ({ page }) => {
    await page.goto('/admin');

    await page.waitForLoadState('networkidle');

    // Should redirect to login or show unauthorized
    const url = page.url();
    const content = await page.content();

    const isProtected =
      url.includes('/login') ||
      content.includes('Unauthorized') ||
      content.includes('login') ||
      content.includes('401');

    expect(isProtected).toBeTruthy();
  });

  test('should require authentication for meetings management', async ({ page }) => {
    await page.goto('/admin/meetings');

    await page.waitForLoadState('networkidle');

    const url = page.url();
    const content = await page.content();

    const isProtected =
      url.includes('/login') ||
      content.includes('Unauthorized') ||
      content.includes('login');

    expect(isProtected).toBeTruthy();
  });
});

test.describe('Navigation', () => {
  test('should have working navigation links on home page', async ({ page }) => {
    await page.goto('/');

    // Check that navigation links are present
    const navLinks = page.locator('nav a, header a');
    const linkCount = await navLinks.count();

    expect(linkCount).toBeGreaterThan(0);
  });

  test('should navigate between pages without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await page.goto('/login');
    await page.goto('/');

    // Should navigate without JavaScript errors
    expect(errors.length).toBe(0);
  });
});
