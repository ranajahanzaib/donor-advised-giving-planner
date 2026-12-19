import { test, expect } from "@playwright/test";
test("create a balanced recurring plan and record an outcome", async ({
  page,
}) => {
  await page.goto("/onboarding");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Create plan" }).click();
  await expect(
    page.getByRole("heading", { name: "Shape your giving plan." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Activate plan" }).click();
  await expect(page.getByRole("status")).toHaveText("Plan activated.");
  await page.goto("/calendar");
  await page.getByLabel("Status", { exact: true }).selectOption("planned");
  await page.getByRole("button", { name: "Review" }).first().click();
  await page.getByLabel("Reported status").selectOption("recommended");
  await page.getByRole("button", { name: "Save record" }).click();
  await page.goto("/grants");
  await expect(page.getByText(/recommended ·/).first()).toBeVisible();
});
test("export an individual grant and update the balance", async ({ page }) => {
  await page.goto("/calendar");
  await page.getByRole("button", { name: "Review" }).first().click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export this grant" }).click();
  expect((await download).suggestedFilename()).toBe("grant-out-plan.csv");
  await page.goto("/settings");
  await page.getByLabel("Balance (USD)", { exact: true }).fill("25000");
  await page.getByRole("button", { name: "Save balance" }).click();
  await expect(page.getByText(/Balance updated/)).toBeVisible();
});
