import { chromium } from "playwright";
import fs from "node:fs";

const BASE = "http://localhost:3007";
const OUT = "artifacts/m3m4";
fs.mkdirSync(OUT, { recursive: true });
const EMAIL = "platform.admin@d-arrow.local";
const PASS = "TempPass123!";

const ROUTES = [
  ["/platform", "dashboard"],
  ["/platform/companies", "companies"],
  ["/platform/users", "users"],
  ["/platform/onboarding", "onboarding"],
  ["/platform/plans", "plans"],
  ["/platform/subscriptions", "subscriptions"],
  ["/platform/trials", "trials"],
  ["/platform/invoices", "invoices"],
  ["/platform/usage", "usage"],
  ["/platform/modules", "modules"],
  ["/platform/company-modules", "company-modules"],
  ["/platform/overrides", "overrides"],
  ["/platform/staff", "staff"],
  ["/platform/roles", "roles"],
  ["/platform/sessions", "sessions"],
  ["/platform/health", "health"],
  ["/platform/jobs", "jobs"],
  ["/platform/notifications", "notifications"],
  ["/platform/audit", "audit"],
  ["/platform/impersonation", "impersonation"],
];

const consoleErrors = [];
const failedReqs = [];
const rows = [];

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  page.on("requestfailed", (r) => failedReqs.push(`${r.method()} ${r.url()}`));

  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASS);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/platform", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1000);

  const sidebarLinks = await page.evaluate(() => Array.from(document.querySelectorAll("aside a[href^='/platform']")).map(a => a.getAttribute("href")));

  for (const [route, name] of ROUTES) {
    await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1100);
    const info = await page.evaluate(() => {
      const text = document.body.innerText;
      const raw = (text.match(/\b(?:nav|dashboard|actions|staff|sessions|onboarding|usage|health|invoices|impersonation|companies|users|plans|subscriptions|modules|overrides|audit)\.[a-zA-Z0-9_.]+/g) || []);
      return {
        url: location.pathname,
        bodyLen: text.length,
        isLogin: !!document.querySelector('input[type="password"]'),
        hasAside: !!document.querySelector("aside"),
        rawKeys: raw,
        tables: document.querySelectorAll("table").length,
        cards: document.querySelectorAll("[class*='rounded']").length,
      };
    });
    rows.push({ name, ...info, ok: info.bodyLen > 150 && !info.isLogin && info.hasAside && info.rawKeys.length === 0 });
    await page.screenshot({ path: `${OUT}/${name}.png` });
  }

  console.log(JSON.stringify({ sidebarLinks, rows, consoleErrors, failedReqs }, null, 2));
  await browser.close();
})();