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
  await page.getByRole("button", { name: "Review" }).first().click();
  await page.getByLabel("Reported status").selectOption("recommended");
  await page.getByRole("button", { name: "Save record" }).click();
  await page.goto("/grants");
  await expect(page.getByText(/recommended ·/).first()).toBeVisible();
});
