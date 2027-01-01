import { test, expect } from "@playwright/test";

test.describe("Auth page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/auth");
  });

  test("shows sign in form with email and password", async ({ page }) => {
    await expect(page.locator("text=Welcome back")).toBeVisible();
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/password/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
  });

  test("has guest mode button", async ({ page }) => {
    await expect(page.locator("text=Continue as Guest")).toBeVisible();
  });

  test("guest mode navigates away from auth", async ({ page }) => {
    await page.locator("button", { hasText: /continue as guest/i }).click();
    await page.waitForTimeout(3000);
    await expect(page).not.toHaveURL(/\/auth$/);
  });

  test("shows sign up link", async ({ page }) => {
    await expect(page.locator("text=Create one")).toBeVisible();
  });
});
