import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, AlertTriangle } from "lucide-react";
import { PlatformService, type PlatformHealth } from "@/features/platform/api/platform.service";

export default function PlatformHealthPage() {
  const { t } = useTranslation("platform");
  const [health, setHealth] = useState<PlatformHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    setLoading(true); setError(null);
    try { setHealth(await PlatformService.getHealth()); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h2 className="text-lg font-bold">{t("health.title")}</h2><p className="text-xs text-default-500">{t("health.description")}</p></div>
        <Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />{t("actions.refresh")}</Button>
      </div>
      {error && <div className="flex items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-destructive"><AlertTriangle className="h-5 w-5" /><span className="text-sm flex-1">{error}</span><Button size="sm" variant="outline" onClick={() => void load()}>{t("actions.retry")}</Button></div>}
      {loading ? (
        <p className="text-sm text-default-500">{t("actions.loading")}</p>
      ) : health ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card className="border border-default-200/70 shadow-sm">
              <CardHeader className="pb-2"><span className="text-xs uppercase tracking-widest text-default-400">{t("health.database")}</span></CardHeader>
              <CardContent><Badge variant={health.db === "healthy" ? "default" : "destructive"}>{health.db === "healthy" ? t("health.healthy") : t("health.critical")}</Badge></CardContent>
            </Card>
            <Card className="border border-default-200/70 shadow-sm">
              <CardHeader className="pb-2"><span className="text-xs uppercase tracking-widest text-default-400">{t("health.auth")}</span></CardHeader>
              <CardContent><Badge variant={health.authConfigured ? "default" : "secondary"}>{health.authConfigured ? t("health.healthy") : t("health.notConfigured")}</Badge></CardContent>
            </Card>
          </div>
          <Card className="border border-default-200/70 shadow-sm">
            <CardHeader className="pb-2"><span className="text-xs uppercase tracking-widest text-default-400">{t("health.counts")}</span></CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {Object.entries(health.counts).map(([k, v]) => (
                <div key={k} className="rounded-lg border border-default-200/60 p-3">
                  <p className="text-[10px] uppercase tracking-widest text-default-400">{t(`health.count.${k}`)}</p>
                  <p className="text-xl font-black tabular-nums">{v}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}