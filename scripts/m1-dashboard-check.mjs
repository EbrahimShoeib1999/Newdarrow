import { chromium } from "playwright";
import fs from "node:fs";

const BASE = "http://localhost:3007";
const OUT = "artifacts/m1-dashboard";
fs.mkdirSync(OUT, { recursive: true });
const EMAIL = "platform.admin@d-arrow.local";
const PASS = "TempPass123!";

async function rawKeys(page) {
  return page.evaluate(() => {
    const text = document.body.innerText;
    const m = text.match(/\b[a-z0-9]+(?:\.[a-z0-9]+){1,}\b/g) || [];
    // filter obvious non-keys (domains, versions)
    return m.filter((k) => /^(nav|dashboard|actions|companies|users|plans|subscriptions|modules|overrides|audit|companyModules)\./.test(k));
  });
}

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });

  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASS);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/platform", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1200);

  const enRaw = await rawKeys(page);
  const alertTextEn = await page.evaluate(() => {
    const el = Array.from(document.querySelectorAll("p")).find((p) => /no lifecycle status|lifecycle status set/i.test(p.textContent || ""));
    return el?.textContent?.trim() || null;
  });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await page.screenshot({ path: `${OUT}/01-dashboard-en.png`, fullPage: true });

  // range switch to 7d
  await page.locator('button:has-text("7 days")').first().click().catch(() => {});
  await page.waitForTimeout(800);
  const afterRange = await page.evaluate(() => document.body.innerText.length);

  // switch to Arabic
  const arToggle = page.locator('button:has-text("العربية")').first();
  let arDir = null, arRaw = [], alertTextAr = null;
  if (await arToggle.count()) {
    await arToggle.click();
    await page.waitForTimeout(900);
    arDir = await page.evaluate(() => document.documentElement.dir);
    arRaw = await rawKeys(page);
    alertTextAr = await page.evaluate(() => {
      const el = Array.from(document.querySelectorAll("p")).find((p) => /حالة دورة حياة|لا توجد تنبيهات/i.test(p.textContent || ""));
      return el?.textContent?.trim() || null;
    });
    await page.screenshot({ path: `${OUT}/02-dashboard-ar.png`, fullPage: true });
  }

  console.log(JSON.stringify({ enRaw, alertTextEn, overflow, afterRange, arDir, arRaw, alertTextAr, consoleErrors }, null, 2));
  await browser.close();
})();