import { chromium } from "playwright";
import fs from "node:fs";

const BASE = "http://localhost:3007";
const OUT = "artifacts/nav-acceptance";
fs.mkdirSync(OUT, { recursive: true });
const EMAIL = "platform.admin@d-arrow.local";
const PASS = "TempPass123!";

const SECTIONS = [
  { label: "Companies & Tenants", path: "/platform/companies" },
  { label: "Global User Directory", path: "/platform/users" },
  { label: "Plans", path: "/platform/plans" },
  { label: "Subscriptions", path: "/platform/subscriptions" },
  { label: "Module Catalog", path: "/platform/modules" },
  { label: "Company Module Activation", path: "/platform/company-modules" },
  { label: "Platform Module Overrides", path: "/platform/overrides" },
  { label: "Audit Trail & Monitoring", path: "/platform/audit" },
];

const results = [];
const consoleErrors = [];
const failedReqs = [];
const rec = (step, extra = {}) => results.push({ step, ...extra });

async function snap(page, label) {
  const info = await page.evaluate(() => {
    const active = document.querySelector('aside a[aria-current="page"]');
    const crumb = document.querySelector('nav[aria-label="Breadcrumb"]')?.textContent?.trim() || "";
    const bodyLen = document.body.innerText.length;
    const isLogin = !!document.querySelector('input[type="password"]');
    const backBtn = document.querySelector('[data-testid="nav-history-back"]');
    const fwdBtn = document.querySelector('[data-testid="nav-history-forward"]');
    return {
      url: location.pathname,
      active: active?.getAttribute("href") || null,
      crumb,
      bodyLen,
      isLogin,
      hasAside: !!document.querySelector("aside"),
      backEnabled: backBtn ? !backBtn.disabled : null,
      fwdEnabled: fwdBtn ? !fwdBtn.disabled : null,
    };
  });
  return { label, ...info };
}

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  page.on("requestfailed", (r) => failedReqs.push(`${r.method()} ${r.url()} ${r.failure()?.errorText}`));

  try {
    await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
    await page.fill('input[type="email"]', EMAIL);
    await page.fill('input[type="password"]', PASS);
    await page.click('button[type="submit"]');
    await page.waitForURL("**/platform", { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(800);

    rec("1-dashboard", await snap(page, "dashboard"));

    for (const s of SECTIONS) {
      await page.locator(`aside a:has-text("${s.label}")`).first().click();
      await page.waitForTimeout(700);
      const sn = await snap(page, s.label);
      rec(`nav-${s.path}`, { ...sn, expected: s.path, ok: sn.url === s.path && !sn.isLogin && sn.hasAside && sn.bodyLen > 200 && sn.active === s.path });
      await page.screenshot({ path: `${OUT}/01-${s.path.replace(/\//g, "_")}.png` });
    }

    // 10. Return to Dashboard via sidebar
    await page.locator('aside a:has-text("Dashboard")').first().click();
    await page.waitForTimeout(600);
    rec("10-back-to-dashboard", await snap(page, "dashboard"));

    // 11. Browser Back repeatedly (all-SPA history)
    const backTrail = [];
    for (let i = 0; i < 6; i++) {
      await page.goBack({ waitUntil: "domcontentloaded" }).catch(() => {});
      await page.waitForTimeout(500);
      backTrail.push((await snap(page, `back-${i}`)).url);
    }
    rec("11-browser-back", { trail: backTrail });

    // 12. Browser Forward repeatedly
    const fwdTrail = [];
    for (let i = 0; i < 6; i++) {
      await page.goForward({ waitUntil: "domcontentloaded" }).catch(() => {});
      await page.waitForTimeout(500);
      fwdTrail.push((await snap(page, `fwd-${i}`)).url);
    }
    rec("12-browser-forward", { trail: fwdTrail });

    // 13/14. Header back/forward — build history via SPA clicks first
    await page.locator('aside a:has-text("Companies & Tenants")').first().click();
    await page.waitForTimeout(500);
    await page.locator('aside a:has-text("Plans")').first().click();
    await page.waitForTimeout(500);
    const hbBefore = await snap(page, "hb-before");
    let hbAfter = null, hfAfter = null;
    try { await page.locator('[data-testid="nav-history-back"]').click({ timeout: 4000 }); await page.waitForTimeout(600); hbAfter = (await snap(page, "hb-after")).url; } catch (e) { hbAfter = "DISABLED"; }
    try { await page.locator('[data-testid="nav-history-forward"]').click({ timeout: 4000 }); await page.waitForTimeout(600); hfAfter = (await snap(page, "hf-after")).url; } catch (e) { hfAfter = "DISABLED"; }
    rec("13-header-back", { before: hbBefore.url, after: hbAfter, ok: hbAfter === "/platform/companies" });
    rec("14-header-forward", { after: hfAfter, ok: hfAfter === "/platform/plans" });

    // 15. Breadcrumb navigation
    await page.locator('aside a:has-text("Audit Trail & Monitoring")').first().click();
    await page.waitForTimeout(500);
    const crumbLink = page.locator('nav[aria-label="Breadcrumb"] a').first();
    const crumbCount = await crumbLink.count();
    let crumbTo = null, crumbOk = false;
    if (crumbCount > 0) { await crumbLink.click(); await page.waitForTimeout(600); crumbTo = (await snap(page, "crumb")).url; crumbOk = crumbTo === "/platform"; }
    rec("15-breadcrumb", { crumbCount, crumbTo, ok: crumbOk });

    // 16-18. Collapse, icon-only nav, expand
    await page.locator('aside a:has-text("Dashboard")').first().click();
    await page.waitForTimeout(400);
    await page.locator('button[aria-label="Collapse navigation"]').click();
    await page.waitForTimeout(500);
    const collapsed = await page.evaluate(() => document.querySelector("aside")?.className?.includes("w-20"));
    await page.locator('aside a[aria-label="Plans"]').first().click();
    await page.waitForTimeout(600);
    const iconNavUrl = (await snap(page, "iconnav")).url;
    await page.screenshot({ path: `${OUT}/02-collapsed.png` });
    await page.locator('button[aria-label="Expand navigation"]').click();
    await page.waitForTimeout(500);
    const expanded = await page.evaluate(() => document.querySelector("aside")?.className?.includes("w-72"));
    rec("16-collapse", { collapsed });
    rec("17-icon-only-nav", { iconNavUrl, ok: iconNavUrl === "/platform/plans" });
    rec("18-expand", { expanded });

    // 19. Cross-group navigation
    await page.locator('aside a:has-text("Companies & Tenants")').first().click();
    await page.waitForTimeout(500);
    await page.locator('aside a:has-text("Module Catalog")').first().click();
    await page.waitForTimeout(500);
    const cg = await snap(page, "cross-group");
    rec("19-cross-group", { ...cg, ok: cg.url === "/platform/modules" && cg.active === "/platform/modules" });

    // 20. Refresh nested route directly
    await page.goto(`${BASE}/platform/overrides`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(900);
    const refreshSnap = await snap(page, "refresh");
    rec("20-refresh-nested", { ...refreshSnap, ok: refreshSnap.url === "/platform/overrides" && !refreshSnap.isLogin && refreshSnap.hasAside });

    // 21. New tab nested route
    const page2 = await context.newPage();
    await page2.goto(`${BASE}/platform/subscriptions`, { waitUntil: "networkidle" });
    await page2.waitForTimeout(900);
    const newTab = await page2.evaluate(() => ({ url: location.pathname, hasAside: !!document.querySelector("aside"), isLogin: !!document.querySelector('input[type="password"]') }));
    await page2.close();
    rec("21-new-tab", { ...newTab, ok: newTab.url === "/platform/subscriptions" && newTab.hasAside && !newTab.isLogin });

    // 22. Switch to Arabic via UI
    let uiSwitched = false;
    const arToggle = page.locator('button:has-text("العربية")').first();
    if (await arToggle.count()) { await arToggle.click(); await page.waitForTimeout(700); uiSwitched = (await page.evaluate(() => document.documentElement.dir)) === "rtl"; }
    rec("22-switch-ar", { uiSwitched, dir: await page.evaluate(() => document.documentElement.dir) });

    // 23. RTL nav
    const rtlDir = await page.evaluate(() => document.documentElement.dir);
    await page.locator('aside a[href="/platform/companies"]').first().click().catch(() => {});
    await page.waitForTimeout(600);
    const rtlNav = await snap(page, "rtl-nav");
    await page.screenshot({ path: `${OUT}/03-rtl.png` });
    rec("23-rtl-nav", { dir: rtlDir, ...rtlNav, ok: rtlNav.url === "/platform/companies" && rtlDir === "rtl" });

    // 24. Switch back to English + LTR nav
    const enToggle = page.locator('button:has-text("English")').first();
    if (await enToggle.count()) { await enToggle.click(); await page.waitForTimeout(700); }
    else { await page.evaluate(() => localStorage.setItem("d-arrow-lang", "en")); await page.reload({ waitUntil: "networkidle" }); await page.waitForTimeout(700); }
    const ltrDir = await page.evaluate(() => document.documentElement.dir);
    await page.locator('aside a[href="/platform/audit"]').first().click().catch(() => {});
    await page.waitForTimeout(600);
    const ltrNav = await snap(page, "ltr-nav");
    rec("24-ltr-nav", { dir: ltrDir, ...ltrNav, ok: ltrNav.url === "/platform/audit" && ltrDir === "ltr" });

    // Mobile drawer screenshot
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    const mobileTrigger = page.locator('button[aria-label="Open platform navigation"]');
    if (await mobileTrigger.count()) { await mobileTrigger.click(); await page.waitForTimeout(600); await page.screenshot({ path: `${OUT}/04-mobile-drawer.png` }); }
    rec("25-mobile-drawer", { trigger: await mobileTrigger.count() > 0 });
  } catch (e) {
    rec("FATAL", { error: String(e) });
  } finally {
    await browser.close();
    console.log(JSON.stringify({ results, consoleErrors, failedReqs }, null, 2));
  }
})();