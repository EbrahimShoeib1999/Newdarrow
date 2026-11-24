import { loadEnv } from "../src/config/env";

const BASE_URL = "http://localhost:3005/api/v1";

interface TestResult {
  module: string;
  test: string;
  status: 'PASS' | 'FAIL';
  details: string;
}

const results: TestResult[] = [];

function assert(condition: boolean, module: string, test: string, details: string) {
  if (!condition) {
    results.push({ module, test, status: 'FAIL', details });
    throw new Error(`[FAIL] ${module} - ${test}: ${details}`);
  }
  results.push({ module, test, status: 'PASS', details });
  console.log(`  [PASS] ${module}: ${test} (${details})`);
}

async function api(path: string, options: RequestInit = {}, token?: string) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });
  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, headers: res.headers, data: json?.data ?? json, raw: json };
}

async function runApiAcceptance() {
  console.log("===============================================================================");
  console.log("   D-ARROW PHASE 4: BACKEND API ACCEPTANCE SUITE (CRM DOMAIN)                  ");
  console.log(`   Base URL: ${BASE_URL}                                                       `);
  console.log("===============================================================================\n");

  // 1. AUTHENTICATION
  console.log("--- 1. AUTHENTICATING TEST USERS ---");
  const loginA = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'alpha-admin@darrow.local', password: 'Password123!' }),
  });
  assert(loginA.status === 200 && Boolean(loginA.data?.accessToken), 'Auth', 'Login Company A', `Status ${loginA.status}`);
  const tokenA = loginA.data.accessToken;

  const loginB = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'beta-admin@darrow.local', password: 'Password123!' }),
  });
  assert(loginB.status === 200 && Boolean(loginB.data?.accessToken), 'Auth', 'Login Company B', `Status ${loginB.status}`);
  const tokenB = loginB.data.accessToken;

  // 2. CUSTOMERS / CONTACTS
  console.log("\n--- 2. CUSTOMERS / CONTACTS (WP-01) ---");
  const createCust = await api('/crm/customers', {
    method: 'POST',
    body: JSON.stringify({
      accountName: 'Enterprise Client A',
      firstName: 'Tariq',
      lastName: 'Mansour',
      email: 'tariq@client-a.test',
      phone: '+966500000001',
      type: 'COMPANY',
      city: 'Riyadh',
      country: 'SA',
      status: 'active',
    }),
  }, tokenA);
  assert(createCust.status === 200 || createCust.status === 201, 'Customers', 'Create Customer', `ID: ${createCust.data?.id}`);
  const custId = createCust.data.id;

  const getCust = await api(`/crm/customers/${custId}`, {}, tokenA);
  assert(getCust.status === 200 && getCust.data.accountName === 'Enterprise Client A', 'Customers', 'Read Customer', `Fetched: ${getCust.data.accountName}`);

  const updateCust = await api(`/crm/customers/${custId}`, {
    method: 'PUT',
    body: JSON.stringify({ city: 'Jeddah', status: 'vip' }),
  }, tokenA);
  assert(updateCust.status === 200 && updateCust.data.city === 'Jeddah', 'Customers', 'Update Customer', `Updated city to Jeddah`);

  // 3. LEADS (WP-02)
  console.log("\n--- 3. LEADS (WP-02) ---");
  const createLead = await api('/crm/leads', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Promising Lead X',
      company: 'Tech Horizons',
      email: 'lead-x@tech.test',
      phone: '+966511111111',
      status: 'new',
    }),
  }, tokenA);
  assert(createLead.status === 200 || createLead.status === 201, 'Leads', 'Create Lead', `ID: ${createLead.data?.id}`);
  const leadId = createLead.data.id;

  const updateLead = await api(`/crm/leads/${leadId}`, {
    method: 'PUT',
    body: JSON.stringify({ status: 'qualified' }),
  }, tokenA);
  assert(updateLead.status === 200 && String(updateLead.data.status).toLowerCase() === 'qualified', 'Leads', 'Update Lead Status', `Status: ${updateLead.data.status}`);

  // 4. DEALS (WP-03)
  console.log("\n--- 4. DEALS (WP-03) ---");
  const createDeal = await api('/crm/deals', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Mega ERP Deal 2026',
      amount: 250000,
      stage: 'proposal',
      contactId: custId,
      probability: 75,
    }),
  }, tokenA);
  assert(createDeal.status === 200 || createDeal.status === 201, 'Deals', 'Create Deal', `ID: ${createDeal.data?.id}, Amount: ${createDeal.data?.amount}`);
  const dealId = createDeal.data.id;

  const updateDeal = await api(`/crm/deals/${dealId}`, {
    method: 'PUT',
    body: JSON.stringify({ stage: 'negotiation', probability: 90 }),
  }, tokenA);
  assert(updateDeal.status === 200 && String(updateDeal.data.stage).toLowerCase() === 'negotiation', 'Deals', 'Update Deal Stage', `Stage: ${updateDeal.data.stage}`);

  // 5. CONTRACTS (WP-05)
  console.log("\n--- 5. CONTRACTS (WP-05) ---");
  const contractForm = {
    title: 'Standard Service Agreement',
    contractNumber: 'CNT-2026-001',
    contractDateIso: new Date().toISOString(),
    preamble: 'Agreement between Alpha Dynamics and Enterprise Client A',
    provider: { name: 'Alpha Dynamics Ltd', commercialRegister: '1010000001' },
    client: { name: 'Enterprise Client A', representative: 'Tariq Mansour' },
    fields: [{ id: 'f1', key: 'payment_terms', label: 'Payment Terms', value: 'Net 30' }],
    clauses: [
      { id: 'c1', title: 'Scope of Work', bullets: [{ id: 'b1', text: 'Cloud infrastructure setup' }] },
      { id: 'c2', title: 'Payment', bullets: [{ id: 'b2', text: '100% upon delivery' }] },
    ],
    services: [{ id: 's1', name: 'Implementation', department: 'IT', selected: true }],
    pageCount: '3',
    signatureDateIso: new Date().toISOString(),
    contactId: custId,
    dealId,
  };

  const createContract = await api('/crm/contracts', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Master Service Agreement 2026',
      status: 'draft',
      form: contractForm,
      contactId: custId,
      dealId,
    }),
  }, tokenA);
  assert(createContract.status === 200 || createContract.status === 201, 'Contracts', 'Create Contract with Dynamic Form', `ID: ${createContract.data?.id}`);
  const contractId = createContract.data.id;

  const getContract = await api(`/crm/contracts/${contractId}`, {}, tokenA);
  assert(getContract.status === 200 && getContract.data.form.contractNumber === 'CNT-2026-001', 'Contracts', 'Read Contract & Verify Form JSON', `Number: ${getContract.data.form.contractNumber}`);

  const updateContract = await api(`/crm/contracts/${contractId}`, {
    method: 'PUT',
    body: JSON.stringify({
      status: 'final',
      approvalStatus: 'approved',
    }),
  }, tokenA);
  assert(updateContract.status === 200 && String(updateContract.data.status).toLowerCase() === 'final', 'Contracts', 'Update Contract Status', `Status: ${updateContract.data.status}, Approval: ${updateContract.data.approvalStatus}`);

  // 6. QUOTATIONS (WP-06)
  console.log("\n--- 6. QUOTATIONS (WP-06) ---");
  const quotationForm = {
    quoteNumber: 'Q-2026-888',
    issueDate: new Date().toISOString(),
    validUntil: new Date(Date.now() + 86400000 * 30).toISOString(),
    items: [
      { id: 'it1', name: 'Architecture Review', quantity: 2, unitPrice: 5000, discount: 500, taxRate: 15, total: 10925 },
      { id: 'it2', name: 'Security Audit', quantity: 1, unitPrice: 15000, discount: 0, taxRate: 15, total: 17250 },
    ],
    subtotal: 24500,
    totalTax: 3675,
    grandTotal: 28175,
    currency: 'SAR',
  };

  const createQuote = await api('/crm/quotations', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Consulting Quote Q-2026-888',
      status: 'draft',
      form: quotationForm,
      total: 28175,
      currency: 'SAR',
      contactId: custId,
      dealId,
    }),
  }, tokenA);
  assert(createQuote.status === 200 || createQuote.status === 201, 'Quotations', 'Create Quotation with Items & Calculation', `ID: ${createQuote.data?.id}, Total: ${createQuote.data?.total} SAR`);
  const quoteId = createQuote.data.id;

  const getQuote = await api(`/crm/quotations/${quoteId}`, {}, tokenA);
  assert(getQuote.status === 200 && getQuote.data.form.items.length === 2, 'Quotations', 'Read Quotation Items', `Found ${getQuote.data.form.items.length} items`);

  const updateQuote = await api(`/crm/quotations/${quoteId}`, {
    method: 'PUT',
    body: JSON.stringify({ status: 'sent', approvalStatus: 'approved' }),
  }, tokenA);
  assert(updateQuote.status === 200 && String(updateQuote.data.status).toLowerCase() === 'sent', 'Quotations', 'Update Quotation Status', `Status: ${updateQuote.data.status}`);

  // 7. CRM TASKS (WP-07)
  console.log("\n--- 7. CRM TASKS (WP-07) ---");
  const createTask = await api('/crm/tasks', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Prepare executive deck',
      description: 'Review SLA details before client demo',
      taskType: 'presentation',
      status: 'pending',
      priority: 'high',
      dueDate: new Date(Date.now() + 86400000 * 3).toISOString(),
      entityType: 'deal',
      entityId: dealId,
      tags: ['urgent', 'q4-goal'],
    }),
  }, tokenA);
  assert(createTask.status === 200 || createTask.status === 201, 'Tasks', 'Create CRM Task', `ID: ${createTask.data?.id}`);
  const taskId = createTask.data.id;

  const updateTask = await api(`/crm/tasks/${taskId}`, {
    method: 'PUT',
    body: JSON.stringify({ status: 'completed' }),
  }, tokenA);
  assert(updateTask.status === 200 && String(updateTask.data.status).toLowerCase() === 'completed', 'Tasks', 'Complete CRM Task', `Status: ${updateTask.data.status}`);

  // 8. CRM NOTES (WP-08)
  console.log("\n--- 8. CRM NOTES (WP-08) ---");
  const createNote = await api('/crm/notes', {
    method: 'POST',
    body: JSON.stringify({
      content: 'Client agreed to 3-year term during Zoom conference call.',
      entityType: 'deal',
      entityId: dealId,
    }),
  }, tokenA);
  assert(createNote.status === 200 || createNote.status === 201, 'Notes', 'Create CRM Note', `ID: ${createNote.data?.id}`);
  const noteId = createNote.data.id;

  const getNote = await api(`/crm/notes/${noteId}`, {}, tokenA);
  assert(getNote.status === 200 && getNote.data.content.includes('3-year term'), 'Notes', 'Read CRM Note', `Verified content`);

  // 9. CRM ATTACHMENTS (WP-09)
  console.log("\n--- 9. CRM ATTACHMENTS (WP-09) ---");
  const createAtt = await api('/crm/attachments', {
    method: 'POST',
    body: JSON.stringify({
      entityType: 'contact',
      entityId: custId,
      fileName: 'Architecture_Diagram_v2.png',
      fileUrl: 'https://storage.local.test/crm/company-alpha-101/contact/arch_v2.png',
      mimeType: 'image/png',
      sizeBytes: 1048576,
      storageKey: 'crm/company-alpha-101/contact/arch_v2.png',
    }),
  }, tokenA);
  assert(createAtt.status === 200 || createAtt.status === 201, 'Attachments', 'Create Attachment Record', `ID: ${createAtt.data?.id}`);
  const attId = createAtt.data.id;

  const getAtt = await api(`/crm/attachments/${attId}`, {}, tokenA);
  assert(getAtt.status === 200 && getAtt.data.fileName === 'Architecture_Diagram_v2.png', 'Attachments', 'Read Attachment Record', `File: ${getAtt.data.fileName}`);

  // 10. CLIENT REPORTS & PUBLIC SHARING (WP-10 & WP-12)
  console.log("\n--- 10. CLIENT REPORTS & SECURE PUBLIC SHARING (WP-10 & WP-12) ---");
  const createRep = await api('/crm/client-reports', {
    method: 'POST',
    body: JSON.stringify({
      contactId: custId,
      contactName: 'Enterprise Client A',
      dealId,
      dealTitle: 'Mega ERP Deal 2026',
      title: 'Q4 Milestone Review & Technical Delivery Report',
      description: 'Quarterly review report shared with executive committee',
      internalNotes: 'TOP SECRET INTERNAL PROFIT MARGIN 42% - NEVER LEAK TO CLIENT',
      reportType: 'quarterly',
      content: 'Phase 1 and Phase 2 delivery milestones achieved ahead of schedule.',
      keyOutcomes: ['All security audits passed', 'Performance latency < 50ms', 'Database migration verified'],
      actionItems: [{ id: 'a1', text: 'Schedule final production sign-off', done: false }],
      clientMood: 'satisfied',
      satisfactionRating: 5,
      status: 'submitted',
    }),
  }, tokenA);
  assert(createRep.status === 200 || createRep.status === 201, 'ClientReports', 'Create Client Report with Internal Notes', `ID: ${createRep.data?.id}`);
  const repId = createRep.data.id;

  // Generate public token
  const shareRes = await api(`/crm/client-reports/${repId}/share`, {
    method: 'POST',
    body: JSON.stringify({ expiresInDays: 14 }),
  }, tokenA);
  assert((shareRes.status === 200 || shareRes.status === 201) && Boolean(shareRes.data?.token), 'ClientReports', 'Generate Secure Public Token', `Token length: ${shareRes.data?.token?.length}`);
  const publicToken = shareRes.data.token;

  // Anonymous Public Access by Token (No JWT)
  const publicByToken = await api(`/crm/public/client-reports/${publicToken}`);
  assert(publicByToken.status === 200, 'PublicReport', 'Anonymous Access via Public Token', `Status ${publicByToken.status}`);
  assert(publicByToken.data.title === 'Q4 Milestone Review & Technical Delivery Report', 'PublicReport', 'Correct Report Loaded', `Title: ${publicByToken.data.title}`);
  assert(publicByToken.data.internalNotes === undefined, 'PublicReport', 'CONFIDENTIALITY: internalNotes stripped from public view', 'Confirmed undefined');

  // Anonymous Public Access by CompanyId/ReportId view endpoint
  const publicByView = await api(`/crm/public/client-reports/view/company-alpha-101/${repId}`);
  assert(publicByView.status === 200, 'PublicReport', 'Anonymous Access via view/:companyId/:reportId', `Status ${publicByView.status}`);
  assert(publicByView.data.internalNotes === undefined, 'PublicReport', 'CONFIDENTIALITY: internalNotes stripped from view endpoint', 'Confirmed undefined');

  // Test Revocation
  const revokeRes = await api(`/crm/client-reports/${repId}/revoke`, { method: 'POST' }, tokenA);
  assert(revokeRes.status === 200 || revokeRes.status === 201, 'ClientReports', 'Revoke Public Access', 'Revoked successfully');

  // Verify access revoked immediately returns 403 Forbidden
  const publicAfterRevoke = await api(`/crm/public/client-reports/${publicToken}`);
  assert(publicAfterRevoke.status === 403, 'PublicReport', 'Revoked Token immediately blocks access with 403', `Status: ${publicAfterRevoke.status}`);

  // 11. CONTACT CLASSIFICATIONS (WP-11)
  console.log("\n--- 11. CONTACT CLASSIFICATIONS (WP-11) ---");
  const listClass = await api('/crm/contact-classifications', {}, tokenA);
  assert(listClass.status === 200 && Array.isArray(listClass.data), 'Classifications', 'List Classifications', `Found ${listClass.data.length} classifications`);
  assert(listClass.data.some((c: any) => c.key === 'actual_client'), 'Classifications', 'Default classification actual_client exists', 'Confirmed');

  const customKey = `vip_${Date.now().toString().slice(-6)}`;
  const createClass = await api('/crm/contact-classifications', {
    method: 'POST',
    body: JSON.stringify({
      key: customKey,
      nameAr: 'عميل متميز جديد',
      nameEn: 'New VIP',
      color: 'warning',
      emoji: '💎',
    }),
  }, tokenA);
  assert(createClass.status === 200 || createClass.status === 201, 'Classifications', 'Create Custom Classification', `Key: ${createClass.data?.key}`);

  // 12. ACTIVITIES & NOTIFICATIONS (WP-04)
  console.log("\n--- 12. ACTIVITIES & NOTIFICATIONS (WP-04) ---");
  const createAct = await api('/crm/activities', {
    method: 'POST',
    body: JSON.stringify({
      type: 'call',
      subject: 'Review project roadmap',
      description: 'Discussed Q4 roadmap and contract schedule with client',
      entityType: 'deal',
      entityId: dealId,
      occurredAt: new Date().toISOString(),
    }),
  }, tokenA);
  assert(createAct.status === 200 || createAct.status === 201, 'Activities', 'Create CRM Activity', `ID: ${createAct.data?.id}`);

  const listAct = await api(`/crm/activities?entityType=deal&entityId=${dealId}`, {}, tokenA);
  assert(listAct.status === 200 && listAct.data.length > 0, 'Activities', 'List Activities by Entity', `Found ${listAct.data.length} activities`);

  const userIdA = loginA.data?.user?.id;
  const createNotif = await api('/crm/notifications', {
    method: 'POST',
    body: JSON.stringify({
      userId: userIdA,
      title: 'Deal Updated',
      body: 'Mega ERP Deal was moved to negotiation stage',
      type: 'deal_update',
      entityType: 'deal',
      entityId: dealId,
    }),
  }, tokenA);
  assert(createNotif.status === 200 || createNotif.status === 201, 'Notifications', 'Create Notification', `ID: ${createNotif.data?.id}`);
  const notifId = createNotif.data.id;

  const markRead = await api(`/crm/notifications/${notifId}/read`, { method: 'PATCH' }, tokenA);
  assert(markRead.status === 200, 'Notifications', 'Mark Notification as Read', `Status ${markRead.status}`);

  console.log("\n===============================================================================");
  console.log(`   PHASE 4 API ACCEPTANCE: ${results.filter(r => r.status === 'PASS').length}/${results.length} TESTS PASSED`);
  console.log("===============================================================================");
}

runApiAcceptance()
  .catch((e) => {
    console.error("API Acceptance Error:", e);
    process.exit(1);
  });
