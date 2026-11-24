import * as http from 'node:http';
import * as path from 'node:path';
import * as fs from 'node:fs';

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getWsUrl(): Promise<string> {
  return new Promise((resolve, reject) => {
    http.get('http://127.0.0.1:9334/json', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const targets = JSON.parse(data) as any[];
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
  public pending = new Map<number, (res: any) => void>();

  async connect(wsUrl: string) {
    const WSClass = (globalThis as any).WebSocket;
    this.ws = new WSClass(wsUrl);
    await new Promise((r, j) => { this.ws.onopen = r; this.ws.onerror = j; });

    this.ws.onmessage = (event: any) => {
      const msg = JSON.parse(event.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        this.pending.get(msg.id)!(msg.result);
        this.pending.delete(msg.id);
      } else if (msg.method === 'Network.responseReceived') {
        const res = msg.params.response;
        if (res.url.includes('/api/crm/')) {
          console.log(`[NET RESPONSE] ${res.status} ${res.url.replace(/^http:\/\/localhost:\d+/, '')}`);
        }
      } else if (msg.method === 'Runtime.consoleAPICalled') {
        const text = (msg.params.args || []).map((a: any) => a.value || JSON.stringify(a)).join(' ');
        if (msg.params.type === 'error' && !text.includes('favicon')) {
          console.log(`[CONSOLE ERR] ${text}`);
        }
      }
    };
  }

  async send(method: string, params: any = {}): Promise<any> {
    const id = this.nextId++;
    return new Promise((resolve) => {
      this.pending.set(id, resolve);
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression: string): Promise<any> {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    return res?.result?.value;
  }

  close() {
    this.ws.close();
  }
}

const outDir = path.resolve('test-crm-live-acceptance');

async function main() {
  const wsUrl = await getWsUrl();
  const cdp = new CDPClient();
  await cdp.connect(wsUrl);

  await cdp.send('Network.enable');
  await cdp.send('Page.enable');

  const customerId = 'cmwm9qsr6000fvyro0nmply2q';
  const leadId = 'cmwm9qz5u000jvyrowp6p6y8d';

  // 1. Customer Edit:
  console.log("\n--- Testing Customer Edit via 'Edit contact' button ---");
  await cdp.send('Page.navigate', { url: `http://localhost:5173/crm/contacts/${customerId}` });
  await sleep(2500);

  const editBtnClicked = await cdp.evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btn = btns.find(b => (b.innerText || b.textContent || '').trim().toLowerCase() === 'edit contact');
    if (btn) {
      btn.click();
      return btn.innerText || btn.textContent;
    }
    return null;
  })()`);
  console.log("Customer Edit button clicked:", editBtnClicked);
  await sleep(1500);

  console.log("Setting customer phone and city in modal...");
  await cdp.evaluate(`(() => {
    function setField(name, val) {
      const el = document.querySelector(\`input[name="\${name}"]\`);
      if (!el) return false;
      el.focus();
      const proto = Object.getPrototypeOf(el);
      const desc = Object.getOwnPropertyDescriptor(proto, 'value') || Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
      if (desc && desc.set) {
        desc.set.call(el, val);
      } else {
        el.value = val;
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }

    setField('phone', '+966551239999');
    setField('city', 'Riyadh');
  })()`);
  await sleep(800);

  console.log("Submitting Customer modal...");
  await cdp.evaluate(`(() => {
    const submitBtns = Array.from(document.querySelectorAll('button[type="submit"]'));
    if (submitBtns.length > 0) submitBtns[submitBtns.length - 1].click();
  })()`);
  await sleep(3500);

  // 2. Note Creation:
  console.log("\n--- Testing Note Creation on Customer ---");
  await cdp.evaluate(`(() => {
    const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
    const notesTab = tabs.find(t => (t.innerText || t.textContent || '').toLowerCase().includes('notes'));
    if (notesTab) notesTab.click();
  })()`);
  await sleep(1500);

  const noteContent = 'DARR-REAL-2026-11-18 Executive audit meeting completed successfully';
  console.log("Entering note text...");
  await cdp.evaluate(`(() => {
    const ta = document.querySelector('textarea');
    if (ta) {
      ta.focus();
      const proto = Object.getPrototypeOf(ta);
      const desc = Object.getOwnPropertyDescriptor(proto, 'value') || Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
      if (desc && desc.set) desc.set.call(ta, ${JSON.stringify(noteContent)});
      else ta.value = ${JSON.stringify(noteContent)};
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      ta.dispatchEvent(new Event('change', { bubbles: true }));
    }
  })()`);
  await sleep(800);

  console.log("Clicking 'Add note' button...");
  await cdp.evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const addBtn = btns.find(b => (b.innerText || b.textContent || '').trim().toLowerCase() === 'add note');
    if (addBtn) addBtn.click();
  })()`);
  await sleep(3500);

  // 3. Lead Stage Transition:
  console.log("\n--- Testing Lead Stage Transition on Stage Bar ---");
  await cdp.send('Page.navigate', { url: `http://localhost:5173/crm/leads/${leadId}` });
  await sleep(2500);

  console.log("Clicking 'Qualified' stage button...");
  const leadStageClicked = await cdp.evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const qualifiedBtn = btns.find(b => (b.innerText || b.textContent || '').trim().toLowerCase() === 'qualified');
    if (qualifiedBtn) {
      qualifiedBtn.click();
      return qualifiedBtn.innerText || qualifiedBtn.textContent;
    }
    return null;
  })()`);
  console.log("Lead Stage button clicked:", leadStageClicked);
  await sleep(3500);

  // 4. Public Report Test:
  console.log("\n--- Testing Public Client Report Page ---");
  await cdp.send('Page.navigate', { url: 'http://localhost:5173/public/report/company-alpha-101/cmwm7ghcf000lvyogs05c28sj' });
  await sleep(3000);

  const publicText = await cdp.evaluate('document.body.innerText');
  console.log("Public Report Page Text Preview:", publicText.substring(0, 300).replace(/\n+/g, ' '));

  const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
  if (shot?.data) fs.writeFileSync(path.join(outDir, 'phase2_10_public_report_view.png'), Buffer.from(shot.data, 'base64'));

  cdp.close();
}

main().catch(console.error);
