import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { RefreshCw, AlertTriangle } from "lucide-react";
import { PlatformService, type CompanyUsage } from "@/features/platform/api/platform.service";

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export default function PlatformUsagePage() {
  const { t } = useTranslation("platform");
  const [items, setItems] = useState<CompanyUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    setLoading(true); setError(null);
    try { setItems(await PlatformService.getUsage(100)); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h2 className="text-lg font-bold">{t("usage.title")}</h2><p className="text-xs text-default-500">{t("usage.description")}</p></div>
        <Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />{t("actions.refresh")}</Button>
      </div>
      {error && <div className="flex items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-destructive"><AlertTriangle className="h-5 w-5" /><span className="text-sm flex-1">{error}</span><Button size="sm" variant="outline" onClick={() => void load()}>{t("actions.retry")}</Button></div>}
      {loading ? (
        <p className="text-sm text-default-500">{t("actions.loading")}</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-default-500">{t("actions.noData")}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((c) => {
            const userPct = c.maxUsers ? Math.min(100, Math.round((c.users / c.maxUsers) * 100)) : 0;
            const branchPct = c.maxBranches ? Math.min(100, Math.round((c.branches / c.maxBranches) * 100)) : 0;
            const storagePct = c.storageQuotaBytes ? Math.min(100, Math.round((c.storageBytes / c.storageQuotaBytes) * 100)) : 0;
            return (
              <Card key={c.companyId} className="border border-default-200/70 shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold">{c.companyName}</span>
                    {c.overQuota ? <Badge variant="destructive">{t("usage.overQuota")}</Badge> : c.planName ? <Badge variant="secondary">{c.planName}</Badge> : null}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div>
                    <div className="flex justify-between text-default-500"><span>{t("usage.users")}</span><span className="font-semibold tabular-nums">{c.users}{c.maxUsers ? ` / ${c.maxUsers}` : ""}</span></div>
                    {c.maxUsers ? <Progress value={userPct} /> : null}
                  </div>
                  <div>
                    <div className="flex justify-between text-default-500"><span>{t("usage.branches")}</span><span className="font-semibold tabular-nums">{c.branches}{c.maxBranches ? ` / ${c.maxBranches}` : ""}</span></div>
                    {c.maxBranches ? <Progress value={branchPct} /> : null}
                  </div>
                  <div>
                    <div className="flex justify-between text-default-500"><span>{t("usage.storage")}</span><span className="font-semibold tabular-nums">{fmtBytes(c.storageBytes)}{c.storageQuotaBytes ? ` / ${fmtBytes(c.storageQuotaBytes)}` : ""}</span></div>
                    {c.storageQuotaBytes ? <Progress value={storagePct} /> : null}
                  </div>
                  <div className="flex justify-between text-default-500"><span>{t("usage.modules")}</span><span className="font-semibold tabular-nums">{c.modulesEnabled}</span></div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}