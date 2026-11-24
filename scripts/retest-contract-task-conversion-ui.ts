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
  public networkTraffic: { method: string; url: string; status?: number; payload?: string; responseBody?: string }[] = [];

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
        if (req.url.includes('/contracts') || req.url.includes('/tasks')) {
          this.networkTraffic.push({ method: req.method, url: req.url, payload: req.postData });
          console.log(`[NETWORK >>] ${req.method} ${req.url}`);
          if (req.postData) console.log(`  Payload: ${req.postData.slice(0, 150)}...`);
        }
      } else if (msg.method === 'Network.responseReceived') {
        const res = msg.params.response;
        if (res.url.includes('/contracts') || res.url.includes('/tasks')) {
          console.log(`[NETWORK <<] ${res.status} ${res.url}`);
        }
      } else if (msg.method === 'Runtime.consoleAPICalled') {
        const text = (msg.params.args || []).map((a: any) => a.value || JSON.stringify(a)).join(' ');
        if (text.includes('contract') || text.includes('Error') || text.includes('400') || text.includes('task')) {
          console.log(`[CONSOLE] ${text}`);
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

  async waitForSelector(selector: string, timeoutMs = 15000): Promise<boolean> {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const exists = await this.evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
      if (exists) return true;
      await sleep(250);
    }
    return false;
  }

  close() {
    this.ws.close();
  }
}

async function run() {
  console.log("===============================================================================");
  console.log("   D-ARROW PRIORITY RETEST: CONTRACT AUTO-SAVE & TASK CONVERSION FROM UI       ");
  console.log("===============================================================================\n");

  const wsUrl = await getWsUrl();
  const cdp = new CDPClient();
  await cdp.connect(wsUrl);

  await cdp.send('Network.enable');
  await cdp.send('Console.enable');

  console.log("Waiting for Contract Builder form input to be ready...");
  const inputReady = await cdp.waitForSelector('input[aria-label="Name / company"]', 15000);
  console.log("Input ready:", inputReady);

  // Fill Client Name
  console.log("1. Entering client name 'E2E-2026-11-18-Client-Alpha' via UI...");
  const fillResult = await cdp.evaluate(`(() => {
    const input = document.querySelector('input[aria-label="Name / company"]');
    if (!input) return { success: false, reason: 'input not found' };
    input.focus();
    const proto = Object.getPrototypeOf(input);
    const desc = Object.getOwnPropertyDescriptor(proto, 'value') || Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    if (desc && desc.set) {
      desc.set.call(input, 'E2E-2026-11-18-Client-Alpha');
    } else {
      input.value = 'E2E-2026-11-18-Client-Alpha';
    }
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return { success: true, value: input.value };
  })()`);
  console.log("Fill client result:", fillResult);

  await sleep(800);

  // Capture screenshot before conversion
  const shot1 = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('test-crm-live-acceptance/01_contract_before_convert.png', Buffer.from(shot1.data, 'base64'));
  console.log("Captured test-crm-live-acceptance/01_contract_before_convert.png");

  // Click "Convert Services to Department Tasks" directly
  // This triggers: persistContract() auto-save -> Task conversion -> update contract
  console.log("2. Clicking 'Convert Services to Department Tasks' button...");
  const clickResult = await cdp.evaluate(`(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent.includes('Convert Services to Department Tasks') || b.textContent.includes('ترحيل الخدمات إلى مهام'));
    if (!btn) return { clicked: false, buttons: buttons.map(b => b.textContent.trim()).filter(Boolean) };
    btn.scrollIntoView({ behavior: 'instant', block: 'center' });
    btn.click();
    return { clicked: true, text: btn.textContent.trim() };
  })()`);
  console.log("Convert button click:", clickResult);

  // Wait for auto-save and task conversion to finish
  console.log("Waiting for network operations to complete...");
  await sleep(6000);

  // Capture screenshot after conversion
  const shot2 = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('test-crm-live-acceptance/02_contract_after_convert.png', Buffer.from(shot2.data, 'base64'));
  console.log("Captured test-crm-live-acceptance/02_contract_after_convert.png");

  // Check UI state after conversion
  const verifyResult = await cdp.evaluate(`(() => {
    const text = document.body.innerText;
    return {
      hasSuccessBanner: text.includes('successfully migrated') || text.includes('تم ترحيل') || text.includes('Converted'),
      hasError: text.includes('400') || text.includes('Failed to auto-save') || text.includes('فشل حفظ العقد'),
      buttonsAfter: Array.from(document.querySelectorAll('button')).map(b => b.textContent.trim()).filter(Boolean)
    };
  })()`);
  console.log("\nUI Verification Result:", verifyResult);

  console.log("\nCaptured Network Traffic during auto-save & conversion:");
  cdp.networkTraffic.forEach((t, i) => {
    console.log(`  [${i + 1}] ${t.method} ${t.url}`);
  });

  cdp.close();
}

run().catch(console.error);
