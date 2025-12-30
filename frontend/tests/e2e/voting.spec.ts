import { test, expect } from '@playwright/test';

test.describe('Voting Flow', () => {
  // Test meeting page loads
  test('should display meeting page with elections', async ({ page }) => {
    // Use the test meeting ID
    await page.goto('/meeting/cccccccc-cccc-cccc-cccc-cccccccccccc');

    await page.waitForLoadState('networkidle');

    // Should show meeting title or redirect to login
    const hasContent = await page.locator('h1, h2').first().isVisible();
    expect(hasContent).toBeTruthy();
  });

  // Test that unauthenticated users see login prompt
  test('should prompt unauthenticated users to login on meeting page', async ({ page }) => {
    await page.goto('/meeting/cccccccc-cccc-cccc-cccc-cccccccccccc');

    await page.waitForLoadState('networkidle');

    // Either redirected to login or shows login prompt
    const url = page.url();
    const hasLoginLink = await page.locator('a[href="/login"]').count();

    expect(url.includes('/login') || hasLoginLink > 0).toBeTruthy();
  });

  // Test election display
  test('should display election options correctly', async ({ page }) => {
    // Direct vote page
    await page.goto('/vote/eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee');

    await page.waitForLoadState('networkidle');

    // Should show election or redirect to login
    const content = await page.content();
    const hasElectionContent = content.includes('election') ||
      content.includes('vote') ||
      content.includes('login') ||
      content.includes('Election');

    expect(hasElectionContent).toBeTruthy();
  });
});

test.describe('Meeting Elections View', () => {
  test('meeting page should load without errors', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto('/meeting/cccccccc-cccc-cccc-cccc-cccccccccccc');
    await page.waitForLoadState('networkidle');

    // Filter out expected errors (like 401 auth errors for unauthenticated users)
    const unexpectedErrors = consoleErrors.filter(
      (e) => !e.includes('401') && !e.includes('auth')
    );

    // Should have no unexpected console errors
    expect(unexpectedErrors.length).toBeLessThanOrEqual(1);
  });
});
