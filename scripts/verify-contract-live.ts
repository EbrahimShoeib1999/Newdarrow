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
  public networkLogs: { method: string; url: string; status?: number; payload?: string; responseBody?: string }[] = [];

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
          this.networkLogs.push({ method: req.method, url: req.url, payload: req.postData });
          console.log(`[NET >>] ${req.method} ${req.url}`);
        }
      } else if (msg.method === 'Network.responseReceived') {
        const res = msg.params.response;
        if (res.url.includes('/contracts') || res.url.includes('/tasks')) {
          console.log(`[NET <<] ${res.status} ${res.url}`);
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

  close() {
    this.ws.close();
  }
}

async function verifyContractLive() {
  console.log("=== VERIFYING CONTRACT BUILDER & TASK CONVERSION FROM LIVE UI ===");
  const wsUrl = await getWsUrl();
  const cdp = new CDPClient();
  await cdp.connect(wsUrl);

  await cdp.send('Network.enable');
  await cdp.send('Console.enable');

  await cdp.send('Page.navigate', { url: 'http://localhost:5173/crm/contracts' });
  await sleep(2500);

  // 1. Fill client party name
  console.log("Setting client name in SimplePartyFields...");
  const fillRes = await cdp.evaluate(`(() => {
    const inputs = Array.from(document.querySelectorAll('input'));
    // Look for client party fields
    // Often placeholder is 'اسم الطرف / المؤسسة' or similar
    const nameInput = inputs.find(i => i.placeholder?.includes('الاسم') || i.placeholder?.includes('الطرف') || i.placeholder?.includes('مؤسسة') || i.placeholder?.includes('العميل')) || inputs[0];
    if (nameInput) {
      nameInput.focus();
      const proto = Object.getPrototypeOf(nameInput);
      const desc = Object.getOwnPropertyDescriptor(proto, 'value') || Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
      if (desc && desc.set) {
        desc.set.call(nameInput, 'شركة الفهد للتقنية (E2E-2026-11-18)');
      } else {
        nameInput.value = 'شركة الفهد للتقنية (E2E-2026-11-18)';
      }
      nameInput.dispatchEvent(new Event('input', { bubbles: true }));
      nameInput.dispatchEvent(new Event('change', { bubbles: true }));
      return { success: true, placeholder: nameInput.placeholder, value: nameInput.value };
    }
    return { success: false, inputs: inputs.map(i => ({ placeholder: i.placeholder, type: i.type, name: i.name })) };
  })()`);
  console.log("Fill result:", fillRes);

  await sleep(1000);

  // 2. Click Save Contract
  console.log("Clicking Save Contract button...");
  const saveRes = await cdp.evaluate(`(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const saveBtn = buttons.find(b => b.textContent?.includes('حفظ العقد') || b.textContent?.includes('حفظ وتحديث') || b.textContent?.includes('حفظ'));
    if (saveBtn) {
      saveBtn.scrollIntoView({ behavior: 'instant', block: 'center' });
      saveBtn.click();
      return { clicked: true, text: saveBtn.textContent.trim() };
    }
    return { clicked: false, buttons: buttons.map(b => b.textContent.trim()).filter(Boolean).slice(0, 10) };
  })()`);
  console.log("Save click result:", saveRes);

  await sleep(3000);

  // 3. Click "ترحيل الخدمات إلى مهام" (Convert services to tasks)
  console.log("Clicking 'ترحيل الخدمات إلى مهام' button...");
  const convertRes = await cdp.evaluate(`(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent?.includes('ترحيل الخدمات') || b.textContent?.includes('تحويل إلى مهام') || b.textContent?.includes('ترحيل'));
    if (btn) {
      btn.scrollIntoView({ behavior: 'instant', block: 'center' });
      btn.click();
      return { clicked: true, text: btn.textContent.trim() };
    }
    return { clicked: false, buttons: buttons.map(b => b.textContent.trim()).filter(Boolean).slice(0, 10) };
  })()`);
  console.log("Convert click result:", convertRes);

  await sleep(4000);

  // Capture screenshot of the verified result
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const outPath = path.resolve('test-crm-live-acceptance/contract_task_conversion_verified.png');
  fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
  console.log(`Saved verification screenshot: ${outPath}`);

  // Check UI state
  const stateCheck = await cdp.evaluate(`(() => {
    return {
      textContainsConverted: document.body.innerText.includes('تم ترحيل') || document.body.innerText.includes('مرحلة') || document.body.innerText.includes('المهام'),
      textContainsError: document.body.innerText.includes('400') || document.body.innerText.includes('Bad Request'),
      pageTitle: document.title,
    };
  })()`);
  console.log("Final UI State Check:", stateCheck);

  cdp.close();
}

verifyContractLive().catch(console.error);
