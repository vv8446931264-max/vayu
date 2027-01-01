import { test, expect } from "@playwright/test";

test.describe("Landing page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("loads with Vayu branding", async ({ page }) => {
    await expect(page.locator("h1")).toContainText("Vayu");
    await expect(
      page.getByText("Your Family's Air Quality Guardian")
    ).toBeVisible();
  });

  test("shows call-to-action buttons", async ({ page }) => {
    await expect(
      page.getByRole("link", { name: /open dashboard/i })
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /try demo/i })
    ).toBeVisible();
  });

  test("displays AWS services badges", async ({ page }) => {
    await expect(page.getByText("Amplify Hosting")).toBeVisible();
    await expect(page.getByText("Amazon Bedrock (Nova Lite)")).toBeVisible();
    await expect(page.getByText("Amazon SNS")).toBeVisible();
  });

  test("shows feature highlights", async ({ page }) => {
    await expect(page.getByText("190+")).toBeVisible();
    await expect(page.getByText("24/7")).toBeVisible();
    await expect(page.getByText("10+")).toBeVisible();
  });

  test("navigates to dashboard", async ({ page }) => {
    await page.getByRole("link", { name: /open dashboard/i }).click();
    await page.waitForURL("**/dashboard", { timeout: 10000 });
    await expect(page).toHaveURL(/dashboard/);
  });
});
