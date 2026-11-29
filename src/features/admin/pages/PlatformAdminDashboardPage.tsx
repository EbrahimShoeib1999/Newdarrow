import { useEffect, useState } from "react";import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import type { TooltipPayload } from "recharts";
import {
  Building2,
  Users,
  Repeat,
  Boxes,
  ShieldAlert,
  History,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Info,
  Plus,
} from "lucide-react";
import { PlatformService, type PlatformAnalytics } from "@/features/platform/api/platform.service";
import { PlatformMetricCard } from "@/features/platform/components/platform-metric-card";
import { PlatformChartCard } from "@/features/platform/components/platform-chart-card";
import { PlatformErrorState } from "@/features/platform/components/platform-empty-state";
import { PlatformLoadingSkeleton } from "@/features/platform/components/platform-loading-skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type RangeKey = "today" | "7d" | "30d" | "90d";

const RANGES: { key: RangeKey; labelKey: string; days: number }[] = [
  { key: "today", labelKey: "dashboard.range.today", days: 1 },
  { key: "7d", labelKey: "dashboard.range.7d", days: 7 },
  { key: "30d", labelKey: "dashboard.range.30d", days: 30 },
  { key: "90d", labelKey: "dashboard.range.90d", days: 90 },
];

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function toRangeParams(range: RangeKey): { from?: Date; to?: Date } {
  const now = new Date();
  const to = new Date(now);
  const from = new Date(startOfDay(now));
  const days = RANGES.find((r) => r.key === range)?.days ?? 30;
  from.setDate(from.getDate() - (days - 1));
  return { from, to };
}

const CHART_COLORS = [
  "hsl(var(--heroui-primary))",
  "hsl(var(--heroui-secondary))",
  "hsl(var(--heroui-success))",
  "hsl(var(--heroui-warning))",
  "hsl(var(--heroui-danger))",
];

