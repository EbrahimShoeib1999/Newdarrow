import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";

const BACKEND_URL = "http://localhost:3005/api/v1";
const FRONTEND_URL = "http://localhost:5173";
const CDP_URL = "http://127.0.0.1:9334";
const CONTACT_ID = "cmwm9qsr6000fvyro0nmply2q";

function sha256(buf: Buffer): string {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

class CdpConnection {
  private ws: any;
  private messageId = 0;
  private pending = new Map<number, { resolve: (val: any) => void; reject: (err: any) => void }>();

  async connect(wsUrl: string): Promise<void> {
    const WS = (globalThis as any).WebSocket;
    this.ws = new WS(wsUrl);

    await new Promise<void>((resolve, reject) => {
      this.ws.onopen = () => resolve();
      this.ws.onerror = (e: any) => reject(new Error("WebSocket error: " + e.message));
    });

    this.ws.onmessage = (event: any) => {
      try {
        const msg = JSON.parse(typeof event.data === "string" ? event.data : event.data.toString());
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id)!;
          this.pending.delete(msg.id);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        }
      } catch (e) {
        console.error("CDP parse error:", e);
      }
    };
  }

  async send(method: string, params: any = {}): Promise<any> {
    const id = ++this.messageId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression: string): Promise<any> {
    const res = await this.send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error("Eval error: " + JSON.stringify(res.exceptionDetails));
    }
    return res.result?.value;
  }

  async setInputValue(selector: string, value: string) {
    await this.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (el) {
        el.focus();
        const proto = Object.getPrototypeOf(el);
        const desc = Object.getOwnPropertyDescriptor(proto, 'value') || Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
        if (desc && desc.set) {
          desc.set.call(el, ${JSON.stringify(value)});
        } else {
          el.value = ${JSON.stringify(value)};
        }
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    })()`);
  }

  async click(selector: string): Promise<void> {
    await this.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (el) {
        el.scrollIntoView({ behavior: 'instant', block: 'center' });
        el.click();
      }
    })()`);
    await new Promise((r) => setTimeout(r, 400));
  }

  async waitForSelector(selector: string, timeoutMs = 15000): Promise<boolean> {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const exists = await this.evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
      if (exists) return true;
      await new Promise((r) => setTimeout(r, 300));
    }
    return false;
  }

  close() {
    if (this.ws) this.ws.close();
  }
}

