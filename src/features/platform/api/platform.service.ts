import { apiClient } from "@/lib/api-client";

// ---------------------------------------------------------------------------
// Types — mirror the NestJS PlatformController contracts exactly.
// ---------------------------------------------------------------------------

export type CompanyStatus = "PROVISIONING" | "PENDING_SETUP" | "ACTIVE" | "SUSPENDED" | "ARCHIVED";
export type SubscriptionStatus =
  | "TRIALING"
  | "ACTIVE"
  | "PAST_DUE"
  | "GRACE_PERIOD"
  | "SUSPENDED"
  | "CANCELLED"
  | "EXPIRED";
export type BillingInterval = "MONTHLY" | "YEARLY";
export type OverrideType = "GRANT" | "DENY";

export interface PlanEntitlement {
  id: string;
  planId: string;
  moduleKey: string;
  isIncluded: boolean;
}

export interface SubscriptionPlan {
  id: string;
  code: string;
  name: string;
  nameAr?: string;
  description?: string;
  currency: string;
  priceMonthly: number;
  priceYearly: number;
  maxUsers: number;
  maxBranches: number;
  storageQuotaMb: number;
  trialDays: number;
  isPublic: boolean;
  isActive: boolean;
  entitlements: PlanEntitlement[];
  _count?: { subscriptions: number };
}

export interface CreatePlanInput {
  code: string;
  name: string;
  nameAr?: string;
  description?: string;
  currency?: string;
  priceMonthly?: number;
  priceYearly?: number;
  maxUsers?: number;
  maxBranches?: number;
  storageQuotaMb?: number;
  trialDays?: number;
  isPublic?: boolean;
  isActive?: boolean;
  moduleKeys?: string[];
}

export interface UpdatePlanInput {
  name?: string;
  nameAr?: string;
  description?: string;
  currency?: string;
  priceMonthly?: number;
  priceYearly?: number;
  maxUsers?: number;
  maxBranches?: number;
  storageQuotaMb?: number;
  trialDays?: number;
  isPublic?: boolean;
  isActive?: boolean;
}

export interface Subscription {
  id: string;
  companyId: string;
  planId: string;
  status: SubscriptionStatus;
  billingInterval: BillingInterval;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  trialStartedAt?: string | null;
  trialEndsAt?: string | null;
  plan?: SubscriptionPlan;
  company?: { id: string; name: string; status?: CompanyStatus };
}

export interface ChangeSubscriptionInput {
  planId?: string;
  status?: SubscriptionStatus;
  billingInterval?: BillingInterval;
  reason?: string;
}

export interface ModuleCatalogEntry {
  id: string;
  key: string;
  name: string;
  nameAr?: string;
  description?: string;
  category: string;
  isActive: boolean;
  planEntitlements?: PlanEntitlement[];
  companyModules?: { id: string; companyId: string; moduleKey: string; isEnabled: boolean }[];
}

export interface UpsertModuleInput {
  key: string;
  name: string;
  nameAr?: string;
  description?: string;
  category?: string;
  isActive?: boolean;
}

export interface CompanyModule {
  id: string;
  companyId: string;
  moduleKey: string;
  isEnabled: boolean;
  updatedByUserId?: string | null;
  module?: ModuleCatalogEntry;
}

export interface PlatformOverride {
  id: string;
  companyId: string;
  moduleKey: string;
  overrideType: OverrideType;
  reason: string;
  actorUserId?: string | null;
  startsAt?: string;
  expiresAt?: string | null;
  company?: { id: string; name: string };
  module?: ModuleCatalogEntry;
}

export interface CreateOverrideInput {
  companyId: string;
  moduleKey: string;
  overrideType: OverrideType;
  reason?: string;
  expiresAt?: string;
}

export interface PlatformCompany {
  id: string;
  name: string;
  code?: string | null;
  status: CompanyStatus | null;
  country?: string | null;
  city?: string | null;
  primaryActivity?: string | null;
  commercialRegister?: string | null;
  subscription?: { planId: string; plan?: SubscriptionPlan } | null;
  _count?: { memberships: number; branches: number };
}

export interface PlatformUser {
  id: string;
  email: string;
  name: string;
  nameAr?: string;
  avatar?: string | null;
  role: string;
  companyId: string;
  companyName: string;
  isPlatformAdmin?: boolean;
  status: "active" | "suspended";
}

