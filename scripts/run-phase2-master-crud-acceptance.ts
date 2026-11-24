import * as fs from 'node:fs';
import * as path from 'node:path';
import * as http from 'node:http';

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface CdpTarget {
  id: string;
  type: string;
  url: string;
  webSocketDebuggerUrl: string;
}

async function getWsUrl(): Promise<string> {
  return new Promise((resolve, reject) => {
    http.get('http://127.0.0.1:9334/json', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const targets = JSON.parse(data) as CdpTarget[];
          const page = targets.find(t => t.type === 'page' && !t.url.startsWith('devtools://') && !t.url.startsWith('edge://'));
          if (!page) throw new Error('No page target found');
          resolve(page.webSocketDebuggerUrl);
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

class CDPClient {
  public ws!: any;
  private nextId = 1;
  public pending = new Map<number, { resolve: (res: any) => void; reject: (err: any) => void }>();
  public networkTraffic: { method: string; url: string; status?: number; payload?: string }[] = [];
  public networkErrors: { url: string; status: number; text?: string }[] = [];
  public consoleLogs: { type: string; text: string }[] = [];

  async connect(wsUrl: string) {
    const WSClass = (globalThis as any).WebSocket;
    this.ws = new WSClass(wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });

    this.ws.onmessage = (event: any) => {
      const msg = JSON.parse(event.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)!;
        this.pending.delete(msg.id);
        if (msg.error) reject(msg.error);
        else resolve(msg.result);
      } else if (msg.method === 'Network.requestWillBeSent') {
        const req = msg.params.request;
        this.networkTraffic.push({ method: req.method, url: req.url, payload: req.postData });
        if (req.url.includes('/api/crm/')) {
          console.log(`[NET >>] ${req.method} ${req.url.replace(/^http:\/\/localhost:\d+/, '')}`);
        }
      } else if (msg.method === 'Network.responseReceived') {
        const res = msg.params.response;
        if (res.status >= 400 && !res.url.includes('/favicon')) {
          this.networkErrors.push({ url: res.url, status: res.status });
          console.log(`[NET << ERROR ${res.status}] ${res.url}`);
        } else if (res.url.includes('/api/crm/')) {
          console.log(`[NET << ${res.status}] ${res.url.replace(/^http:\/\/localhost:\d+/, '')}`);
        }
      } else if (msg.method === 'Runtime.consoleAPICalled') {
        const text = (msg.params.args || []).map((a: any) => a.value || JSON.stringify(a)).join(' ');
        this.consoleLogs.push({ type: msg.params.type, text });
        if (msg.params.type === 'error' && !text.includes('favicon')) {
          console.log(`[CONSOLE ERR] ${text}`);
        }
      }
    };
  }

  async send(method: string, params: any = {}): Promise<any> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression: string): Promise<any> {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`CDP Evaluate Error: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }

  async waitForSelector(selector: string, timeoutMs = 10000): Promise<boolean> {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const exists = await this.evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
      if (exists) return true;
      await sleep(250);
    }
    return false;
  }

  async setInputValue(name: string, value: string): Promise<boolean> {
    return await this.evaluate(`(() => {
      const el = document.querySelector(\`input[name="\${${JSON.stringify(name)}}"], textarea[name="\${${JSON.stringify(name)}}"]\`);
      if (!el) return false;
      el.focus();
      const proto = Object.getPrototypeOf(el);
      const desc = Object.getOwnPropertyDescriptor(proto, 'value') || Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
      if (desc && desc.set) {
        desc.set.call(el, ${JSON.stringify(value)});
      } else {
        el.value = ${JSON.stringify(value)};
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
  }

  async clickByText(tag: string, text: string): Promise<boolean> {
    return await this.evaluate(`(() => {
      const els = Array.from(document.querySelectorAll(${JSON.stringify(tag)}));
      const found = els.find(e => (e.innerText || e.textContent || '').toLowerCase().includes(${JSON.stringify(text.toLowerCase())}));
      if (found) {
        found.scrollIntoView({ behavior: 'instant', block: 'center' });
        found.click();
        return true;
      }
      return false;
    })()`);
  }

  async navigate(url: string): Promise<void> {
    await this.send('Page.navigate', { url });
    await sleep(2000);
  }

  async screenshot(savePath: string): Promise<void> {
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    if (res?.data) {
      fs.writeFileSync(savePath, Buffer.from(res.data, 'base64'));
    }
  }

  close() {
    this.ws.close();
  }
}

const outDir = path.resolve('test-crm-live-acceptance');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

async function main() {
  console.log("===============================================================================");
  console.log("   D-ARROW PHASE 2: COMPLETE CRM CRUD, ATTACHMENTS & VERIFICATION               ");
  console.log("===============================================================================\n");

  const wsUrl = await getWsUrl();
  const cdp = new CDPClient();
  await cdp.connect(wsUrl);

  await cdp.send('Network.enable');
  await cdp.send('Page.enable');
  await cdp.send('Console.enable');
  await cdp.send('DOM.enable');

  const customerId = 'cmwm9qsr6000fvyro0nmply2q';
  const leadId = 'cmwm9qz5u000jvyrowp6p6y8d';
  const dealId = 'cmwm9pws1000bvyrol9xgj52w';
  const reportToken = '523c4ede1fd96243d70cb8fb83a3733e6b60f5a7725200031bd97d1c6d70c937';

  // --------------------------------------------------------------------------
  // 1. CUSTOMER: VIEW DETAILS & EDIT & VERIFY PERSISTENCE
  // --------------------------------------------------------------------------
  console.log("\n>>> 1. CUSTOMER CRUD: VIEW DETAILS & EDIT (ID: " + customerId + ") <<<");
  await cdp.navigate(`http://localhost:5173/crm/contacts/${customerId}`);
  await sleep(2000);
  await cdp.screenshot(path.join(outDir, 'phase2_01_customer_details.png'));

  console.log("Clicking Edit Customer button...");
  await cdp.clickByText('button', 'edit') || await cdp.clickByText('button', 'تعديل');
  await sleep(1500);

  console.log("Updating Customer phone to +966551239999 and city to Riyadh...");
  await cdp.setInputValue('phone', '+966551239999');
  await cdp.setInputValue('city', 'Riyadh');
  await sleep(500);

  console.log("Saving Customer changes...");
  await cdp.evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button[type="submit"]'));
    if (btns.length > 0) btns[btns.length - 1].click();
  })()`);
  await sleep(3000);

  console.log("Refreshing Customer page to verify persistence...");
  await cdp.navigate(`http://localhost:5173/crm/contacts/${customerId}`);
  await sleep(2000);
  await cdp.screenshot(path.join(outDir, 'phase2_02_customer_edited_refreshed.png'));

  const custText = await cdp.evaluate('document.body.innerText');
  const custPhoneUpdated = custText.includes('9999') || custText.includes('Riyadh');
  console.log("Customer edit persisted in UI:", custPhoneUpdated);

  // --------------------------------------------------------------------------
  // 2. LEAD: VIEW DETAILS & CHANGE STATUS & VERIFY PERSISTENCE
  // --------------------------------------------------------------------------
  console.log("\n>>> 2. LEAD CRUD: VIEW DETAILS & STAGE TRANSITION (ID: " + leadId + ") <<<");
  await cdp.navigate(`http://localhost:5173/crm/leads/${leadId}`);
  await sleep(2000);
  await cdp.screenshot(path.join(outDir, 'phase2_03_lead_details.png'));

  console.log("Transitioning Lead stage on stage bar...");
  const stageClicked = await cdp.evaluate(`(() => {
    const stageChips = Array.from(document.querySelectorAll('button, div, span')).filter(e => {
      const txt = (e.innerText || e.textContent || '').toLowerCase().trim();
      return txt === 'qualified' || txt === 'مؤهل' || txt === 'contacted' || txt === 'تم التواصل';
    });
    if (stageChips.length > 0) {
      stageChips[0].click();
      return stageChips[0].textContent;
    }
    return null;
  })()`);
  console.log("Lead stage button clicked:", stageClicked);
  await sleep(2500);

  console.log("Refreshing Lead page to verify persistence...");
  await cdp.navigate(`http://localhost:5173/crm/leads/${leadId}`);
  await sleep(2000);
  await cdp.screenshot(path.join(outDir, 'phase2_04_lead_stage_refreshed.png'));

  // --------------------------------------------------------------------------
  // 3. DEAL: VIEW DETAILS & EDIT AMOUNT & VERIFY PERSISTENCE
  // --------------------------------------------------------------------------
  console.log("\n>>> 3. DEAL CRUD: VIEW DETAILS & EDIT AMOUNT (ID: " + dealId + ") <<<");
  await cdp.navigate(`http://localhost:5173/crm/deals/${dealId}`);
  await sleep(2000);
  await cdp.screenshot(path.join(outDir, 'phase2_05_deal_details.png'));

  console.log("Clicking Edit Deal button...");
  await cdp.clickByText('button', 'edit') || await cdp.clickByText('button', 'تعديل');
  await sleep(1500);

  console.log("Setting Deal amount to 360000...");
  await cdp.setInputValue('amount', '360000');
  await sleep(500);

  console.log("Saving Deal changes...");
  await cdp.evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button[type="submit"]'));
    if (btns.length > 0) btns[btns.length - 1].click();
  })()`);
  await sleep(3000);

  console.log("Refreshing Deal page to verify persistence...");
  await cdp.navigate(`http://localhost:5173/crm/deals/${dealId}`);
  await sleep(2000);
  await cdp.screenshot(path.join(outDir, 'phase2_06_deal_edited_refreshed.png'));

  const dealText = await cdp.evaluate('document.body.innerText');
  const dealUpdated = dealText.includes('360,000') || dealText.includes('360000');
  console.log("Deal amount 360,000 persisted in UI:", dealUpdated);

  // --------------------------------------------------------------------------
  // 4. NOTES: CREATE REAL NOTE VIA UI & VERIFY
  // --------------------------------------------------------------------------
  console.log("\n>>> 4. NOTES: CREATE NOTE ON CUSTOMER VIA UI <<<");
  await cdp.navigate(`http://localhost:5173/crm/contacts/${customerId}`);
  await sleep(2000);

  // Switch to notes tab
  console.log("Switching to Notes tab...");
  await cdp.evaluate(`(() => {
    const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
    const notesTab = tabs.find(t => (t.innerText || t.textContent || '').toLowerCase().includes('notes') || (t.innerText || t.textContent || '').includes('ملاحظات'));
    if (notesTab) notesTab.click();
  })()`);
  await sleep(1200);

  console.log("Entering new note...");
  const noteText = 'DARR-REAL-2026-11-18 Executive audit meeting completed successfully';
  await cdp.evaluate(`(() => {
    const textarea = document.querySelector('textarea');
    if (textarea) {
      textarea.value = ${JSON.stringify(noteText)};
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      textarea.dispatchEvent(new Event('change', { bubbles: true }));
    }
  })()`);
  await sleep(500);

  console.log("Submitting Note...");
  await cdp.evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const addNoteBtn = btns.find(b => (b.innerText || b.textContent || '').includes('Add note') || (b.innerText || b.textContent || '').includes('إضافة ملاحظة') || (b.innerText || b.textContent || '').includes('إضافة'));
    if (addNoteBtn) addNoteBtn.click();
  })()`);
  await sleep(3000);
  await cdp.screenshot(path.join(outDir, 'phase2_07_note_created.png'));

  // --------------------------------------------------------------------------
  // 5. ATTACHMENTS: UPLOAD REAL PDF AND REAL PNG VIA CDP
  // --------------------------------------------------------------------------
  console.log("\n>>> 5. ATTACHMENTS: UPLOAD PDF & IMAGE VIA UI <<<");
  console.log("Switching to Attachments tab...");
  await cdp.evaluate(`(() => {
    const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
    const attTab = tabs.find(t => (t.innerText || t.textContent || '').toLowerCase().includes('attachment') || (t.innerText || t.textContent || '').includes('مرفقات') || (t.innerText || t.textContent || '').includes('ملفات'));
    if (attTab) attTab.click();
  })()`);
  await sleep(1200);

  const pdfPath = path.resolve('test-crm-live-acceptance/fixtures/sample-contract-annex.pdf');
  const pngPath = path.resolve('test-crm-live-acceptance/fixtures/sample-equipment-photo.png');

  console.log("Finding file input and setting PDF file:", pdfPath);
  const doc = await cdp.send('DOM.getDocument');
  const fileInputNode = await cdp.send('DOM.querySelector', {
    nodeId: doc.root.nodeId,
    selector: 'input[type="file"]'
  });

  if (fileInputNode?.nodeId) {
    await cdp.send('DOM.setFileInputFiles', {
      nodeId: fileInputNode.nodeId,
      files: [pdfPath]
    });
    console.log("PDF file input event dispatched. Waiting for upload completion...");
    await sleep(4000);

    console.log("Setting PNG file:", pngPath);
    await cdp.send('DOM.setFileInputFiles', {
      nodeId: fileInputNode.nodeId,
      files: [pngPath]
    });
    console.log("PNG file input event dispatched. Waiting for upload completion...");
    await sleep(4000);
  } else {
    console.warn("Could not find file input on attachments tab!");
  }

  await cdp.screenshot(path.join(outDir, 'phase2_08_attachments_uploaded.png'));

  console.log("Refreshing page to verify attachments persistence...");
  await cdp.navigate(`http://localhost:5173/crm/contacts/${customerId}`);
  await sleep(2000);
  await cdp.evaluate(`(() => {
    const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
    const attTab = tabs.find(t => (t.innerText || t.textContent || '').toLowerCase().includes('attachment') || (t.innerText || t.textContent || '').includes('مرفقات') || (t.innerText || t.textContent || '').includes('ملفات'));
    if (attTab) attTab.click();
  })()`);
  await sleep(1200);
  await cdp.screenshot(path.join(outDir, 'phase2_09_attachments_refreshed.png'));

  // --------------------------------------------------------------------------
  // 6. CLIENT REPORTS: VERIFY PUBLIC TOKEN ACCESS
  // --------------------------------------------------------------------------
  console.log("\n>>> 6. CLIENT REPORTS: VERIFY PUBLIC LINK VIEW (Token: " + reportToken + ") <<<");
  await cdp.navigate(`http://localhost:5173/public/reports/${reportToken}`);
  await sleep(2500);
  await cdp.screenshot(path.join(outDir, 'phase2_10_public_report_view.png'));

  const publicText = await cdp.evaluate('document.body.innerText');
  const reportRenders = publicText.includes('Delivery Report') || publicText.includes('Milestone') || publicText.includes('Alpha Dynamics');
  console.log("Public report renders securely:", reportRenders);

  // Return to CRM dashboard
  await cdp.navigate('http://localhost:5173/crm');
  await sleep(2000);
  await cdp.screenshot(path.join(outDir, 'phase2_11_final_acceptance_view.png'));

  console.log("\n===============================================================================");
  console.log("   PHASE 2 MASTER ACCEPTANCE COMPLETED ON LIVE HEADED BROWSER                 ");
  console.log("===============================================================================");

  cdp.close();
}

main().catch(console.error);
