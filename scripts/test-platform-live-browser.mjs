import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const frontendUrl = process.env.D_ARROW_FRONTEND_URL || "http://localhost:3007";
const email = process.env.D_ARROW_ACCEPTANCE_EMAIL;
const password = process.env.D_ARROW_ACCEPTANCE_PASSWORD;
if (!email || !password) throw new Error("Acceptance credentials must be supplied through environment variables");

const outputDir = resolve("artifacts/live-acceptance");
mkdirSync(outputDir, { recursive: true });

const evidence = {
  startedAt: new Date().toISOString(),
  frontendUrl,
  steps: [],
  console: [],
  pageErrors: [],
  failedRequests: [],
  apiResponses: [],
  externalRequests: [],
  firebaseProductionRequests: [],
};

const browser = await chromium.launch({ headless: false });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();

page.on("console", (message) => {
  evidence.console.push({ type: message.type(), text: message.text() });
});
page.on("pageerror", (error) => {
  evidence.pageErrors.push(error.message);
});
page.on("requestfailed", (request) => {
  evidence.failedRequests.push({ method: request.method(), url: request.url(), failure: request.failure()?.errorText });
});
page.on("response", (response) => {
  const url = response.url();
  const parsed = new URL(url);
  if (url.includes("/api/")) {
    evidence.apiResponses.push({
      method: response.request().method(),
      url,
      status: response.status(),
    });
  }
  if (!["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname)) {
    evidence.externalRequests.push({ method: response.request().method(), url, status: response.status() });
  }
  if (/(googleapis\.com|firebaseio\.com|firebasestorage\.app|firebaseapp\.com)$/.test(parsed.hostname)) {
    evidence.firebaseProductionRequests.push({ method: response.request().method(), url, status: response.status() });
  }
});

async function recordStep(name, details = {}) {
  evidence.steps.push({ name, at: new Date().toISOString(), ...details });
  writeFileSync(resolve(outputDir, "evidence.json"), JSON.stringify(evidence, null, 2));
}

async function login() {
  await page.goto(`${frontendUrl}/login`, { waitUntil: "domcontentloaded" });
  await page.locator('input[type="email"]').fill(email);
  await page.locator("#login-password").fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/platform(?:\?|$)/, { timeout: 60000 });
  await page.getByRole("heading", { name: "Platform Administration Hub" }).waitFor({ timeout: 60000 });
}

async function capturePage(name, path, heading) {
  await page.goto(`${frontendUrl}${path}`, { waitUntil: "domcontentloaded" });
  if (heading) {
    await page.getByRole("heading", { name: heading, exact: true }).waitFor({ timeout: 60000 });
  } else {
    await page.waitForTimeout(2500);
  }
  await page.screenshot({ path: resolve(outputDir, `${name}.png`), fullPage: true });
  const bodyText = await page.locator("body").innerText();
  await recordStep(name, { path, url: page.url(), hasErrorText: bodyText.includes("Error:") });
}

try {
  await page.goto(`${frontendUrl}/login`, { waitUntil: "domcontentloaded" });
  await page.locator('input[type="email"]').waitFor({ timeout: 60000 });
  await page.screenshot({ path: resolve(outputDir, "login.png"), fullPage: true });
  await recordStep("login-page", { url: page.url() });

  await page.locator('input[type="email"]').fill(email);
  await page.locator("#login-password").fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/platform(?:\?|$)/, { timeout: 60000 });
  await page.getByRole("heading", { name: "Platform Administration Hub" }).waitFor({ timeout: 60000 });
  await page.screenshot({ path: resolve(outputDir, "dashboard.png"), fullPage: true });
  await recordStep("login-success", { url: page.url() });

  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Platform Administration Hub" }).waitFor({ timeout: 60000 });
  await page.screenshot({ path: resolve(outputDir, "dashboard-refreshed.png"), fullPage: true });
  await recordStep("session-persistence", { url: page.url() });

  await capturePage("companies", "/platform/companies", "Platform Companies");
  await capturePage("plans", "/platform/plans", "Platform Plans");
  await capturePage("subscriptions", "/platform/subscriptions", "Platform Subscriptions");
  await capturePage("modules", "/platform/modules", "Platform Module Catalog");
  await capturePage("overrides", "/platform/overrides", "Platform Module Overrides");
  await capturePage("audit", "/platform/audit", "Platform Audit Log");

  await page.goto(`${frontendUrl}/platform`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Platform Administration Hub" }).waitFor({ timeout: 60000 });
  await page.locator('header [aria-haspopup="menu"]').click();
  await page.getByRole("menuitem", { name: /logout/i }).click();
  await page.waitForURL(/\/login(?:\?|$)/, { timeout: 60000 });
  await recordStep("logout", { url: page.url() });

  await page.goto(`${frontendUrl}/platform`, { waitUntil: "domcontentloaded" });
  await page.waitForURL(/\/login(?:\?|$)/, { timeout: 60000 });
  await recordStep("protected-route-after-logout", { url: page.url() });

  await login();
  await page.screenshot({ path: resolve(outputDir, "dashboard-final.png"), fullPage: true });
  await recordStep("final-dashboard", { url: page.url() });
  evidence.finishedAt = new Date().toISOString();
  writeFileSync(resolve(outputDir, "evidence.json"), JSON.stringify(evidence, null, 2));
  console.log(JSON.stringify({
    steps: evidence.steps,
    pageErrors: evidence.pageErrors,
    firebaseProductionRequests: evidence.firebaseProductionRequests,
    apiStatuses: evidence.apiResponses.filter((entry) => entry.status >= 400),
  }, null, 2));

  await new Promise(() => {});
} catch (error) {
  evidence.failure = error instanceof Error ? error.stack : String(error);
  evidence.finishedAt = new Date().toISOString();
  writeFileSync(resolve(outputDir, "evidence.json"), JSON.stringify(evidence, null, 2));
  console.error(evidence.failure);
  await browser.close();
  process.exit(1);
}
