import { chromium } from "playwright";
import fs from "node:fs";

const BASE = "http://localhost:3007";
const OUT = "artifacts/m2-core";
fs.mkdirSync(OUT, { recursive: true });
const EMAIL = "platform.admin@d-arrow.local";
const PASS = "TempPass123!";

const out = { steps: [], consoleErrors: [], failedReqs: [] };
const rec = (s, e = {}) => out.steps.push({ s, ...e });

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on("console", (m) => { if (m.type() === "error") out.consoleErrors.push(m.text()); });
  page.on("requestfailed", (r) => out.failedReqs.push(`${r.method()} ${r.url()}`));

  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASS);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/platform", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(800);

  // ---- USERS pagination ----
  await page.locator('aside a[href="/platform/users"]').first().click();
  await page.waitForTimeout(1200);
  const usersPage1 = await page.evaluate(() => {
    const rows = document.querySelectorAll('table tbody tr').length;
    const pager = Array.from(document.querySelectorAll("span")).map(s => s.textContent).find(t => /\/\s*\d+/.test(t || ""));
    return { rows, pager };
  });
  await page.screenshot({ path: `${OUT}/01-users.png` });
  // next page
  const nextBtn = page.locator('button[aria-label="Next"]');
  await nextBtn.click();
  await page.waitForTimeout(1000);
  const usersPage2 = await page.evaluate(() => {
    const rows = document.querySelectorAll('table tbody tr').length;
    const pager = Array.from(document.querySelectorAll("span")).map(s => s.textContent).find(t => /\/\s*\d+/.test(t || ""));
    return { rows, pager };
  });
  rec("users-pagination", { page1: usersPage1, page2: usersPage2, ok: usersPage1.rows > 0 && usersPage2.pager !== usersPage1.pager });

  // ---- COMPANIES pagination + detail ----
  await page.locator('aside a[href="/platform/companies"]').first().click();
  await page.waitForTimeout(1200);
  const compRows = await page.evaluate(() => document.querySelectorAll('table tbody tr').length);
  await page.screenshot({ path: `${OUT}/02-companies.png` });
  // open first detail (DOM click — react-aria onPress is flaky with pointer click)
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll("button")).find((b) => b.textContent?.trim() === "View");
    if (btn) btn.click();
  });
  await page.waitForTimeout(1200);
  const detailUrl = new URL(page.url()).pathname;
  const detailHasTabs = await page.evaluate(() => document.querySelectorAll('[role="tab"]').length);
  const detailBody = await page.evaluate(() => document.body.innerText.length);
  await page.screenshot({ path: `${OUT}/03-company-detail.png` });
  // click a tab
  let tabWorked = false;
  const usersTab = page.locator('[role="tab"]:has-text("Users")').first();
  if (await usersTab.count()) { await usersTab.click(); await page.waitForTimeout(600); tabWorked = true; }
  rec("company-detail", { detailUrl, detailHasTabs, detailBody, tabWorked, ok: /\/platform\/companies\/.+/.test(detailUrl) && detailHasTabs >= 5 && detailBody > 300 });

  // reload detail (persistence)
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  const afterReload = await page.evaluate(() => ({ url: location.pathname, hasTabs: document.querySelectorAll('[role="tab"]').length, isLogin: !!document.querySelector('input[type="password"]') }));
  rec("company-detail-refresh", { ...afterReload, ok: afterReload.hasTabs >= 5 && !afterReload.isLogin });

  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();