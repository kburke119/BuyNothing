import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({
  viewport: { width: 390, height: 844 }, // iPhone 12-ish
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1',
});

test('mobile home renders without overflow and shows NoBucks', async ({ page }) => {
  await page.goto('/');
  
  // No legacy currency labels
  await expect(page.getByText(/JBN|Credits/i)).toHaveCount(0);
  await expect(page.getByText(/NoBucks/i)).toBeVisible();
  
  // No horizontal scroll
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);
  
  // Axe accessibility (mobile)
  const results = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa']).analyze();
  expect(results.violations).toEqual([]);
});

test('spin modal: appears once post-login and is mobile-sized', async ({ page }) => {
  await page.goto('/auth');
  
  // Sign up flow simplified; adjust selectors to your form
  const email = `m${Date.now()}@ex.com`;
  await page.getByRole('button', { name: /sign up/i }).click();
  await page.getByLabel(/first name/i).fill('Mo');
  await page.getByLabel(/last name/i).fill('Bile');
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/^username/i).fill(`mobile_${Date.now()}`);
  await page.getByLabel(/^password/i).fill('StrongPass!123');
  await page.getByRole('button', { name: /create account|sign up/i }).click();

  // Expect modal after login
  const dialog = page.getByRole('dialog', { name: /daily spin/i });
  await expect(dialog).toBeVisible();
  
  // Modal width is not full-screen (rough check)
  const width = await dialog.evaluate((el: HTMLElement) => el.getBoundingClientRect().width);
  expect(width).toBeLessThan(450); // <= ~max-w-sm

  // Close and ensure it won't reappear on refresh
  await page.getByRole('button', { name: /skip|close/i }).click();
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await expect(dialog).toHaveCount(0);
});

test('mobile navigation works properly', async ({ page }) => {
  await page.goto('/');
  
  // Check hamburger menu button exists
  const menuButton = page.getByRole('button', { name: /open menu/i });
  await expect(menuButton).toBeVisible();
  
  // Click to open mobile navigation
  await menuButton.click();
  
  // Check navigation links are visible
  await expect(page.getByRole('link', { name: 'Home' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Rewards' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Account' })).toBeVisible();
});

test('product grid is mobile responsive', async ({ page }) => {
  await page.goto('/');
  
  // Check that products are displayed in a grid
  const productCards = page.locator('[data-testid="product-card"]').first();
  await expect(productCards).toBeVisible();
  
  // Ensure no horizontal overflow
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);
});