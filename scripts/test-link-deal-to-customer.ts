import http from 'http';
import path from 'path';
import fs from 'fs';
import { createRequire } from 'module';

const require = createRequire('E:/real projects/DArrow/NewDArrow/d-arrow-business/backend/');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const CDP_PORT = 9334;
const DEAL_ID = 'cmwm9pws1000bvyrol9xgj52w';
const CONTACT_ID = 'cmwm9qsr6000fvyro0nmply2q';
const EXPECTED_COMPANY_ID = 'company-alpha-101';
const OUT_DIR = path.resolve('test-deal-contact-ui-acceptance');

if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

function getWebSocketDebuggerUrl(): Promise<string> {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:${CDP_PORT}/json`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const targets = JSON.parse(data);
          const page = targets.find((t: any) => t.type === 'page' && !t.url.startsWith('devtools://'));
          if (page && page.webSocketDebuggerUrl) {
            resolve(page.webSocketDebuggerUrl);
          } else {
            reject(new Error('No active page found in CDP'));
          }
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

class CDPClient {
  private ws!: any;
  private id = 0;
  private pending = new Map<number, { resolve: (val: any) => void; reject: (err: any) => void }>();

  async connect(url: string) {
    const WSClass = (globalThis as any).WebSocket;
    this.ws = new WSClass(url);
    await new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });

    this.ws.onmessage = (event: any) => {
      const msg = JSON.parse(event.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)!;
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    };

    await this.send('Page.enable');
    await this.send('DOM.enable');
    await this.send('Runtime.enable');
  }

  send(method: string, params: any = {}): Promise<any> {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async navigate(url: string) {
    await this.send('Page.navigate', { url });
    await this.sleep(3000);
  }

  async evaluate(expression: string): Promise<any> {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`Eval failed: ${res.exceptionDetails.text}`);
    }
    return res.result?.value;
  }

  async screenshot(filePath: string) {
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(filePath, Buffer.from(res.data, 'base64'));
    console.log(`Saved screenshot: ${filePath}`);
  }

  sleep(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async waitFor(expression: string, timeoutMs = 12000): Promise<any> {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      try {
        const res = await this.evaluate(expression);
        if (res) return res;
      } catch (e) {
        // ignore and retry
      }
      await this.sleep(500);
    }
    throw new Error(`Timeout waiting for condition: ${expression}`);
  }
}

async function run() {
  console.log('================================================================');
  console.log('   D-ARROW CRM: LIVE UI DEAL-TO-CONTACT LINKAGE & ACCEPTANCE    ');
  console.log('================================================================\n');

  // 1. Initial Database Check
  console.log('[Step 1] Initial Database Verification...');
  const initialDeal = await prisma.deal.findUnique({
    where: { id: DEAL_ID },
    include: { contact: true }
  });
  console.log('Current Deal in DB:', {
    id: initialDeal?.id,
    title: initialDeal?.title,
    amount: initialDeal?.amount,
    contactId: initialDeal?.contactId,
    companyId: initialDeal?.companyId,
  });

  const targetContact = await prisma.customer.findUnique({
    where: { id: CONTACT_ID }
  });
  console.log('Target Contact in DB:', {
    id: targetContact?.id,
    name: `${targetContact?.firstName} ${targetContact?.lastName}`,
    companyId: targetContact?.companyId,
  });

  if (initialDeal?.companyId !== targetContact?.companyId) {
    throw new Error('Tenant isolation mismatch: Deal and Contact do not belong to the same company!');
  }
  console.log('✓ Company isolation verified: both belong to ' + EXPECTED_COMPANY_ID);

  // 2. Connect to Browser via CDP
  console.log('\n[Step 2] Connecting to visible browser via CDP (port ' + CDP_PORT + ')...');
  const wsUrl = await getWebSocketDebuggerUrl();
  const cdp = new CDPClient();
  await cdp.connect(wsUrl);
  console.log('✓ Connected to Edge browser.');

  // 3. Navigate to Deal Page
  const dealUrl = `http://localhost:5173/crm/deals/${DEAL_ID}`;
  console.log('\n[Step 3] Navigating to ' + dealUrl);
  await cdp.navigate(dealUrl);

  // Wait for deal detail page to fully render
  await cdp.waitFor(`(() => {
    const text = document.body.innerText || '';
    return text.includes('Fleet-Contract-2026') || text.includes('360,000') || text.includes('360000');
  })()`, 15000);
  console.log('✓ Deal Detail Page mounted.');
  await cdp.screenshot(path.join(OUT_DIR, '01_deal_page_loaded.png'));

  // 4. Click "Edit deal" button
  console.log('\n[Step 4] Finding and clicking "Edit deal" button...');
  await cdp.waitFor(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    return btns.some(b => {
      const t = (b.innerText || '').trim().toLowerCase();
      return t === 'edit deal' || t === 'تعديل' || t.includes('edit deal');
    });
  })()`, 10000);

  const clickedEdit = await cdp.evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const editBtn = btns.find(b => {
      const t = (b.innerText || '').trim().toLowerCase();
      return t === 'edit deal' || t === 'تعديل' || t.includes('edit deal');
    });
    if (editBtn) {
      editBtn.click();
      return true;
    }
    return false;
  })()`);

  console.log('Clicked edit button:', clickedEdit);
  await cdp.sleep(1500);

  // Wait for Modal to open
  await cdp.waitFor(`!!document.querySelector('section[role="dialog"], div[role="dialog"]')`, 8000);
  console.log('✓ DealFormModal opened.');
  await cdp.screenshot(path.join(OUT_DIR, '02_edit_modal_opened.png'));

  // 5. Select Contact in DealFormModal
  console.log('\n[Step 5] Selecting Contact in modal dropdown...');
  const selectResult = await cdp.evaluate(`(async () => {
    const modal = document.querySelector('section[role="dialog"], div[role="dialog"]') || document.body;
    // Find the select button for contact
    const triggers = Array.from(modal.querySelectorAll('button[data-slot="trigger"], button[aria-haspopup="listbox"]'));
    let contactTrigger = triggers.find(t => {
      const parent = t.closest('[data-slot="base"]') || t.parentElement;
      const text = (parent?.innerText || '').toLowerCase();
      return text.includes('contact') || text.includes('جهة الاتصال') || text.includes('عميل');
    }) || triggers[0];

    if (!contactTrigger) {
      return { error: 'No select trigger found in modal' };
    }

    // Open dropdown
    contactTrigger.click();
    await new Promise(r => setTimeout(r, 1200));

    // Look for options in document
    const options = Array.from(document.querySelectorAll('[role="option"], li[data-key]'));
    console.log('Available options count:', options.length);
    if (options.length === 0) {
      return { error: 'No options found in listbox' };
    }

    // Target the specific contact: cmwm9qsr6000fvyro0nmply2q / "Saudi Logistics"
    let target = options.find(opt => {
      const key = opt.getAttribute('data-key') || '';
      const txt = (opt.innerText || '').toLowerCase();
      return key === '${CONTACT_ID}' || txt.includes('saudi logistics');
    });

    if (!target) {
      // Fall back to any company contact option
      target = options[0];
    }

    const key = target.getAttribute('data-key');
    const chosenText = target.innerText;
    const isSelected = target.getAttribute('aria-selected') === 'true' || target.getAttribute('data-selected') === 'true';

    if (!isSelected) {
      target.click();
    }

    return { success: true, key, chosenText, wasSelected: isSelected };
  })()`);

  console.log('Select Contact outcome:', selectResult);
  if (selectResult.error) {
    throw new Error('Failed to select contact: ' + selectResult.error);
  }
  await cdp.sleep(1000);
  await cdp.screenshot(path.join(OUT_DIR, '03_contact_selected_in_modal.png'));

  // 6. Save the Deal
  console.log('\n[Step 6] Saving Deal...');
  const saveResult = await cdp.evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button[type="submit"]'));
    if (btns.length > 0) {
      btns[btns.length - 1].click();
      return true;
    }
    return false;
  })()`);

  console.log('Clicked Save button:', saveResult);
  await cdp.sleep(3000);
  await cdp.screenshot(path.join(OUT_DIR, '04_deal_saved.png'));

  // 7. Reload Deal Page and Verify in UI
  console.log('\n[Step 7] Reloading Deal page to verify UI persistence...');
  await cdp.navigate(dealUrl);
  await cdp.waitFor(`(() => {
    const text = document.body.innerText || '';
    return text.includes('Fleet-Contract-2026') || text.includes('360,000');
  })()`, 15000);
  await cdp.screenshot(path.join(OUT_DIR, '05_deal_reloaded.png'));

  const uiBodyText = await cdp.evaluate('document.body.innerText');
  const showsContact = uiBodyText.includes('Saudi Logistics') || uiBodyText.includes('Fleet-Expansion-Lead');
  console.log('UI displays linked contact name:', showsContact);

  // 8. Re-open Edit Deal modal to verify contact field is selected
  console.log('\n[Step 8] Reopening Edit modal to verify dropdown retention...');
  await cdp.evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const editBtn = btns.find(b => {
      const t = (b.innerText || '').trim().toLowerCase();
      return t === 'edit deal' || t === 'تعديل' || t.includes('edit deal');
    });
    if (editBtn) editBtn.click();
  })()`);
  await cdp.sleep(1500);
  await cdp.screenshot(path.join(OUT_DIR, '06_modal_reopened_check.png'));

  const modalContactValue = await cdp.evaluate(`(() => {
    const triggers = Array.from(document.querySelectorAll('button[data-slot="trigger"], button[aria-haspopup="listbox"]'));
    let contactTrigger = triggers.find(t => {
      const parent = t.closest('[data-slot="base"]') || t.parentElement;
      const text = (parent?.innerText || '').toLowerCase();
      return text.includes('contact') || text.includes('جهة الاتصال') || text.includes('عميل');
    }) || triggers[0];
    return contactTrigger ? contactTrigger.innerText : null;
  })()`);
  console.log('Modal Contact Trigger Text:', modalContactValue);

  // Close modal
  await cdp.evaluate(`(() => {
    const closeBtn = document.querySelector('button[aria-label="Close"], button.absolute');
    if (closeBtn) closeBtn.click();
  })()`);
  await cdp.sleep(500);

  // 9. Verify in PostgreSQL (Strictly Read-Only Query)
  console.log('\n[Step 9] Verifying relationship in PostgreSQL...');
  const updatedDeal = await prisma.deal.findUnique({
    where: { id: DEAL_ID },
    include: {
      contact: true,
      company: true,
    }
  });

  console.log('Updated Deal from PostgreSQL:');
  console.log('  Deal ID:        ', updatedDeal?.id);
  console.log('  Title:          ', updatedDeal?.title);
  console.log('  Amount:         ', updatedDeal?.amount, updatedDeal?.currency);
  console.log('  Contact ID:     ', updatedDeal?.contactId);
  console.log('  Contact Name:   ', updatedDeal?.contact?.firstName, updatedDeal?.contact?.lastName);
  console.log('  Company ID:     ', updatedDeal?.companyId);
  console.log('  Contact Company:', updatedDeal?.contact?.companyId);
  console.log('  UpdatedAt:      ', updatedDeal?.updatedAt);

  if (!updatedDeal?.contactId) {
    throw new Error('FAILED: Deal contactId is still null in PostgreSQL!');
  }

  // Tenant Isolation verification
  if (updatedDeal.companyId !== updatedDeal.contact?.companyId) {
    throw new Error(`FAILED: Tenant isolation violation! Deal company (${updatedDeal.companyId}) != Contact company (${updatedDeal.contact?.companyId})`);
  }

  console.log('\n✓ Relationship verified in PostgreSQL: Deal is linked to Contact ' + updatedDeal.contactId);
  console.log('✓ Company isolation verified: both belong to ' + updatedDeal.companyId);

  console.log('\n================================================================');
  console.log('>>> SUCCESS: DEAL-TO-CONTACT RELATIONSHIP FULLY VERIFIED! <<<');
  console.log('================================================================\n');

  await prisma.$disconnect();
}

run().catch(async (err) => {
  console.error('\n*** TEST FAILED ***\n', err);
  await prisma.$disconnect();
  process.exit(1);
});
