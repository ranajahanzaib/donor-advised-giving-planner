import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
test("migrate a guest workspace to an account", async ({ browser }) => {
  const base = process.env.TEST_WORKER_URL;
  test.skip(!base, "Requires a local Worker without email verification");
  const email = randomUUID() + "@example.test",
    password = randomUUID() + randomUUID();
  const context = await browser.newContext(),
    page = await context.newPage();
  page.on("dialog", (dialog) => void dialog.accept());
  try {
    await page.goto(base + "/settings");
    await page.getByLabel("Balance (USD)", { exact: true }).fill("25000");
    await page.getByRole("button", { name: "Save balance" }).click();
    await page.getByLabel("Name for new account").fill("Browser test");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Signed in as " + email)).toBeVisible();
    await page.getByRole("button", { name: "Upload local workspace" }).click();
    await expect(page.getByText("Workspace uploaded.")).toBeVisible();
    const other = await browser.newContext(),
      second = await other.newPage();
    second.on("dialog", (dialog) => void dialog.accept());
    try {
      await second.goto(base + "/settings");
      await second.getByLabel("Email", { exact: true }).fill(email);
      await second.getByLabel("Password", { exact: true }).fill(password);
      await second.getByRole("button", { name: "Sign in" }).click();
      await second
        .getByRole("button", { name: "Load account workspace" })
        .click();
      await expect(second.getByText("Account workspace loaded.")).toBeVisible();
      await expect(
        second.getByLabel("Balance (USD)", { exact: true }),
      ).toHaveValue("25000");
    } finally {
      await other.close();
    }
  } finally {
    await page.request.delete(base + "/api/v1/account", {
      headers: { Origin: base! },
    });
    await context.close();
  }
});