export interface PlatformAuditEntry {
  id: string;
  action: string;
  category: string;
  actorId: string;
  actorEmail: string;
  targetEntity: string;
  targetId?: string | null;
  targetTenant?: string | null;
  details?: Record<string, unknown> | null;
  timestamp: string;
}

export interface PlatformAlert {
  severity: "info" | "warning" | "critical";
  category: string;
  kind: string;
  message: string;
  entityType?: string;
  entityId?: string;
  createdAt?: string;
}

export interface PlatformAnalytics {
  generatedAt: string;
  range: { from: string; to: string; days: number };
  kpis: {
    companies: {
      total: number;
      active: number;
      suspended: number;
      archived: number;
      newRegistrations: number;
      previousPeriodRegistrations: number;
      unknownStatus: number;
    };
    users: {
      total: number;
      active: number;
      suspended: number;
      newThisPeriod: number;
      previousPeriodNew: number;
    };
    subscriptions: {
      total: number;
      active: number;
      trial: number;
      expired: number;
      pastDue: number;
      cancelled: number;
      suspended: number;
    };
    modules: {
      available: number;
      activeCompanyModules: number;
      mostAdopted: { moduleKey: string; name: string; activations: number }[];
      companiesWithOverrides: number;
    };
    audit: {
      total: number;
      last24h: number;
      recent: PlatformAuditEntry[];
    };
  };
  series: {
    companyRegistrations: { period: string; count: number }[];
    userRegistrations: { period: string; count: number }[];
    subscriptionsByStatus: { status: string; count: number }[];
    moduleAdoption: { moduleKey: string; name: string; activations: number }[];
    companiesByCountry: { country: string; count: number }[];
  };
  alerts: PlatformAlert[];
}

export type UserAccountStatus = "ACTIVE" | "SUSPENDED" | "REMOVED";

