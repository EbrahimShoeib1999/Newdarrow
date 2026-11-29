import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Building2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { PlatformService, type CompanyDetail, type CompanyUsage, type CompanyOnboarding, type PlatformAuditEvent } from "@/features/platform/api/platform.service";

function StatusBadge({ status }: { status: string | null }) {
  if (!status) return <Badge variant="secondary">—</Badge>;
  const tone =
    status === "ACTIVE" ? "default" : status === "SUSPENDED" ? "destructive" : status === "ARCHIVED" ? "secondary" : "outline";
  return <Badge variant={tone as any}>{status}</Badge>;
}

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export default function PlatformCompanyDetailPage() {
  const { companyId = "" } = useParams();
  const { t } = useTranslation("platform");
  const [company, setCompany] = useState<CompanyDetail | null>(null);
  const [usage, setUsage] = useState<CompanyUsage | null>(null);
  const [onboarding, setOnboarding] = useState<CompanyOnboarding | null>(null);
  const [audit, setAudit] = useState<PlatformAuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, u, o, a] = await Promise.all([
        PlatformService.getCompany(companyId),
        PlatformService.getUsage(200).catch(() => [] as CompanyUsage[]),
        PlatformService.getOnboarding(200).catch(() => [] as CompanyOnboarding[]),
        PlatformService.listAudit({ limit: 100 }).catch(() => ({ items: [] as PlatformAuditEvent[] })),
      ]);
      setCompany(c);
      setUsage((u as CompanyUsage[]).find((x) => x.companyId === companyId) ?? null);
      setOnboarding((o as CompanyOnboarding[]).find((x) => x.companyId === companyId) ?? null);
      setAudit((a.items as PlatformAuditEvent[]).filter((e) => e.target === companyId || (e.details ? JSON.stringify(e.details).includes(companyId) : false)));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" asChild>
          <Link to="/platform/companies">
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t("companies.title")}
          </Link>
        </Button>
        <Card>
          <CardContent className="p-6 text-sm text-destructive">{error ?? t("actions.noData")}</CardContent>
        </Card>
      </div>
    );
  }

  const sub = company.subscription;
  const modules = company.companyModules ?? [];
  const overrides = company.platformOverrides ?? [];
  const members = company.memberships ?? [];

  return (
    <div className="space-y-4 pb-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" asChild>
            <Link to="/platform/companies" aria-label={t("companies.title")}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-black tracking-tight sm:text-2xl">{company.name}</h1>
            <p className="truncate text-xs text-default-500">{company.code ?? company.id}</p>
          </div>
          <StatusBadge status={company.status} />
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()}>
          <RefreshCw className="mr-2 h-4 w-4" />
          {t("actions.refresh")}
        </Button>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="flex flex-wrap">
          <TabsTrigger value="overview">{t("companyDetail.overview")}</TabsTrigger>
          <TabsTrigger value="users">{t("companyDetail.users")}</TabsTrigger>
          <TabsTrigger value="branches">{t("companyDetail.branches")}</TabsTrigger>
          <TabsTrigger value="subscription">{t("companyDetail.subscription")}</TabsTrigger>
          <TabsTrigger value="modules">{t("companyDetail.modules")}</TabsTrigger>
          <TabsTrigger value="overrides">{t("companyDetail.overrides")}</TabsTrigger>
          <TabsTrigger value="usage">{t("companyDetail.usage")}</TabsTrigger>
          <TabsTrigger value="onboarding">{t("companyDetail.onboarding")}</TabsTrigger>
          <TabsTrigger value="audit">{t("companyDetail.audit")}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase tracking-widest text-default-400">{t("companyDetail.profile")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <div className="flex justify-between gap-2"><span className="text-default-500">{t("companies.code")}</span><span className="font-semibold">{company.code ?? "—"}</span></div>
                <div className="flex justify-between gap-2"><span className="text-default-500">{t("companyDetail.country")}</span><span className="font-semibold">{company.country ?? "—"}</span></div>
                <div className="flex justify-between gap-2"><span className="text-default-500">{t("companyDetail.city")}</span><span className="font-semibold">{company.city ?? "—"}</span></div>
                <div className="flex justify-between gap-2"><span className="text-default-500">{t("companyDetail.activity")}</span><span className="font-semibold text-end">{company.primaryActivity ?? "—"}</span></div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase tracking-widest text-default-400">{t("companyDetail.summary")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <div className="flex justify-between gap-2"><span className="text-default-500">{t("users.title")}</span><span className="font-semibold tabular-nums">{members.length}</span></div>
                <div className="flex justify-between gap-2"><span className="text-default-500">{t("companies.branches")}</span><span className="font-semibold tabular-nums">{company.branches?.length ?? 0}</span></div>
                <div className="flex justify-between gap-2"><span className="text-default-500">{t("companyDetail.enabledModules")}</span><span className="font-semibold tabular-nums">{modules.filter((m) => m.isEnabled).length}</span></div>
                <div className="flex justify-between gap-2"><span className="text-default-500">{t("companyDetail.overrides")}</span><span className="font-semibold tabular-nums">{overrides.length}</span></div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase tracking-widest text-default-400">{t("companyDetail.subscription")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                {sub ? (
                  <>
                    <div className="flex justify-between gap-2"><span className="text-default-500">{t("subscriptions.plan")}</span><span className="font-semibold">{sub.plan?.name ?? sub.planId}</span></div>
                    <div className="flex justify-between gap-2"><span className="text-default-500">{t("subscriptions.status")}</span><StatusBadge status={sub.status} /></div>
                    <div className="flex justify-between gap-2"><span className="text-default-500">{t("subscriptions.periodEnd")}</span><span className="font-semibold">{new Date(sub.currentPeriodEnd).toLocaleDateString()}</span></div>
                  </>
                ) : (
                  <p className="text-default-500">{t("actions.noData")}</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="users" className="mt-4">
          <Card>
            <CardContent className="p-0">
              {members.length === 0 ? (
                <p className="p-6 text-sm text-default-500">{t("actions.noData")}</p>
              ) : (
                <ul className="divide-y divide-default-100">
                  {members.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 p-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{m.user.name}</p>
                        <p className="truncate text-xs text-default-500">{m.user.email}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{m.role}</Badge>
                        <Badge variant={m.status === "ACTIVE" ? "default" : "secondary"}>{m.status}</Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="branches" className="mt-4">
          <Card>
            <CardContent className="p-0">
              {(company.branches?.length ?? 0) === 0 ? (
                <p className="p-6 text-sm text-default-500">{t("actions.noData")}</p>
              ) : (
                <ul className="divide-y divide-default-100">
                  {company.branches!.map((b) => (
                    <li key={b.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                      <span className="font-semibold">{b.name}</span>
                      <span className="text-default-500">{b.city ?? "—"}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="subscription" className="mt-4">
          <Card>
            <CardContent className="p-6 text-sm">
              {sub ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="flex justify-between gap-2"><span className="text-default-500">{t("subscriptions.plan")}</span><span className="font-semibold">{sub.plan?.name ?? sub.planId}</span></div>
                  <div className="flex justify-between gap-2"><span className="text-default-500">{t("subscriptions.status")}</span><StatusBadge status={sub.status} /></div>
                  <div className="flex justify-between gap-2"><span className="text-default-500">{t("subscriptions.billingInterval")}</span><span className="font-semibold">{sub.billingInterval}</span></div>
                  <div className="flex justify-between gap-2"><span className="text-default-500">{t("subscriptions.periodStart")}</span><span className="font-semibold">{new Date(sub.currentPeriodStart).toLocaleDateString()}</span></div>
                  <div className="flex justify-between gap-2"><span className="text-default-500">{t("subscriptions.periodEnd")}</span><span className="font-semibold">{new Date(sub.currentPeriodEnd).toLocaleDateString()}</span></div>
                  {sub.plan && (
                    <div className="flex justify-between gap-2"><span className="text-default-500">{t("plans.priceMonthly")}</span><span className="font-semibold tabular-nums">{sub.plan.currency} {sub.plan.priceMonthly}</span></div>
                  )}
                </div>
              ) : (
                <p className="text-default-500">{t("actions.noData")}</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="modules" className="mt-4">
          <Card>
            <CardContent className="p-0">
              {modules.length === 0 ? (
                <p className="p-6 text-sm text-default-500">{t("actions.noData")}</p>
              ) : (
                <ul className="divide-y divide-default-100">
                  {modules.map((cm) => (
                    <li key={cm.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                      <span className="font-semibold">{cm.module?.name ?? cm.moduleKey}</span>
                      <Badge variant={cm.isEnabled ? "default" : "secondary"}>{cm.isEnabled ? t("companyModules.enabled") : t("companyModules.disabled")}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="overrides" className="mt-4">
          <Card>
            <CardContent className="p-0">
              {overrides.length === 0 ? (
                <p className="p-6 text-sm text-default-500">{t("actions.noData")}</p>
              ) : (
                <ul className="divide-y divide-default-100">
                  {overrides.map((o) => (
                    <li key={o.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                      <span className="font-semibold">{o.module?.name ?? o.moduleKey}</span>
                      <Badge variant={o.overrideType === "GRANT" ? "default" : "destructive"}>{o.overrideType}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="usage" className="mt-4">
          <Card>
            <CardContent className="p-6 text-sm">
              {!usage ? (
                <p className="text-default-500">{t("actions.noData")}</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex justify-between gap-2"><span className="text-default-500">{t("usage.users")}</span><span className="font-semibold tabular-nums">{usage.users}{usage.maxUsers ? ` / ${usage.maxUsers}` : ""}</span></div>
                  <div className="flex justify-between gap-2"><span className="text-default-500">{t("usage.branches")}</span><span className="font-semibold tabular-nums">{usage.branches}{usage.maxBranches ? ` / ${usage.maxBranches}` : ""}</span></div>
                  <div className="flex justify-between gap-2"><span className="text-default-500">{t("usage.storage")}</span><span className="font-semibold tabular-nums">{fmtBytes(usage.storageBytes)}{usage.storageQuotaBytes ? ` / ${fmtBytes(usage.storageQuotaBytes)}` : ""}</span></div>
                  <div className="flex justify-between gap-2"><span className="text-default-500">{t("usage.modules")}</span><span className="font-semibold tabular-nums">{usage.modulesEnabled}</span></div>
                  {usage.overQuota && <div className="sm:col-span-2"><Badge variant="destructive">{t("usage.overQuota")}</Badge></div>}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="onboarding" className="mt-4">
          <Card>
            <CardContent className="p-6 text-sm">
              {!onboarding ? (
                <p className="text-default-500">{t("actions.noData")}</p>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between"><span className="text-default-500">{t("onboarding.completion")}</span><span className="font-semibold tabular-nums">{onboarding.percent}%</span></div>
                  <div className="flex flex-wrap gap-1.5">
                    {onboarding.checks.map((ch) => (
                      <Badge key={ch.key} variant={ch.ok ? "default" : "secondary"} className="text-[10px]">{t(`onboarding.check.${ch.key}`)}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit" className="mt-4">
          <Card>
            <CardContent className="p-0">
              {audit.length === 0 ? (
                <p className="p-6 text-sm text-default-500">{t("actions.noData")}</p>
              ) : (
                <ul className="divide-y divide-default-100">
                  {audit.slice(0, 50).map((e) => (
                    <li key={e.id} className="flex items-center justify-between gap-3 p-3 text-xs">
                      <span className="font-semibold">{e.action}</span>
                      <span className="text-default-500">{new Date(e.createdAt).toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}