import http from 'http';

interface CdpTarget {
  id: string;
  type: string;
  url: string;
  webSocketDebuggerUrl: string;
}

async function inspectInputs() {
  const data = await new Promise<string>((resolve, reject) => {
    http.get('http://127.0.0.1:9334/json', res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve(d));
    }).on('error', reject);
  });
  const targets = JSON.parse(data) as CdpTarget[];
  const page = targets.find(t => t.type === 'page' && !t.url.startsWith('devtools://') && !t.url.startsWith('edge://'));
  const ws = new (globalThis as any).WebSocket(page!.webSocketDebuggerUrl);

  ws.onopen = () => {
    ws.send(JSON.stringify({
      id: 1,
      method: 'Runtime.evaluate',
      params: {
        expression: `(() => {
          const inputs = Array.from(document.querySelectorAll('input, textarea, select')).map(el => ({
            tag: el.tagName,
            type: el.type,
            name: el.name,
            id: el.id,
            placeholder: el.placeholder,
            value: el.value,
            ariaLabel: el.getAttribute('aria-label')
          }));
          const buttons = Array.from(document.querySelectorAll('button')).map(b => b.textContent.trim()).filter(Boolean);
          return { inputs, buttons };
        })()`,
        returnByValue: true
      }
    }));
  };

  ws.onmessage = (m: any) => {
    const msg = JSON.parse(m.data);
    if (msg.id === 1) {
      console.log('DOM INSPECTION RESULT:');
      console.log('Inputs count:', msg.result?.result?.value?.inputs?.length);
      console.log('Inputs:', JSON.stringify(msg.result?.result?.value?.inputs, null, 2));
      console.log('Buttons:', JSON.stringify(msg.result?.result?.value?.buttons, null, 2));
      ws.close();
      process.exit(0);
    }
  };
}

inspectInputs().catch(console.error);
