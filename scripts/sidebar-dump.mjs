import { chromium } from "playwright";
const FRONTEND = "http://localhost:3007";
const browser = await chromium.launch({ headless: false });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${FRONTEND}/login`, { waitUntil: "domcontentloaded" });
await page.locator('input[type="email"]').fill("platform.admin@d-arrow.local");
await page.locator("#login-password").fill("TempPass123!");
await page.locator('button[type="submit"]').click();
await page.waitForURL(/\/platform(?:\?|$)/, { timeout: 60000 });
await page.waitForTimeout(3000);
const links = await page.evaluate(() =>
  Array.from(document.querySelectorAll('a[href^="/platform"]')).map((a) => ({ href: a.getAttribute("href"), text: a.textContent.trim() }))
);
console.log("SIDEBAR LINKS:", JSON.stringify(links, null, 2));
const i18nInfo = await page.evaluate(() => {
  try {
    // @ts-ignore
    const i = window.i18n;
    return i ? { lang: i.language, hasNs: i.hasResourceBundle(i.language, "platform"), t: i.t("nav.companies") } : "no window.i18n";
  } catch (e) { return "err:" + String(e); }
});
console.log("I18N:", JSON.stringify(i18nInfo));
await browser.close();
process.exit(0);