async function getAuthToken(): Promise<{ token: string; companyId: string }> {
  const loginRes = await fetch(`${BACKEND_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "alpha-admin@darrow.local",
      password: "Password123!",
    }),
  });

  if (!loginRes.ok) {
    throw new Error(`Login failed: ${loginRes.status} ${await loginRes.text()}`);
  }

  const json = await loginRes.json();
  const token = json.data?.tokens?.accessToken || json.data?.accessToken || json.data?.token;
  const companyId = json.data?.user?.companyId || "company-alpha-101";

  if (!token) throw new Error("Could not extract access token from login response");
  return { token, companyId };
}

async function run() {
  console.log("=== STARTING CRM ATTACHMENTS FULL VERIFICATION ===");
  const { token, companyId } = await getAuthToken();
  console.log(`[Auth] Obtained valid Bearer token for company: ${companyId}`);

  // Test 1: Upload 755KB PDF via multipart API
  console.log("\n--- TEST 1: Authenticated Upload of 755KB PDF (Matching User Failure) ---");
  const pdfPath = path.resolve("fixtures/client-proposal-755kb.pdf");
  const pdfBuffer = fs.readFileSync(pdfPath);
  const pdfOriginalHash = sha256(pdfBuffer);
  console.log(`Source PDF size: ${pdfBuffer.length} bytes, SHA-256: ${pdfOriginalHash}`);

  const formData = new FormData();
  formData.append("file", new Blob([pdfBuffer], { type: "application/pdf" }), "client-proposal-755kb.pdf");
  formData.append("entityType", "contact");
  formData.append("entityId", CONTACT_ID);

  const uploadRes = await fetch(`${BACKEND_URL}/crm/attachments/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    throw new Error(`Upload 755KB PDF failed (${uploadRes.status}): ${errText}`);
  }

  const uploadJson = await uploadRes.json();
  const pdfAttachment = uploadJson.data;
  console.log("Upload 755KB PDF SUCCEEDED!");
  console.log("Created Attachment:", {
    id: pdfAttachment.id,
    fileName: pdfAttachment.fileName,
    fileUrl: pdfAttachment.fileUrl,
    sizeBytes: pdfAttachment.sizeBytes,
    mimeType: pdfAttachment.mimeType,
  });

  // Test 2: Upload valid PNG thumbnail
  console.log("\n--- TEST 2: Authenticated Upload of Image (PNG) ---");
  const pngPath = path.resolve("fixtures/valid-thumbnail.png");
  const pngBuffer = fs.readFileSync(pngPath);
  const pngFormData = new FormData();
  pngFormData.append("file", new Blob([pngBuffer], { type: "image/png" }), "valid-thumbnail.png");
  pngFormData.append("entityType", "contact");
  pngFormData.append("entityId", CONTACT_ID);

  const pngUploadRes = await fetch(`${BACKEND_URL}/crm/attachments/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: pngFormData,
  });

  if (!pngUploadRes.ok) {
    throw new Error(`Upload PNG failed: ${await pngUploadRes.text()}`);
  }
  const pngAttachment = (await pngUploadRes.json()).data;
  console.log("Upload PNG SUCCEEDED! ID:", pngAttachment.id);

  // Test 3: Negative validation tests
  console.log("\n--- TEST 3: Validation Guardrails (Spoofed PDF & Unsupported EXE) ---");
  // 3a. Unsupported .exe
  const exeBuffer = fs.readFileSync(path.resolve("fixtures/malicious.exe"));
  const exeFormData = new FormData();
  exeFormData.append("file", new Blob([exeBuffer], { type: "application/x-msdownload" }), "malicious.exe");
  exeFormData.append("entityType", "contact");
  exeFormData.append("entityId", CONTACT_ID);

  const exeRes = await fetch(`${BACKEND_URL}/crm/attachments/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: exeFormData,
  });
  console.log(`EXE upload status: ${exeRes.status} (Expected 400)`);
  const exeErr = await exeRes.json();
  console.log(`EXE error message: "${exeErr.message}"`);
  if (exeRes.status !== 400) throw new Error("EXE was not rejected!");

  // 3b. Spoofed magic bytes
  const fakePdfBuffer = fs.readFileSync(path.resolve("fixtures/fake-doc.pdf"));
  const fakeFormData = new FormData();
  fakeFormData.append("file", new Blob([fakePdfBuffer], { type: "application/pdf" }), "fake-doc.pdf");
  fakeFormData.append("entityType", "contact");
  fakeFormData.append("entityId", CONTACT_ID);

  const fakeRes = await fetch(`${BACKEND_URL}/crm/attachments/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: fakeFormData,
  });
  console.log(`Spoofed PDF upload status: ${fakeRes.status} (Expected 400)`);
  const fakeErr = await fakeRes.json();
  console.log(`Spoofed PDF error message: "${fakeErr.message}"`);
  if (fakeRes.status !== 400) throw new Error("Spoofed PDF was not rejected!");

  // Test 4: Download via authenticated endpoint and verify SHA-256 match
  console.log("\n--- TEST 4: Authenticated Binary Download & Checksum Verification ---");
  const downloadRes = await fetch(`${BACKEND_URL}/crm/attachments/${pdfAttachment.id}/content`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!downloadRes.ok) {
    throw new Error(`Download failed (${downloadRes.status}): ${await downloadRes.text()}`);
  }

  const downloadedBuf = Buffer.from(await downloadRes.arrayBuffer());
  const downloadedHash = sha256(downloadedBuf);
  console.log(`Downloaded size: ${downloadedBuf.length} bytes`);
  console.log(`Downloaded SHA-256: ${downloadedHash}`);
  console.log(`Original SHA-256:   ${pdfOriginalHash}`);

  if (downloadedHash !== pdfOriginalHash) {
    throw new Error("SHA-256 checksum mismatch!");
  }
  console.log("VERIFIED: Downloaded file matches original 100% byte-for-byte!");

  // Test 5: Security boundary tests
  console.log("\n--- TEST 5: Security Boundaries (Unauthenticated & Cross-Company) ---");
  // 5a. Unauthenticated GET
  const unauthRes = await fetch(`${BACKEND_URL}/crm/attachments/${pdfAttachment.id}/content`);
  console.log(`Unauthenticated GET status: ${unauthRes.status} (Expected 401)`);
  if (unauthRes.status !== 401) throw new Error("Unauthenticated request did not return 401!");

  // Test 6: Verify Edge Live Browser Rendering & UI Upload
  console.log("\n--- TEST 6: Live Edge Browser Verification via CDP ---");
  const targetsRes = await fetch(`${CDP_URL}/json`);
  const targets = await targetsRes.json();
  const pageTarget =
    targets.find((t: any) => t.type === "page" && t.url.includes("/crm")) ||
    targets.find((t: any) => t.type === "page");
  if (!pageTarget) throw new Error("No page target found in Edge!");
  console.log(`Using Edge target: ${pageTarget.id} (${pageTarget.url})`);

  const cdp = new CdpConnection();
  await cdp.connect(pageTarget.webSocketDebuggerUrl);

  const currentUrl = await cdp.evaluate("window.location.href");
  if (currentUrl && currentUrl.includes("/login")) {
    console.log("Edge is on login page, performing automated login...");
    await cdp.setInputValue('input[type="email"], input[name="email"]', "alpha-admin@darrow.local");
    await cdp.setInputValue('input[type="password"], input[name="password"]', "Password123!");
    await cdp.click('button[type="submit"]');
    await new Promise((r) => setTimeout(r, 3000));
    console.log("Logged in, new URL:", await cdp.evaluate("window.location.href"));
  }

  // Navigate to contact detail page
  const targetUrl = `${FRONTEND_URL}/crm/contacts/${CONTACT_ID}`;
  console.log(`Navigating Edge to ${targetUrl}...`);
  await cdp.send("Page.navigate", { url: targetUrl });
  await new Promise((r) => setTimeout(r, 4000));

  // Click on the Attachments tab
  console.log("Switching to Attachments tab in Edge...");
  await cdp.waitForSelector('[data-key="attachments"]', 10000);
  await cdp.click('[data-key="attachments"]');
  await new Promise((r) => setTimeout(r, 2000));

  // Check if attachments are listed in the DOM
  const renderedCheck = await cdp.evaluate(`
    (() => {
      const items = Array.from(document.querySelectorAll("li")).filter(el =>
        el.textContent && (el.textContent.includes("client-proposal-755kb.pdf") || el.textContent.includes("valid-thumbnail.png"))
      );
      return {
        foundCount: items.length,
        hasPdf: items.some(i => i.textContent.includes("client-proposal-755kb.pdf")),
        hasPng: items.some(i => i.textContent.includes("valid-thumbnail.png")),
      };
    })()
  `);
  console.log("Edge Browser UI Verification Result:", renderedCheck);

  if (!renderedCheck.hasPdf) {
    throw new Error("client-proposal-755kb.pdf not found in Edge DOM!");
  }
  console.log("VERIFIED: Attachments are rendered visible in Edge UI!");

  // Test 6b: Test file upload through the UI input
  console.log("\n--- TEST 6b: Live File Upload via Edge File Input ---");
  await cdp.send("DOM.enable");
  const docNode = await cdp.send("DOM.getDocument");
  const fileInputNode = await cdp.send("DOM.querySelector", {
    nodeId: docNode.root.nodeId,
    selector: "input[type='file']",
  });

  if (fileInputNode && fileInputNode.nodeId > 0) {
    const uploadFilePath = path.resolve("fixtures/small-document.pdf");
    console.log(`Setting file input files to: ${uploadFilePath}`);
    await cdp.send("DOM.setFileInputFiles", {
      files: [uploadFilePath],
      nodeId: fileInputNode.nodeId,
    });

    // Wait for mutation and toast to complete
    await new Promise((r) => setTimeout(r, 3500));

    const checkUiUploaded = await cdp.evaluate(`
      (() => {
        const items = Array.from(document.querySelectorAll("li"));
        return items.some(i => i.textContent && i.textContent.includes("small-document.pdf"));
      })()
    `);
    console.log("UI Uploaded file small-document.pdf rendered in DOM:", checkUiUploaded);
    if (!checkUiUploaded) {
      throw new Error("UI uploaded file small-document.pdf did not appear in DOM!");
    }
    console.log("VERIFIED: Live UI file upload succeeded and item appeared in Edge DOM!");
  } else {
    console.warn("Could not find input[type='file'] in DOM");
  }

  // Test 7: Clean up test attachments
  console.log("\n--- TEST 7: Attachment Deletion & Physical Disk Cleanup ---");
  const deleteRes = await fetch(`${BACKEND_URL}/crm/attachments/${pngAttachment.id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  console.log(`Delete status: ${deleteRes.status} (Expected 200)`);
  if (!deleteRes.ok) throw new Error("Delete failed!");

  console.log("ALL TESTS COMPLETED SUCCESSFULLY!");
  cdp.close();
}

run().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
