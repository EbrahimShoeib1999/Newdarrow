import * as http from 'node:http';

async function getWsUrl(): Promise<string> {
  return new Promise((resolve, reject) => {
    http.get('http://127.0.0.1:9334/json', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const targets = JSON.parse(data) as any[];
        const page = targets.find(t => t.type === 'page' && !t.url.startsWith('devtools://') && !t.url.startsWith('edge://'));
        resolve(page.webSocketDebuggerUrl);
      });
    }).on('error', reject);
  });
}

async function run() {
  const wsUrl = await getWsUrl();
  const WSClass = (globalThis as any).WebSocket;
  const ws = new WSClass(wsUrl);
  await new Promise(r => ws.onopen = r);

  let id = 1;
  const send = (method: string, params: any = {}) => new Promise<any>(resolve => {
    const msgId = id++;
    const handler = (e: any) => {
      const msg = JSON.parse(e.data);
      if (msg.id === msgId) {
        ws.removeEventListener('message', handler);
        resolve(msg.result);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });

  await send('Page.navigate', { url: 'http://localhost:5173/crm/leads/cmwm9qz5u000jvyrowp6p6y8d' });
  await new Promise(r => setTimeout(r, 2500));

  const info = await send('Runtime.evaluate', {
    expression: `(() => {
      const btns = Array.from(document.querySelectorAll('button')).map(b => ({ text: b.textContent.trim(), disabled: b.disabled }));
      return { btns };
    })()`,
    returnByValue: true
  });
  console.log('Buttons on Lead Detail:', JSON.stringify(info.result.value, null, 2));

  // Click qualified or contacted
  const clicked = await send('Runtime.evaluate', {
    expression: `(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const q = btns.find(b => b.textContent.includes('Qualified') || b.textContent.includes('Contacted') || b.textContent.includes('QUALIFIED'));
      if (q) {
        q.click();
        return q.textContent.trim();
      }
      return null;
    })()`,
    returnByValue: true
  });
  console.log('Stage clicked:', clicked.result.value);

  await new Promise(r => setTimeout(r, 3000));
  ws.close();
}

run().catch(console.error);
