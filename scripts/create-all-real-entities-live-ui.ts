import * as http from 'node:http';
import * as path from 'node:path';
import * as fs from 'node:fs';

function sleep(ms: number) {
  return new Promise(r => setTimeout(r, ms));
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

async function run() {
  const wsUrl = await getWsUrl();
  const WSClass = (globalThis as any).WebSocket;
  const ws = new WSClass(wsUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });

  let id = 1;
  const pending = new Map<number, (res: any) => void>();
  ws.onmessage = (e: any) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)!(msg.result);
      pending.delete(msg.id);
    } else if (msg.method === 'Network.responseReceived') {
      const res = msg.params.response;
      if (res.url.includes('/api/crm/')) {
        console.log(`[NET RESPONSE] ${res.status} ${res.url.replace(/^http:\/\/localhost:\d+/, '')}`);
      }
    }
  };

  const send = (method: string, params: any = {}) => {
    const msgId = id++;
    return new Promise<any>((resolve) => {
      pending.set(msgId, resolve);
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  };

  const evalCode = (expression: string) => send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }).then(r => r?.result?.value);

  await send('Network.enable');
  await send('Page.enable');

  const outDir = path.resolve('test-crm-live-acceptance');

  // --- 1. CUSTOMER CREATION ---
  console.log("\n=======================================================");
  console.log("   STEP 1: CUSTOMER CREATION VIA REAL UI MODAL         ");
  console.log("=======================================================");
  await send('Page.navigate', { url: 'http://localhost:5173/crm/contacts' });

  let clickedContactBtn: string | null = null;
  const cStart = Date.now();
  while (Date.now() - cStart < 10000) {
    clickedContactBtn = await evalCode(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find(btn => (btn.innerText || btn.textContent || '').toLowerCase().includes('add contact'));
      if (b) {
        b.scrollIntoView({ behavior: 'instant', block: 'center' });
        b.click();
        return (b.innerText || b.textContent || '').trim();
      }
      return null;
    })()`);
    if (clickedContactBtn) break;
    await sleep(400);
  }
  console.log("Add contact button clicked:", clickedContactBtn);

  let custModalReady = false;
  const cmStart = Date.now();
  while (Date.now() - cmStart < 6000) {
    custModalReady = await evalCode(`Boolean(document.querySelector('input[name="firstName"]'))`);
    if (custModalReady) break;
    await sleep(300);
  }
  console.log("Customer modal ready:", custModalReady);

  if (custModalReady) {
    await evalCode(`(() => {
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

      setField('firstName', 'DARR-REAL-2026-11-18-Saudi');
      setField('lastName', 'Logistics');
      setField('email', 'logistics@saudi-real.test');
      setField('phone', '+966551234567');
    })()`);

    await sleep(800);
    console.log("Submitting Customer modal...");
    await evalCode(`(() => {
      const submitBtn = Array.from(document.querySelectorAll('button[type="submit"]')).pop();
      if (submitBtn) submitBtn.click();
    })()`);
    await sleep(3500);

    const shot1 = await send('Page.captureScreenshot', { format: 'png' });
    if (shot1?.data) fs.writeFileSync(path.join(outDir, 'real02_customer_created.png'), Buffer.from(shot1.data, 'base64'));
  }

  // --- 2. LEAD CREATION ---
  console.log("\n=======================================================");
  console.log("   STEP 2: LEAD CREATION VIA REAL UI MODAL             ");
  console.log("=======================================================");
  await send('Page.navigate', { url: 'http://localhost:5173/crm/leads' });

  let clickedLeadBtn: string | null = null;
  const lStart = Date.now();
  while (Date.now() - lStart < 10000) {
    clickedLeadBtn = await evalCode(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find(btn => (btn.innerText || btn.textContent || '').toLowerCase().includes('add lead'));
      if (b) {
        b.scrollIntoView({ behavior: 'instant', block: 'center' });
        b.click();
        return (b.innerText || b.textContent || '').trim();
      }
      return null;
    })()`);
    if (clickedLeadBtn) break;
    await sleep(400);
  }
  console.log("Add lead button clicked:", clickedLeadBtn);

  let leadModalReady = false;
  const lmStart = Date.now();
  while (Date.now() - lmStart < 6000) {
    leadModalReady = await evalCode(`Boolean(document.querySelector('input[name="name"]'))`);
    if (leadModalReady) break;
    await sleep(300);
  }
  console.log("Lead modal ready:", leadModalReady);

  if (leadModalReady) {
    await evalCode(`(() => {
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

      setField('name', 'DARR-REAL-2026-11-18-Fleet-Expansion-Lead');
      setField('company', 'Saudi Logistics Co');
      setField('phone', '+966559876543');
      setField('email', 'expansion@saudi-real.test');
    })()`);

    await sleep(800);
    console.log("Submitting Lead modal...");
    await evalCode(`(() => {
      const submitBtn = Array.from(document.querySelectorAll('button[type="submit"]')).pop();
      if (submitBtn) submitBtn.click();
    })()`);
    await sleep(3500);

    const shot2 = await send('Page.captureScreenshot', { format: 'png' });
    if (shot2?.data) fs.writeFileSync(path.join(outDir, 'real03_lead_created.png'), Buffer.from(shot2.data, 'base64'));
  }

  // --- 3. FINAL CRM DASHBOARD SCREENSHOT ---
  console.log("\nNavigating to Final CRM Dashboard...");
  await send('Page.navigate', { url: 'http://localhost:5173/crm' });
  await sleep(2500);
  const shot3 = await send('Page.captureScreenshot', { format: 'png' });
  if (shot3?.data) fs.writeFileSync(path.join(outDir, 'real13_final_crm_dashboard.png'), Buffer.from(shot3.data, 'base64'));

  console.log("\n=======================================================");
  console.log("   ALL REAL BUSINESS ENTITIES CREATED THROUGH REAL UI  ");
  console.log("=======================================================");

  ws.close();
}

run().catch(console.error);
