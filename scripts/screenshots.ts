import { chromium } from "@playwright/test";
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH,
});
for (const [name, path, width, height] of [
  ["landing", "/", 1440, 1000],
  ["dashboard", "/dashboard", 1440, 1000],
  ["mobile", "/", 390, 844],
] as const) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto((process.env.PREVIEW_URL || "http://localhost:3003") + path);
  await page.screenshot({
    path: "docs/screenshots/" + name + ".png",
    fullPage: true,
  });
  await page.close();
}
await browser.close();
