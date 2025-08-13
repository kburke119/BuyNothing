import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const baseUrl = process.env.SITE_URL || "http://localhost:5000";

test("Home shows NoBucks and no legacy labels", async ({ page }) => {
  await page.goto(baseUrl);
  
  // Check for NoBucks branding
  await expect(page.getByText(/NoBucks/i)).toBeVisible();
  
  // Ensure no legacy credit labels remain
  await expect(page.getByText(/JBN\s*Credits|Points/i)).toHaveCount(0);
  
  // Check mobile responsiveness - no horizontal overflow
  await page.setViewportSize({ width: 390, height: 844 });
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);
  
  // Basic accessibility check
  const axeResults = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(axeResults.violations).toEqual([]);
});

test("Sign up → login → balance visible", async ({ page }) => {
  await page.goto(`${baseUrl}/auth`);
  
  const email = `test${Date.now()}@example.com`;
  const username = `user_${Date.now()}`;
  
  // Navigate to sign up form
  await page.getByRole("button", { name: /sign up/i }).click();
  
  // Fill out registration form
  await page.getByLabel(/first name/i).fill("Test");
  await page.getByLabel(/last name/i).fill("User");
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/^username/i).fill(username);
  await page.getByLabel(/^password/i).fill("StrongPass!123");
  
  // Submit registration
  await page.getByRole("button", { name: /create account|sign up/i }).click();
  
  // After successful registration/login, NoBucks balance should be visible
  await expect(page.getByText(/NoBucks/i)).toBeVisible({ timeout: 10000 });
});

test("Rewards page loads and shows tasks", async ({ page }) => {
  await page.goto(`${baseUrl}/rewards`);
  
  // Should show some reward tasks or messaging about rewards
  await expect(page.getByText(/reward|task|complete|nobucks/i)).toBeVisible();
});

test("Product browsing works", async ({ page }) => {
  await page.goto(baseUrl);
  
  // Should show products on homepage
  await expect(page.getByText(/add to cart/i)).toBeVisible();
  
  // Click on first product to test product page
  const firstProduct = page.locator('[data-testid="product-card"]').first();
  if (await firstProduct.isVisible()) {
    await firstProduct.click();
    // Should navigate to product detail page
    await expect(page.getByText(/add to cart/i)).toBeVisible();
  }
});

test("Cart functionality works", async ({ page }) => {
  await page.goto(baseUrl);
  
  // Add item to cart
  const addToCartBtn = page.getByRole("button", { name: /add to cart/i }).first();
  await addToCartBtn.click();
  
  // Open cart
  await page.getByRole("button", { name: /cart/i }).click();
  
  // Should show items in cart
  await expect(page.getByText(/item|total|nobucks/i)).toBeVisible();
});