export interface PlatformUserMembership {
  id: string;
  userId: string;
  companyId: string;
  role: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface CompanyDetail {
  id: string;
  name: string;
  code?: string | null;
  status: CompanyStatus | null;
  country?: string | null;
  city?: string | null;
  primaryActivity?: string | null;
  commercialRegister?: string | null;
  createdAt?: string;
  branches?: { id: string; name: string; city?: string | null; address?: string | null }[];
  memberships?: {
    id: string;
    role: string;
    status: string;
    user: { id: string; email: string; name: string; nameAr?: string; isPlatformAdmin?: boolean };
  }[];
  subscription?: {
    id: string;
    planId: string;
    status: SubscriptionStatus;
    billingInterval: BillingInterval;
    currentPeriodStart: string;
    currentPeriodEnd: string;
    trialEndsAt?: string | null;
    plan?: SubscriptionPlan;
  } | null;
  companyModules?: { id: string; moduleKey: string; isEnabled: boolean; module?: ModuleCatalogEntry }[];
  platformOverrides?: PlatformOverride[];
}

export interface PlatformStaff {
  id: string;
  name: string;
  nameAr?: string;
  email: string;
  avatar?: string | null;
  isPlatformAdmin: boolean;
  platformRole?: string | null;
  createdAt: string;
}

export interface RoleInfo {
  role: string;
  permissions: string[];
}

export interface TrialRecord {
  id: string;
  companyId: string;
  companyName: string;
  status: string;
  claimedAt: string;
  expiresAt: string;
  daysRemaining: number;
}

export interface PlatformNotification {
  id: string;
  title: string;
  message: string;
  severity: string;
  category: string;
  link?: string | null;
  read: boolean;
  createdAt: string;
}

export interface PlatformJob {
  key: string;
  name: string;
  everySec: number;
  enabled: boolean;
  lastRunAt: string | null;
  nextRunAt: string | null;
  lastStatus: string | null;
  totalRuns: number;
}

export interface PlatformJobRun {
  id: string;
  jobKey: string;
  jobName: string;
  status: string;
  startedAt: string;
  finishedAt?: string | null;
  durationMs?: number | null;
  attempts: number;
  errorMessage?: string | null;
  triggeredBy: string;
}

export interface PlatformSession {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  createdAt: string;
  expiresAt: string;
  status: "ACTIVE" | "EXPIRED";
}

export interface ImpersonationRecord {
  id: string;
  companyId: string;
  companyName: string;
  targetUserId?: string | null;
  reason: string;
  startedAt: string;
  expiresAt: string;
  revokedAt?: string | null;
  status: "ACTIVE" | "EXPIRED" | "REVOKED";
}

export interface CompanyOnboarding {
  companyId: string;
  companyName: string;
  status: string | null;
  checks: { key: string; ok: boolean }[];
  completed: number;
  total: number;
  percent: number;
  state: "NOT_STARTED" | "IN_PROGRESS" | "READY" | "COMPLETED" | "BLOCKED";
}

export interface CompanyUsage {
  companyId: string;
  companyName: string;
  planName: string | null;
  users: number;
  maxUsers: number | null;
  branches: number;
  maxBranches: number | null;
  modulesEnabled: number;
  storageBytes: number;
  storageQuotaBytes: number | null;
  overQuota: boolean;
}

export interface PlatformHealth {
  generatedAt: string;
  db: "healthy" | "critical";
  authConfigured: boolean;
  counts: { companies: number; users: number; subscriptions: number; modules: number; auditEvents: number };
}

export interface PlatformInvoice {
  id: string;
  invoiceNumber: string;
  companyId: string;
  companyName: string;
  status: string;
  currency: string;
  grandTotal: number;
  amountPaid: number;
  issueDate: string;
  dueDate: string;
}
// The backend wraps every response in { data, message }; axios exposes the
// body as response.data, so the payload is response.data.data.
// ---------------------------------------------------------------------------

function unwrap<T>(response: { data: { data: T } }): T {
  return response.data.data;
}

export const PlatformService = {
  // Companies -----------------------------------------------------------
  async listCompanies(params: { page?: number; limit?: number; search?: string } = {}): Promise<Paginated<PlatformCompany>> {
    const res = await apiClient.get("/platform/companies", { params });
    return unwrap<Paginated<PlatformCompany>>(res);
  },
  async changeCompanyStatus(id: string, status: CompanyStatus): Promise<PlatformCompany> {
    const res = await apiClient.patch(`/platform/companies/${id}/status`, { status });
    return unwrap<PlatformCompany>(res);
  },
  async getCompany(id: string): Promise<CompanyDetail> {
    const res = await apiClient.get(`/platform/companies/${id}`);
    return unwrap<CompanyDetail>(res);
  },

  // Users ---------------------------------------------------------------
  async listUsers(params: { page?: number; limit?: number; search?: string; role?: string; status?: string; companyId?: string } = {}): Promise<Paginated<PlatformUser>> {
    const res = await apiClient.get("/platform/users", { params });
    return unwrap<Paginated<PlatformUser>>(res);
  },

  // Plans ---------------------------------------------------------------
  async listPlans(): Promise<SubscriptionPlan[]> {
    const res = await apiClient.get("/platform/plans");
    return unwrap<SubscriptionPlan[]>(res);
  },
  async createPlan(input: CreatePlanInput): Promise<SubscriptionPlan> {
    const res = await apiClient.post("/platform/plans", input);
    return unwrap<SubscriptionPlan>(res);
  },
  async updatePlan(id: string, input: UpdatePlanInput): Promise<SubscriptionPlan> {
    const res = await apiClient.put(`/platform/plans/${id}`, input);
    return unwrap<SubscriptionPlan>(res);
  },
  async deletePlan(id: string): Promise<{ removed: boolean; code: string }> {
    const res = await apiClient.delete(`/platform/plans/${id}`);
    return unwrap<{ removed: boolean; code: string }>(res);
  },
  async addPlanEntitlement(planId: string, moduleKey: string): Promise<PlanEntitlement> {
    const res = await apiClient.post(`/platform/plans/${planId}/entitlements/${moduleKey}`);
    return unwrap<PlanEntitlement>(res);
  },
  async removePlanEntitlement(planId: string, moduleKey: string): Promise<{ removed: boolean }> {
    const res = await apiClient.delete(`/platform/plans/${planId}/entitlements/${moduleKey}`);
    return unwrap<{ removed: boolean }>(res);
  },

  // Subscriptions -------------------------------------------------------
  async listSubscriptions(params: { page?: number; limit?: number } = {}): Promise<Paginated<Subscription>> {
    const res = await apiClient.get("/platform/subscriptions", { params });
    return unwrap<Paginated<Subscription>>(res);
  },
  async changeSubscription(companyId: string, input: ChangeSubscriptionInput): Promise<Subscription> {
    const res = await apiClient.put(`/platform/subscriptions/${companyId}`, input);
    return unwrap<Subscription>(res);
  },

  // Module catalog ------------------------------------------------------
  async listModules(params: { isActive?: boolean } = {}): Promise<ModuleCatalogEntry[]> {
    const res = await apiClient.get("/platform/modules", { params });
    return unwrap<ModuleCatalogEntry[]>(res);
  },
  async createModule(input: UpsertModuleInput): Promise<ModuleCatalogEntry> {
    const res = await apiClient.post("/platform/modules", input);
    return unwrap<ModuleCatalogEntry>(res);
  },
  async updateModule(id: string, input: Partial<UpsertModuleInput>): Promise<ModuleCatalogEntry> {
    const res = await apiClient.put(`/platform/modules/${id}`, input);
    return unwrap<ModuleCatalogEntry>(res);
  },
  async deleteModule(id: string): Promise<{ removed: boolean; key: string }> {
    const res = await apiClient.delete(`/platform/modules/${id}`);
    return unwrap<{ removed: boolean; key: string }>(res);
  },

  // Company module activation ------------------------------------------
  async listCompanyModules(companyId: string): Promise<CompanyModule[]> {
    const res = await apiClient.get(`/platform/company-modules/${companyId}`);
    return unwrap<CompanyModule[]>(res);
  },
  async enableCompanyModule(companyId: string, moduleKey: string): Promise<CompanyModule> {
    const res = await apiClient.post(`/platform/company-modules/${companyId}/${moduleKey}/enable`);
    return unwrap<CompanyModule>(res);
  },
  async disableCompanyModule(companyId: string, moduleKey: string): Promise<CompanyModule> {
    const res = await apiClient.post(`/platform/company-modules/${companyId}/${moduleKey}/disable`);
    return unwrap<CompanyModule>(res);
  },

  // Overrides -----------------------------------------------------------
  async listOverrides(params: { page?: number; limit?: number } = {}): Promise<Paginated<PlatformOverride>> {
    const res = await apiClient.get("/platform/overrides", { params });
    return unwrap<Paginated<PlatformOverride>>(res);
  },
  async createOverride(input: CreateOverrideInput): Promise<PlatformOverride> {
    const res = await apiClient.post("/platform/overrides", input);
    return unwrap<PlatformOverride>(res);
  },

  // Audit ---------------------------------------------------------------
  async listAudit(params: { page?: number; limit?: number } = {}): Promise<Paginated<PlatformAuditEntry>> {
    const res = await apiClient.get("/platform/audit", { params });
    return unwrap<Paginated<PlatformAuditEntry>>(res);
  },

  // Analytics ---------------------------------------------------------
  async getAnalytics(from?: Date, to?: Date): Promise<PlatformAnalytics> {
    const params: Record<string, string> = {};
    if (from) params.from = from.toISOString();
    if (to) params.to = to.toISOString();
    const res = await apiClient.get("/platform/analytics", { params });
    return unwrap<PlatformAnalytics>(res);
  },

  // Global User Directory mutations (NestJS + Prisma only) --------------
  async updateUserStatus(userId: string, status: UserAccountStatus): Promise<PlatformUserMembership> {
    const res = await apiClient.patch(`/platform/users/${userId}/status`, { status });
    return unwrap<PlatformUserMembership>(res);
  },

  async updateUserRole(userId: string, role: string): Promise<PlatformUserMembership> {
    const res = await apiClient.patch(`/platform/users/${userId}/role`, { role });
    return unwrap<PlatformUserMembership>(res);
  },

  // Platform Staff ------------------------------------------------------
  async listStaff(params: { page?: number; limit?: number; search?: string } = {}): Promise<Paginated<PlatformStaff>> {
    const res = await apiClient.get("/platform/staff", { params });
    return unwrap<Paginated<PlatformStaff>>(res);
  },
  async changeStaffRole(id: string, role: string): Promise<{ id: string; platformRole: string }> {
    const res = await apiClient.patch(`/platform/staff/${id}/role`, { role });
    return unwrap<{ id: string; platformRole: string }>(res);
  },
  async changeStaffStatus(id: string, isActive: boolean): Promise<{ id: string; isActive: boolean }> {
    const res = await apiClient.patch(`/platform/staff/${id}/status`, { isActive });
    return unwrap<{ id: string; isActive: boolean }>(res);
  },
  async listRoles(): Promise<{ roles: RoleInfo[]; permissions: string[] }> {
    const res = await apiClient.get("/platform/roles");
    return unwrap<{ roles: RoleInfo[]; permissions: string[] }>(res);
  },

  // Trials --------------------------------------------------------------
  async listTrials(params: { page?: number; limit?: number; status?: string } = {}): Promise<Paginated<TrialRecord>> {
    const res = await apiClient.get("/platform/trials", { params });
    return unwrap<Paginated<TrialRecord>>(res);
  },

  // Notifications -------------------------------------------------------
  async listNotifications(params: { page?: number; limit?: number; unread?: boolean } = {}): Promise<{ items: PlatformNotification[]; total: number; unread: number; page: number; limit: number }> {
    const res = await apiClient.get("/platform/notifications", { params: { ...params, unread: params.unread ? "true" : undefined } });
    return unwrap<{ items: PlatformNotification[]; total: number; unread: number; page: number; limit: number }>(res);
  },
  async markNotificationRead(id: string): Promise<{ id: string; read: boolean }> {
    const res = await apiClient.post(`/platform/notifications/${id}/read`);
    return unwrap<{ id: string; read: boolean }>(res);
  },
  async markAllNotificationsRead(): Promise<{ ok: boolean }> {
    const res = await apiClient.post("/platform/notifications/read-all");
    return unwrap<{ ok: boolean }>(res);
  },

  // Jobs ----------------------------------------------------------------
  async listJobs(): Promise<{ jobs: PlatformJob[] }> {
    const res = await apiClient.get("/platform/jobs");
    return unwrap<{ jobs: PlatformJob[] }>(res);
  },
  async listJobRuns(params: { jobKey?: string; limit?: number } = {}): Promise<{ items: PlatformJobRun[] }> {
    const res = await apiClient.get("/platform/jobs/runs", { params });
    return unwrap<{ items: PlatformJobRun[] }>(res);
  },
  async runJob(key: string): Promise<{ key: string; processed: number }> {
    const res = await apiClient.post(`/platform/jobs/${key}/run`);
    return unwrap<{ key: string; processed: number }>(res);
  },
  async setJobEnabled(key: string, enabled: boolean): Promise<{ key: string; enabled: boolean }> {
    const res = await apiClient.post(`/platform/jobs/${key}/enable`, { enabled });
    return unwrap<{ key: string; enabled: boolean }>(res);
  },

  // Sessions ------------------------------------------------------------
  async listSessions(params: { page?: number; limit?: number } = {}): Promise<Paginated<PlatformSession>> {
    const res = await apiClient.get("/platform/sessions", { params });
    return unwrap<Paginated<PlatformSession>>(res);
  },
  async revokeSession(id: string): Promise<{ revoked: boolean }> {
    const res = await apiClient.delete(`/platform/sessions/${id}`);
    return unwrap<{ revoked: boolean }>(res);
  },

  // Impersonation -------------------------------------------------------
  async listImpersonation(params: { page?: number; limit?: number } = {}): Promise<Paginated<ImpersonationRecord>> {
    const res = await apiClient.get("/platform/impersonation", { params });
    return unwrap<Paginated<ImpersonationRecord>>(res);
  },
  async startImpersonation(input: { companyId: string; reason: string; targetUserId?: string }): Promise<{ id: string; expiresAt: string; companyName: string }> {
    const res = await apiClient.post("/platform/impersonation", input);
    return unwrap<{ id: string; expiresAt: string; companyName: string }>(res);
  },
  async stopImpersonation(id: string): Promise<{ stopped: boolean }> {
    const res = await apiClient.post(`/platform/impersonation/${id}/stop`);
    return unwrap<{ stopped: boolean }>(res);
  },

  // Operations ----------------------------------------------------------
  async getOnboarding(limit = 100): Promise<CompanyOnboarding[]> {
    const res = await apiClient.get("/platform/onboarding", { params: { limit } });
    return unwrap<CompanyOnboarding[]>(res);
  },
  async getUsage(limit = 100): Promise<CompanyUsage[]> {
    const res = await apiClient.get("/platform/usage", { params: { limit } });
    return unwrap<CompanyUsage[]>(res);
  },
  async getHealth(): Promise<PlatformHealth> {
    const res = await apiClient.get("/platform/health");
    return unwrap<PlatformHealth>(res);
  },
  async listInvoices(params: { page?: number; limit?: number; status?: string } = {}): Promise<Paginated<PlatformInvoice>> {
    const res = await apiClient.get("/platform/invoices", { params });
    return unwrap<Paginated<PlatformInvoice>>(res);
  },
};