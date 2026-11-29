import { chromium } from "playwright";

const FRONTEND = "http://localhost:3007";
const browser = await chromium.launch({ headless: false });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${FRONTEND}/login`, { waitUntil: "domcontentloaded" });
await page.locator('input[type="email"]').fill("platform.admin@d-arrow.local");
await page.locator("#login-password").fill("TempPass123!");
await page.locator('button[type="submit"]').click();
await page.waitForURL(/\/platform(?:\?|$)/, { timeout: 60000 });
await page.waitForTimeout(2000);

for (const p of ["/platform/companies", "/platform/plans", "/platform/modules"]) {
  await page.goto(`${FRONTEND}${p}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(3500);
  const sidebar = await page.locator("aside").innerText().catch(() => "(no aside)");
  const main = await page.locator("main, [class*='Outlet'], body").first().innerText().catch(() => "");
  console.log("==== " + p + " ====");
  console.log("SIDEBAR:", JSON.stringify(sidebar.slice(0, 400)));
  console.log("BODY(0..600):", JSON.stringify(main.slice(0, 600)));
}
await browser.close();
process.exit(0);