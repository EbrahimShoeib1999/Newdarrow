import { chromium } from "playwright";
const BASE = "http://localhost:3007";
const b = await chromium.launch({ headless: false });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
await p.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" }).catch(() => {});
await p.fill('input[type="email"]', "platform.admin@d-arrow.local");
await p.fill('input[type="password"]', "TempPass123!");
await p.click('button[type="submit"]');
await p.waitForURL("**/platform", { timeout: 15000 }).catch(() => {});
console.log("OPEN_ON " + p.url());
// keep the visible browser open
setInterval(() => {}, 1 << 30);