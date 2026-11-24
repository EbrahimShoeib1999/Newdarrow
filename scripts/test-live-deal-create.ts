import * as http from 'node:http';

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
      if (res.url.includes('/api/crm/deals')) {
        console.log(`[NET RESPONSE] ${res.status} ${res.url}`);
      }
    } else if (msg.method === 'Runtime.consoleAPICalled') {
      const text = (msg.params.args || []).map((a: any) => a.value || JSON.stringify(a)).join(' ');
      if (msg.params.type === 'error') console.log(`[CONSOLE ERR] ${text}`);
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
  await send('Console.enable');

  await send('Page.navigate', { url: 'http://localhost:5173/crm/deals' });

  console.log("Waiting for Add deal button to appear...");
  let clickedBtn: string | null = null;
  const start = Date.now();
  while (Date.now() - start < 10000) {
    clickedBtn = await evalCode(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find(btn => (btn.innerText || btn.textContent || '').toLowerCase().includes('add deal'));
      if (b) {
        b.scrollIntoView({ behavior: 'instant', block: 'center' });
        b.click();
        return (b.innerText || b.textContent || '').trim();
      }
      return null;
    })()`);
    if (clickedBtn) break;
    await new Promise(r => setTimeout(r, 400));
  }
  console.log("Add deal button clicked:", clickedBtn);

  // Wait for modal input to appear
  console.log("Waiting for modal inputs...");
  let modalFound = false;
  const mStart = Date.now();
  while (Date.now() - mStart < 6000) {
    modalFound = await evalCode(`Boolean(document.querySelector('input[name="title"]'))`);
    if (modalFound) break;
    await new Promise(r => setTimeout(r, 300));
  }
  console.log("Modal input found:", modalFound);

  if (modalFound) {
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

      setField('title', 'DARR-REAL-2026-11-18-Fleet-Contract-2026');
      setField('amount', '345000');
    })()`);

    await new Promise(r => setTimeout(r, 800));

    console.log("Clicking submit in Deal modal...");
    await evalCode(`(() => {
      const submitBtn = Array.from(document.querySelectorAll('button[type="submit"]')).pop();
      if (submitBtn) submitBtn.click();
    })()`);

    await new Promise(r => setTimeout(r, 3500));
  }

  ws.close();
}

run().catch(console.error);
