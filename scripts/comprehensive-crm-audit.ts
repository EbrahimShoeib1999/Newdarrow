import { PrismaClient } from "../backend/node_modules/@prisma/client";

const prisma = new PrismaClient();

async function runAudit() {
  console.log("===============================================================================");
  console.log("       D-ARROW CRM: COMPREHENSIVE READ-ONLY ARCHITECTURAL & DATA AUDIT         ");
  console.log("===============================================================================\n");

  // 1. Core and Additional CRM Record Counts
  console.log("--- 1. RECORD COUNTS IN POSTGRESQL ---");
  const [
    customersCount,
    leadsCount,
    dealsCount,
    activitiesCount,
    notificationsCount,
    contractsCount,
    quotationsCount,
    tasksCount,
    notesCount,
    attachmentsCount,
    reportsCount,
    classificationsCount,
    companiesCount,
    usersCount,
    membershipsCount,
  ] = await Promise.all([
    prisma.customer.count(),
    prisma.lead.count(),
    prisma.deal.count(),
    prisma.crmActivity.count(),
    prisma.crmNotification.count(),
    prisma.crmContract.count(),
    prisma.crmQuotation.count(),
    prisma.crmTask.count(),
    prisma.crmNote.count(),
    prisma.crmAttachment.count(),
    prisma.crmClientReport.count(),
    prisma.crmContactClassification.count(),
    prisma.company.count(),
    prisma.user.count(),
    prisma.companyMembership.count(),
  ]);

  console.log({
    "Customers (Contacts)": customersCount,
    "Leads": leadsCount,
    "Deals": dealsCount,
    "Activities": activitiesCount,
    "Notifications": notificationsCount,
    "Contracts": contractsCount,
    "Quotations": quotationsCount,
    "Tasks": tasksCount,
    "Notes": notesCount,
    "Attachments": attachmentsCount,
    "Client Reports": reportsCount,
    "Classifications": classificationsCount,
    "Companies": companiesCount,
    "Users": usersCount,
    "Memberships": membershipsCount,
  });

  // 2. Tenant Isolation & Company Breakdown
  console.log("\n--- 2. TENANT ISOLATION BREAKDOWN PER COMPANY ---");
  const companies = await prisma.company.findMany({ select: { id: true, name: true } });
  for (const c of companies) {
    const [cCust, cLeads, cDeals, cContracts, cQuotes, cTasks, cNotes, cAtts, cReps] = await Promise.all([
      prisma.customer.count({ where: { companyId: c.id } }),
      prisma.lead.count({ where: { companyId: c.id } }),
      prisma.deal.count({ where: { companyId: c.id } }),
      prisma.crmContract.count({ where: { companyId: c.id } }),
      prisma.crmQuotation.count({ where: { companyId: c.id } }),
      prisma.crmTask.count({ where: { companyId: c.id } }),
      prisma.crmNote.count({ where: { companyId: c.id } }),
      prisma.crmAttachment.count({ where: { companyId: c.id } }),
      prisma.crmClientReport.count({ where: { companyId: c.id } }),
    ]);
    console.log(`Company [${c.id}] (${c.name}):`, {
      customers: cCust,
      leads: cLeads,
      deals: cDeals,
      contracts: cContracts,
      quotations: cQuotes,
      tasks: cTasks,
      notes: cNotes,
      attachments: cAtts,
      reports: cReps,
    });
  }

  // 3. Foreign Key & Relation Integrity Audit
  console.log("\n--- 3. RELATION INTEGRITY & CROSS-TENANT CHECK ---");
  let orphanCount = 0;

  // 3a. Leads to Customer
  const leads = await prisma.lead.findMany({ where: { contactId: { not: null } } });
  for (const l of leads) {
    const contact = await prisma.customer.findUnique({ where: { id: l.contactId! } });
    if (!contact) {
      console.warn(`[ORPHAN] Lead ${l.id} has missing contactId ${l.contactId}`);
      orphanCount++;
    } else if (contact.companyId !== l.companyId) {
      console.error(`[CROSS-TENANT LEAK] Lead ${l.id} (${l.companyId}) linked to Contact ${contact.id} (${contact.companyId})`);
      orphanCount++;
    }
  }

  // 3b. Deals to Contact
  const deals = await prisma.deal.findMany({ where: { contactId: { not: null } } });
  for (const d of deals) {
    const contact = await prisma.customer.findUnique({ where: { id: d.contactId! } });
    if (!contact) {
      console.warn(`[ORPHAN] Deal ${d.id} has missing contactId ${d.contactId}`);
      orphanCount++;
    } else if (contact.companyId !== d.companyId) {
      console.error(`[CROSS-TENANT LEAK] Deal ${d.id} (${d.companyId}) linked to Contact ${contact.id} (${contact.companyId})`);
      orphanCount++;
    }
  }

  // 3c. Contracts to Contact and Deal
  const contracts = await prisma.crmContract.findMany();
  for (const ct of contracts) {
    if (ct.contactId) {
      const contact = await prisma.customer.findUnique({ where: { id: ct.contactId } });
      if (!contact || contact.companyId !== ct.companyId) {
        console.warn(`[INTEGRITY] Contract ${ct.id} contactId issue`);
        orphanCount++;
      }
    }
    if (ct.dealId) {
      const deal = await prisma.deal.findUnique({ where: { id: ct.dealId } });
      if (!deal || deal.companyId !== ct.companyId) {
        console.warn(`[INTEGRITY] Contract ${ct.id} dealId issue`);
        orphanCount++;
      }
    }
  }

  // 3d. Client Reports to Contact and Deal
  const reports = await prisma.crmClientReport.findMany();
  for (const r of reports) {
    const contact = await prisma.customer.findUnique({ where: { id: r.contactId } });
    if (!contact || contact.companyId !== r.companyId) {
      console.warn(`[INTEGRITY] Report ${r.id} contactId issue`);
      orphanCount++;
    }
    if (r.dealId) {
      const deal = await prisma.deal.findUnique({ where: { id: r.dealId } });
      if (!deal || deal.companyId !== r.companyId) {
        console.warn(`[INTEGRITY] Report ${r.id} dealId issue`);
        orphanCount++;
      }
    }
  }

  console.log(`Relation check finished. Total Integrity/Cross-tenant issues found: ${orphanCount}`);

  // 4. Public Token Security in Client Reports
  console.log("\n--- 4. PUBLIC CLIENT REPORT SECURITY TOKENS ---");
  for (const r of reports) {
    console.log(`Report [${r.id}] title="${r.title}":`, {
      hasPublicToken: !!r.publicToken,
      tokenLength: r.publicToken?.length,
      expiresAt: r.publicTokenExpiresAt,
      isRevoked: r.isPublicRevoked,
      companyId: r.companyId,
    });
  }

  console.log("\n===============================================================================");
  console.log("   DATA AUDIT COMPLETE");
  console.log("===============================================================================");
  await prisma.$disconnect();
}

runAudit().catch((err) => {
  console.error("Audit failed:", err);
  process.exit(1);
});
