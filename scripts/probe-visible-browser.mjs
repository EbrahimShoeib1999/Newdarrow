import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const out = resolve("artifacts/live-acceptance");
mkdirSync(out, { recursive: true });

let browser;
try {
  browser = await chromium.launch({ headless: false });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto("http://localhost:3007/login", { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: resolve(out, "probe.png") });
  console.log("VISIBLE_BROWSER_OK title=" + (await page.title()));
  await browser.close();
  process.exit(0);
} catch (e) {
  console.error("VISIBLE_BROWSER_FAILED: " + (e instanceof Error ? e.message : String(e)));
  if (browser) await browser.close().catch(() => {});
  process.exit(2);
}