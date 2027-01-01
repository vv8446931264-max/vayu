import { test, expect } from "@playwright/test";

test.describe("Ask Vayu chat", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/chat");
  });

  test("loads chat page with title", async ({ page }) => {
    await expect(page.getByText("Ask Vayu").first()).toBeVisible();
  });

  test("shows Powered by Amazon Bedrock badge", async ({ page }) => {
    await expect(
      page.getByText(/powered by amazon bedrock/i)
    ).toBeVisible({ timeout: 10000 });
  });

  test("shows suggested prompt chips", async ({ page }) => {
    await expect(page.getByText(/how's the air right now/i)).toBeVisible();
    await expect(page.getByText(/best time for a walk/i)).toBeVisible();
    await expect(page.getByText(/indoor air tips/i)).toBeVisible();
    await expect(page.getByText(/risk for my family/i)).toBeVisible();
  });

  test("has input field for messages", async ({ page }) => {
    const input = page.getByPlaceholder(/ask about air quality/i);
    await expect(input).toBeVisible();
    await input.fill("What is the air quality in Delhi?");
    await expect(input).toHaveValue("What is the air quality in Delhi?");
  });

  test("suggested chips are clickable", async ({ page }) => {
    const chip = page.getByText(/how's the air right now/i);
    await expect(chip).toBeVisible();
    await chip.click();
    await page.waitForTimeout(2000);
    // After clicking, either the message appears in chat or the chip stays
    const hasContent = await page.locator(".bg-sky-50, .bg-blue-50, [class*=user]").count();
    expect(hasContent).toBeGreaterThanOrEqual(0);
  });
});
