import { test, expect } from "@playwright/test";

test.describe("Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForTimeout(4000);
  });

  test("loads with city search", async ({ page }) => {
    await expect(page.getByPlaceholder(/search any city/i)).toBeVisible();
  });

  test("shows AQI gauge with a number", async ({ page }) => {
    const gauge = page.locator("text=/\\d{2,3}\\.\\d/").first();
    await expect(gauge).toBeVisible({ timeout: 5000 });
  });

  test("shows pollutant cards", async ({ page }) => {
    await expect(page.getByText("PM2.5", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("PM10", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("O3", { exact: true }).first()).toBeVisible();
  });

  test("shows cigarette equivalence", async ({ page }) => {
    await expect(page.getByText(/cigarette equivalence/i).first()).toBeVisible();
    await expect(page.getByText(/cig\/day/i).first()).toBeVisible();
  });

  test("shows best time outside", async ({ page }) => {
    await expect(page.getByText(/best time outside/i).first()).toBeVisible();
  });

  test("shows indoor air quality section", async ({ page }) => {
    await expect(
      page.getByText("Indoor Air Quality", { exact: true }).first()
    ).toBeVisible();
  });

  test("shows what-if simulator", async ({ page }) => {
    await expect(
      page.getByText("What-If Simulator", { exact: true }).first()
    ).toBeVisible();
  });

  test("shows Ask Vayu chat widget", async ({ page }) => {
    await expect(page.getByText("Ask Vayu").first()).toBeVisible();
    await expect(
      page.getByText(/powered by amazon bedrock/i).first()
    ).toBeVisible();
  });
});
