import { expect, test } from "@playwright/test";
test("explore demo and change theme", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Your generosity is already funded/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Toggle color theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("link", { name: "Explore the demo" }).click();
  await expect(
    page.getByRole("heading", { name: "A thoughtful year of giving." }),
  ).toBeVisible();
});
test("search a public record", async ({ page }) => {
  await page.goto("/discover");
  await page.getByPlaceholder("Search organizations").fill("010525400");
  await expect(
    page.getByRole("heading", {
      name: "FRIENDS OF INCONTRI IN TERRA DI SIENA INC",
    }),
  ).toBeVisible();
});
