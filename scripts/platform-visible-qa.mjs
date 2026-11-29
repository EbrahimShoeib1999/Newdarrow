import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const FRONTEND = process.env.D_ARROW_FRONTEND_URL || "http://localhost:3007";
const EMAIL = process.env.D_ARROW_ACCEPTANCE_EMAIL || "platform.admin@d-arrow.local";
const PASSWORD = process.env.D_ARROW_ACCEPTANCE_PASSWORD || "TempPass123!";
const OUT = resolve("artifacts/live-acceptance");
mkdirSync(OUT, { recursive: true });

const evidence = {
  startedAt: new Date().toISOString(),
  frontend: FRONTEND,
  login: null,
  pages: [],
  consoleErrors: [],
  pageErrors: [],
  failedRequests: [],
  apiErrors: [],
  externalRequests: [],
  firebaseRequests: [],
};

const browser = await chromium.launch({ headless: false });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

page.on("console", (m) => {
  if (m.type() === "error") evidence.consoleErrors.push({ at: new Date().toISOString(), text: m.text() });
});
page.on("pageerror", (e) => evidence.pageErrors.push({ at: new Date().toISOString(), message: e.message }));
page.on("requestfailed", (r) => {
  evidence.failedRequests.push({ method: r.method(), url: r.url(), failure: r.failure()?.errorText });
});
page.on("response", (r) => {
  const url = r.url();
  let host = "";
  try { host = new URL(url).hostname; } catch {}
  if (url.includes("/api/") && r.status() >= 400) {
    evidence.apiErrors.push({ method: r.request().method(), url, status: r.status() });
  }
  if (!["localhost", "127.0.0.1", "[::1]"].includes(host)) {
    evidence.externalRequests.push({ method: r.request().method(), url, status: r.status() });
  }
  if (/(googleapis\.com|firebaseio\.com|firebasestorage\.app|firebaseapp\.com|firebase\.google\.com)$/.test(host)) {
    evidence.firebaseRequests.push({ method: r.request().method(), url, status: r.status() });
  }
});

function save() {
  writeFileSync(resolve(OUT, "evidence.json"), JSON.stringify(evidence, null, 2));
}

async function login() {
  await page.goto(`${FRONTEND}/login`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.locator('input[type="email"]').waitFor({ timeout: 30000 });
  await page.locator('input[type="email"]').fill(EMAIL);
  await page.locator("#login-password").fill(PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/platform(?:\?|$)/, { timeout: 60000 });
  await page.waitForTimeout(2000);
  evidence.login = { ok: true, url: page.url() };
  await page.screenshot({ path: resolve(OUT, "01-dashboard.png"), fullPage: true });
}

const PAGES = [
  { name: "02-companies", path: "/platform/companies" },
  { name: "03-users", path: "/platform/users" },
  { name: "04-plans", path: "/platform/plans" },
  { name: "05-subscriptions", path: "/platform/subscriptions" },
  { name: "06-modules", path: "/platform/modules" },
  { name: "07-company-modules", path: "/platform/company-modules" },
  { name: "08-overrides", path: "/platform/overrides" },
  { name: "09-audit", path: "/platform/audit" },
];

async function auditPage(p) {
  const before = evidence.consoleErrors.length;
  const beforeApi = evidence.apiErrors.length;
  await page.goto(`${FRONTEND}${p.path}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  // wait for the platform sidebar to confirm the shell rendered
  await page.locator('aside a[href^="/platform"]').first().waitFor({ timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(3000);
  await page.screenshot({ path: resolve(OUT, `${p.name}.png`), fullPage: true });
  const body = await page.locator("body").innerText();
  const rawKeys = (body.match(/\b(nav|actions|plans|users|companies|modules|overrides|audit|dashboard)\.[a-zA-Z]+/g) || []).slice(0, 5);
  evidence.pages.push({
    name: p.name,
    path: p.path,
    url: page.url(),
    bodyLength: body.length,
    hasErrorText: /Error:|Something went wrong|Unable to load/.test(body),
    rawTranslationKeys: rawKeys,
    newConsoleErrors: evidence.consoleErrors.slice(before).map((e) => e.text),
    newApiErrors: evidence.apiErrors.slice(beforeApi),
  });
  save();
}

try {
  await login();
  for (const p of PAGES) {
    try { await auditPage(p); } catch (e) { evidence.pages.push({ name: p.name, path: p.path, error: String(e) }); save(); }
  }
  evidence.finishedAt = new Date().toISOString();
  save();
  console.log(JSON.stringify({
    login: evidence.login,
    pages: evidence.pages.map((p) => ({ name: p.name, bodyLength: p.bodyLength, hasErrorText: p.hasErrorText, rawKeys: p.rawTranslationKeys, consoleErr: (p.newConsoleErrors || []).length, apiErr: (p.newApiErrors || []).length })),
    consoleErrors: evidence.consoleErrors,
    pageErrors: evidence.pageErrors,
    apiErrors: evidence.apiErrors,
    failedRequests: evidence.failedRequests,
    externalRequests: evidence.externalRequests,
    firebaseRequests: evidence.firebaseRequests,
  }, null, 2));
  await browser.close();
  process.exit(0);
} catch (e) {
  evidence.failure = e instanceof Error ? e.stack : String(e);
  evidence.finishedAt = new Date().toISOString();
  save();
  console.error("SCRIPT_FAILED: " + evidence.failure);
  await page.screenshot({ path: resolve(OUT, "failure.png"), fullPage: true }).catch(() => {});
  await browser.close();
  process.exit(1);
}