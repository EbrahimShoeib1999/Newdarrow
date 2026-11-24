import http from 'http';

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
          const page = targets.find(t => t.type === 'page' && !t.url.startsWith('devtools://'));
          if (!page) throw new Error('No page target found');
          resolve(page.webSocketDebuggerUrl);
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

class CdpClient {
  public ws: any;
  private nextId = 1;
  public pending = new Map<number, { resolve: Function; reject: Function }>();

  constructor(private wsUrl: string) {}

  async connect() {
    return new Promise((resolve, reject) => {
      // @ts-ignore
      this.ws = new globalThis.WebSocket(this.wsUrl);
      this.ws.onopen = () => resolve(true);
      this.ws.onerror = (e: any) => reject(e);
      this.ws.onmessage = (msg: any) => {
        const parsed = JSON.parse(msg.data);
        if (parsed.id && this.pending.has(parsed.id)) {
          const { resolve, reject } = this.pending.get(parsed.id)!;
          this.pending.delete(parsed.id);
          if (parsed.error) reject(parsed.error);
          else resolve(parsed.result);
        }
        if (parsed.method === 'Network.requestWillBeSent') {
          const req = parsed.params.request;
          if (req.url.includes('/contracts')) {
            console.log(`[CDP Network >>] ${req.method} ${req.url}`);
            if (req.postData) console.log(`  Payload: ${req.postData.slice(0, 300)}...`);
          }
        }
        if (parsed.method === 'Network.responseReceived') {
          const res = parsed.params.response;
          if (res.url.includes('/contracts')) {
            console.log(`[CDP Network <<] ${res.status} ${res.url}`);
          }
        }
        if (parsed.method === 'Network.loadingFinished') {
          // Can fetch response body if needed
        }
        if (parsed.method === 'Runtime.consoleAPICalled') {
          const text = parsed.params.args.map((a: any) => a.value || JSON.stringify(a)).join(' ');
          if (text.includes('contract') || text.includes('Error') || text.includes('400')) {
            console.log(`[CDP Console] ${text}`);
          }
        }
      };
    });
  }

  async send(method: string, params: any = {}): Promise<any> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.ws.close();
  }
}

async function reproduce() {
  const wsUrl = await getWsUrl();
  const cdp = new CdpClient(wsUrl);
  await cdp.connect();

  await cdp.send('Network.enable');
  await cdp.send('Console.enable');

  console.log("Navigating to http://localhost:5173/crm/contracts...");
  await cdp.send('Page.navigate', { url: 'http://localhost:5173/crm/contracts' });
  await new Promise(r => setTimeout(r, 2000));

  // Click on new contract / contract builder button
  console.log("Looking for Contract Builder or Create Contract button...");
  const evalRes = await cdp.send('Runtime.evaluate', {
    expression: `(() => {
      const links = Array.from(document.querySelectorAll('a, button'));
      const target = links.find(el => el.textContent.includes('إنشاء عقد') || el.textContent.includes('عقد جديد') || el.href?.includes('/contracts/new') || el.textContent.includes('نموذج العقد') || el.textContent.includes('إنشاء'));
      if (target) {
        target.click();
        return { clicked: true, text: target.textContent.trim(), tag: target.tagName, href: target.href };
      }
      return { clicked: false, available: links.map(l => l.textContent.trim()).filter(Boolean).slice(0, 10) };
    })()`,
    returnByValue: true,
  });
  console.log("Click result:", evalRes.result?.value);

  await new Promise(r => setTimeout(r, 2000));

  // If not navigated yet, directly navigate to contract builder form if route exists
  const currentUrl = await cdp.send('Runtime.evaluate', {
    expression: 'window.location.href',
    returnByValue: true,
  });
  console.log("Current URL:", currentUrl.result?.value);

  cdp.close();
}

reproduce().catch(console.error);
