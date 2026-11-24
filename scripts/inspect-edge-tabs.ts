import * as http from "http";

async function main() {
  const targets = await new Promise<any[]>((resolve, reject) => {
    http.get("http://127.0.0.1:9334/json", (res) => {
      let body = "";
      res.on("data", (c) => (body += c));
      res.on("end", () => resolve(JSON.parse(body)));
    }).on("error", reject);
  });

  const page = targets.find((t) => t.type === "page" && !t.url.startsWith("devtools://"));
  if (!page) {
    console.error("No page target found");
    return;
  }

  const ws = new (globalThis as any).WebSocket(page.webSocketDebuggerUrl);
  await new Promise<void>((resolve) => {
    ws.onopen = () => resolve();
  });

  const res = await new Promise<any>((resolve) => {
    ws.onmessage = (e: any) => resolve(JSON.parse(e.data));
    ws.send(
      JSON.stringify({
        id: 1,
        method: "Runtime.evaluate",
        params: {
          expression: `
            JSON.stringify({
              url: location.href,
              title: document.title,
              tabs: Array.from(document.querySelectorAll('[role="tab"], button')).map(b => ({
                role: b.getAttribute('role'),
                dataKey: b.getAttribute('data-key'),
                text: (b.innerText || '').trim(),
              })).filter(b => b.text.length > 0)
            })
          `,
          returnByValue: true,
        },
      })
    );
  });

  const parsed = JSON.parse(res.result.result.value);
  const clickRes = await new Promise<any>((resolve) => {
    ws.onmessage = (e: any) => resolve(JSON.parse(e.data));
    ws.send(
      JSON.stringify({
        id: 2,
        method: "Runtime.evaluate",
        params: {
          expression: `
            (() => {
              const tab = document.querySelector('[data-key="attachments"]');
              if (tab) {
                tab.click();
                return 'Clicked attachments tab!';
              }
              return 'Tab not found';
            })()
          `,
          returnByValue: true,
        },
      })
    );
  });
  console.log("Tab click result:", clickRes.result.result.value);

  await new Promise((r) => setTimeout(r, 1500));

  const listRes = await new Promise<any>((resolve) => {
    ws.onmessage = (e: any) => resolve(JSON.parse(e.data));
    ws.send(
      JSON.stringify({
        id: 3,
        method: "Runtime.evaluate",
        params: {
          expression: `
            (() => {
              const items = Array.from(document.querySelectorAll("li")).map(li => ({
                text: (li.innerText || '').trim(),
                hasImg: !!li.querySelector('img'),
                hasSvg: !!li.querySelector('svg'),
                hasDownload: !!li.querySelector('button, a')
              }));
              return JSON.stringify(items);
            })()
          `,
          returnByValue: true,
        },
      })
    );
  });

  console.log("Visible items in Attachments tab:", JSON.parse(listRes.result.result.value));

  ws.close();
}

main().catch(console.error);
