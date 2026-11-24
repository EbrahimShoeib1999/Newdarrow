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
  private ws: any;
  private nextId = 1;
  private pending = new Map<number, { resolve: Function; reject: Function }>();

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

async function verifyResponsive() {
  const wsUrl = await getWsUrl();
  const cdp = new CdpClient(wsUrl);
  await cdp.connect();

  const viewports = [
    { name: '1920_desktop', width: 1920, height: 1080, mobile: false },
    { name: '1366_laptop', width: 1366, height: 768, mobile: false },
    { name: '768_tablet', width: 768, height: 1024, mobile: true },
    { name: '390_mobile', width: 390, height: 844, mobile: true },
  ];

  console.log("=== RUNNING RESPONSIVE VIEWPORT CHECKS ===");

  for (const vp of viewports) {
    console.log(`Setting viewport: ${vp.name} (${vp.width}x${vp.height})...`);
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 1,
      mobile: vp.mobile,
    });

    await new Promise(r => setTimeout(r, 1000));

    // Check for horizontal overflow
    const overflowCheck = await cdp.send('Runtime.evaluate', {
      expression: `({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        hasHorizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
      })`,
      returnByValue: true,
    });

    const metrics = overflowCheck.result?.value;
    console.log(`  [${vp.name}] clientWidth: ${metrics.clientWidth}, scrollWidth: ${metrics.scrollWidth}, overflow: ${metrics.hasHorizontalOverflow}`);

    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const fs = await import('fs');
    fs.writeFileSync(`test-crm-live-acceptance/responsive_${vp.name}.png`, Buffer.from(shot.data, 'base64'));
    console.log(`  Saved screenshot: test-crm-live-acceptance/responsive_${vp.name}.png`);
  }

  // Reset viewport
  await cdp.send('Emulation.clearDeviceMetricsOverride');
  console.log("Viewport reset to normal.");
  cdp.close();
}

verifyResponsive().catch(console.error);