export function PlatformAdminDashboardPage() {
  const { t, i18n } = useTranslation("platform");
  const navigate = useNavigate();
  const [range, setRange] = useState<RangeKey>("30d");
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (rangeOverride?: RangeKey) => {
    const resolvedRange = rangeOverride ?? range;
    const resolvedParams = toRangeParams(resolvedRange);
    setLoading(true);
    setError(null);
    try {
      const data = await PlatformService.getAnalytics(resolvedParams.from, resolvedParams.to);
      setAnalytics(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const kpis = analytics?.kpis ?? null;

  const delta = (current: number, previous: number) => {
    if (previous === 0) return null;
    return ((current - previous) / previous) * 100;
  };

  const tenantKpis = [
    { key: "companies", label: t("dashboard.totalCompanies"), value: kpis?.companies.total ?? 0, icon: Building2, hint: t("dashboard.activeCompaniesHint") },
    { key: "activeCompanies", label: t("dashboard.activeCompanies"), value: kpis?.companies.active ?? 0, icon: CheckCircle2, hint: (kpis?.companies.unknownStatus ?? 0) > 0 ? t("dashboard.unknownStatusHint") : t("dashboard.activeCompaniesHint") },
    { key: "suspendedCompanies", label: t("dashboard.suspendedCompanies"), value: kpis?.companies.suspended ?? 0, icon: AlertTriangle },
    { key: "newCompanies", label: t("dashboard.newCompanies"), value: kpis?.companies.newRegistrations ?? 0, icon: Building2, hint: t("dashboard.comparisonHint"), trend: delta(kpis?.companies.newRegistrations ?? 0, kpis?.companies.previousPeriodRegistrations ?? 0) },
  ];

  const userKpis = [
    { key: "users", label: t("dashboard.totalUsers"), value: kpis?.users.total ?? 0, icon: Users, hint: t("dashboard.activeUsersHint") },
    { key: "activeUsers", label: t("dashboard.activeUsers"), value: kpis?.users.active ?? 0, icon: CheckCircle2 },
    { key: "suspendedUsers", label: t("dashboard.suspendedUsers"), value: kpis?.users.suspended ?? 0, icon: AlertTriangle },
    { key: "newUsers", label: t("dashboard.newUsers"), value: kpis?.users.newThisPeriod ?? 0, icon: Users, hint: t("dashboard.comparisonHint"), trend: delta(kpis?.users.newThisPeriod ?? 0, kpis?.users.previousPeriodNew ?? 0) },
  ];

  const subscriptionKpis = [
    { key: "subscriptions", label: t("dashboard.totalSubscriptions"), value: kpis?.subscriptions.total ?? 0, icon: Repeat },
    { key: "activeSubscriptions", label: t("dashboard.activeSubscriptions"), value: kpis?.subscriptions.active ?? 0, icon: CheckCircle2 },
    { key: "trialSubscriptions", label: t("dashboard.trialSubscriptions"), value: kpis?.subscriptions.trial ?? 0, icon: Boxes },
    { key: "expiredSubscriptions", label: t("dashboard.expiredSubscriptions"), value: kpis?.subscriptions.expired ?? 0, icon: AlertTriangle },
  ];

  const moduleKpis = [
    { key: "modules", label: t("dashboard.totalModules"), value: kpis?.modules.available ?? 0, icon: Boxes, hint: t("dashboard.activeModulesHint") },
    { key: "activeCompanyModules", label: t("dashboard.activeCompanyModules"), value: kpis?.modules.activeCompanyModules ?? 0, icon: CheckCircle2 },
    { key: "mostAdoptedModule", label: t("dashboard.mostAdoptedModule"), value: kpis?.modules.mostAdopted?.[0] ? `${kpis.modules.mostAdopted[0].activations}` : 0, icon: Boxes, hint: kpis?.modules.mostAdopted?.[0] ? kpis.modules.mostAdopted[0].name : undefined },
    { key: "overrides", label: t("dashboard.companiesWithOverrides"), value: kpis?.modules.companiesWithOverrides ?? 0, icon: ShieldAlert },
  ];

  const companySeries = analytics?.series.companyRegistrations ?? [];
  const userSeries = analytics?.series.userRegistrations ?? [];
  const subscriptionDistribution = (analytics?.series.subscriptionsByStatus ?? []).map((entry) => ({
    name: entry.status,
    value: entry.count,
  }));
  const moduleAdoption = analytics?.series.moduleAdoption ?? [];
  const companiesByCountry = analytics?.series.companiesByCountry ?? [];

  const alertIcon = (severity: string) => {
    if (severity === "critical" || severity === "warning") return AlertTriangle;
    return Info;
  };

  // Prefer a translated message keyed by alert kind; fall back to the backend
  // text. The count is taken from the message when present so {{count}} renders.
  const alertText = (alert: PlatformAnalytics["alerts"][number]): string => {
    const key = `dashboard.alerts.${alert.kind}`;
    const hasKey = i18n.exists(key, { ns: "platform" });
    if (!hasKey) return alert.message;
    const match = alert.message.match(/\d+/);
    const count = match ? parseInt(match[0], 10) : 0;
    return t(key, { count });
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-black tracking-tight text-gradient sm:text-4xl">
            {t("dashboard.title", "Platform Overview")}
          </h1>
          <p className="max-w-2xl text-sm font-medium text-default-500">
            {t("dashboard.subtitle", "Real-time operational intelligence aggregated from the D-Arrow platform control plane.")}
          </p>
          {analytics && (
            <p className="text-xs font-medium text-default-400">
              {t("dashboard.lastUpdated", "Last updated")}: {new Date(analytics.generatedAt).toLocaleString()}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-default-200 bg-background p-1">
            {RANGES.map((r) => (
              <Button
                key={r.key}
                size="sm"
                variant={range === r.key ? "default" : "ghost"}
                className="h-7 px-2.5 text-xs"
                onClick={() => setRange(r.key)}
              >
                {t(r.labelKey, r.key)}
              </Button>
            ))}
          </div>
          <Button size="sm" variant="outline" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={cn("mr-2 h-4 w-4", loading && "animate-spin")} />
            {t("actions.refresh")}
          </Button>
        </div>
      </div>

      {error && (
        <PlatformErrorState title={t("actions.error")} description={error} onRetry={() => void load()} />
      )}

      {loading || !analytics ? (
        <PlatformLoadingSkeleton />
      ) : (
        <>
          {/* KPI groups */}
          <div className="grid gap-4 lg:grid-cols-4">
            <div className="space-y-3 lg:col-span-1">
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-default-400">
                {t("dashboard.group.tenants", "Tenant Metrics")}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {tenantKpis.map((kpi) => (
                  <PlatformMetricCard key={kpi.key} label={kpi.label} value={kpi.value} icon={kpi.icon} hint={kpi.hint} trend={kpi.trend} loading={loading} />
                ))}
              </div>
            </div>
            <div className="space-y-3 lg:col-span-1">
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-default-400">
                {t("dashboard.group.users", "Global User Metrics")}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {userKpis.map((kpi) => (
                  <PlatformMetricCard key={kpi.key} label={kpi.label} value={kpi.value} icon={kpi.icon} hint={kpi.hint} trend={kpi.trend} loading={loading} />
                ))}
              </div>
            </div>
            <div className="space-y-3 lg:col-span-1">
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-default-400">
                {t("dashboard.group.commercial", "Commercial Metrics")}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {subscriptionKpis.map((kpi) => (
                  <PlatformMetricCard key={kpi.key} label={kpi.label} value={kpi.value} icon={kpi.icon} loading={loading} />
                ))}
              </div>
            </div>
            <div className="space-y-3 lg:col-span-1">
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-default-400">
                {t("dashboard.group.modules", "Module Metrics")}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {moduleKpis.map((kpi) => (
                  <PlatformMetricCard key={kpi.key} label={kpi.label} value={kpi.value} icon={kpi.icon} hint={kpi.hint} loading={loading} />
                ))}
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-4 lg:grid-cols-2">
            <PlatformChartCard title={t("dashboard.companyGrowth", "Company Growth")} description={t("dashboard.companyGrowthHint", "New companies registered per period.")}>
              {companySeries.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={companySeries} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--heroui-default-200))" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: "hsl(var(--heroui-default-500))" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--heroui-default-500))" }} axisLine={false} tickLine={false} />
                    <Tooltip content={<ChartTooltip />} />
                    <Line type="monotone" dataKey="count" stroke="hsl(var(--heroui-primary))" strokeWidth={2.5} dot={{ r: 3, fill: "hsl(var(--heroui-primary))" }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm font-medium text-default-500">{t("actions.noData")}</p>
              )}
            </PlatformChartCard>

            <PlatformChartCard title={t("dashboard.userGrowth", "User Growth")} description={t("dashboard.userGrowthHint", "New global users registered per period.")}>
              {userSeries.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={userSeries} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--heroui-default-200))" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: "hsl(var(--heroui-default-500))" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--heroui-default-500))" }} axisLine={false} tickLine={false} />
                    <Tooltip content={<ChartTooltip />} />
                    <Line type="monotone" dataKey="count" stroke="hsl(var(--heroui-secondary))" strokeWidth={2.5} dot={{ r: 3, fill: "hsl(var(--heroui-secondary))" }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm font-medium text-default-500">{t("actions.noData")}</p>
              )}
            </PlatformChartCard>

            <PlatformChartCard title={t("dashboard.subscriptionDistribution", "Subscriptions by Status")}>
              {subscriptionDistribution.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={subscriptionDistribution} dataKey="value" nameKey="name" innerRadius={56} outerRadius={84} paddingAngle={2} stroke="none">
                      {subscriptionDistribution.map((entry, index) => (
                        <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm font-medium text-default-500">{t("actions.noData")}</p>
              )}
            </PlatformChartCard>

            <PlatformChartCard title={t("dashboard.moduleAdoption", "Module Adoption")}>
              {moduleAdoption.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={moduleAdoption} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--heroui-default-200))" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--heroui-default-500))" }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="moduleKey" width={90} tick={{ fontSize: 11, fill: "hsl(var(--heroui-default-600))" }} axisLine={false} tickLine={false} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="activations" fill="hsl(var(--heroui-primary))" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm font-medium text-default-500">{t("actions.noData")}</p>
              )}
            </PlatformChartCard>
          </div>

          {/* Countries */}
          <PlatformChartCard title={t("dashboard.companiesByCountry", "Companies by Country")}>
            {companiesByCountry.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={companiesByCountry} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--heroui-default-200))" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--heroui-default-500))" }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="country" width={90} tick={{ fontSize: 11, fill: "hsl(var(--heroui-default-600))" }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="count" fill="hsl(var(--heroui-secondary))" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm font-medium text-default-500">{t("actions.noData")}</p>
            )}
          </PlatformChartCard>

          {/* Alerts + Recent activity */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="border border-default-200/70 bg-background shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base font-bold">
                  <ShieldAlert className="h-4 w-4 text-warning" />
                  {t("dashboard.platformHealth", "Platform Health")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {analytics.alerts.length === 0 && (
                  <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/5 px-3 py-2 text-sm font-medium text-success">
                    <CheckCircle2 className="h-4 w-4" />
                    {t("dashboard.noAlerts", "No operational alerts — all monitored conditions are healthy.")}
                  </div>
                )}
                {analytics.alerts.map((alert, index) => {
                  const Icon = alertIcon(alert.severity);
                  const colors = alert.severity === "critical" ? "text-danger" : alert.severity === "warning" ? "text-warning" : "text-primary";
                  const bg = alert.severity === "critical" ? "bg-danger/10" : alert.severity === "warning" ? "bg-warning/10" : "bg-primary/10";
                  return (
                    <div key={`${alert.kind}-${index}`} className="flex items-start gap-3 rounded-xl border border-default-200/70 bg-background p-3">
                      <div className={cn("rounded-lg p-2", bg, colors)}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{alertText(alert)}</p>
                        {alert.entityType && (
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                alert.kind === "suspended_companies"
                                  ? "/platform/companies"
                                  : alert.kind === "expired_subscriptions" || alert.kind === "expiring_trials"
                                    ? "/platform/subscriptions"
                                    : "/platform/overrides",
                              )
                            }
                            className="mt-1 text-xs font-semibold text-primary hover:underline"
                          >
                            {t("dashboard.reviewAction", "Review now")} →
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="border border-default-200/70 bg-background shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base font-bold">
                  <History className="h-4 w-4 text-primary" />
                  {t("dashboard.recentActivity", "Recent Platform Activity")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {kpis && kpis.audit.recent.length > 0 ? (
                  <div className="space-y-3">
                    {kpis.audit.recent.slice(0, 5).map((entry) => (
                      <div key={entry.id} className="flex items-center justify-between gap-3 rounded-xl border border-default-200/60 p-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{entry.action}</p>
                          <p className="truncate text-xs text-default-500">
                            {entry.actorEmail} · {entry.targetEntity ?? "Platform"}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-medium text-default-400">
                          {new Date(entry.timestamp).toLocaleString()}
                        </span>
                      </div>
                    ))}
                    <Button variant="outline" size="sm" className="w-full" onClick={() => navigate("/platform/audit")}>
                      {t("dashboard.viewAllActivity", "View full audit trail")}
                    </Button>
                  </div>
                ) : (
                  <p className="text-sm font-medium text-default-500">{t("actions.noData")}</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Quick actions */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-default-200/70 bg-background p-4 shadow-sm">
            <p className="text-xs font-black uppercase tracking-[0.15em] text-default-400">{t("dashboard.quickActions", "Quick Actions")}</p>
            <Button size="sm" onClick={() => navigate("/platform/plans")}>
              <Plus className="mr-2 h-4 w-4" />
              {t("dashboard.quickActionCreatePlan", "Create Plan")}
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate("/platform/subscriptions")}>
              <Repeat className="mr-2 h-4 w-4" />
              {t("dashboard.quickActionSubscriptions", "View Subscriptions")}
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate("/platform/audit")}>
              <History className="mr-2 h-4 w-4" />
              {t("dashboard.quickActionAudit", "Review Audit")}
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate("/platform/company-modules")}>
              <Boxes className="mr-2 h-4 w-4" />
              {t("dashboard.quickActionModules", "Manage Modules")}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayload;
  label?: string | number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-default-200 bg-background px-3 py-2 text-xs shadow-md">
      {label !== undefined ? <p className="font-semibold">{String(label)}</p> : null}
      {payload.map((entry, index) => (
        <p key={`${String(entry.dataKey ?? index)}-${String(entry.name ?? index)}`} className="font-medium text-default-600">
          {String(entry.name ?? entry.dataKey ?? "")}: {String(entry.value ?? 0)}
        </p>
      ))}
    </div>
  );
}

export default PlatformAdminDashboardPage;
