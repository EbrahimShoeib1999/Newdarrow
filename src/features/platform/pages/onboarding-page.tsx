import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { RefreshCw, AlertTriangle } from "lucide-react";
import { PlatformService, type CompanyOnboarding } from "@/features/platform/api/platform.service";

const STATE_TONE: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  COMPLETED: "default", READY: "default", IN_PROGRESS: "secondary", NOT_STARTED: "outline", BLOCKED: "destructive",
};

export default function PlatformOnboardingPage() {
  const { t } = useTranslation("platform");
  const [items, setItems] = useState<CompanyOnboarding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    setLoading(true); setError(null);
    try { setItems(await PlatformService.getOnboarding(100)); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h2 className="text-lg font-bold">{t("onboarding.title")}</h2><p className="text-xs text-default-500">{t("onboarding.description")}</p></div>
        <Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />{t("actions.refresh")}</Button>
      </div>
      {error && <div className="flex items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-destructive"><AlertTriangle className="h-5 w-5" /><span className="text-sm flex-1">{error}</span><Button size="sm" variant="outline" onClick={() => void load()}>{t("actions.retry")}</Button></div>}
      {loading ? (
        <p className="text-sm text-default-500">{t("actions.loading")}</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-default-500">{t("actions.noData")}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((c) => (
            <Card key={c.companyId} className="border border-default-200/70 shadow-sm">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-bold">{c.companyName}</span>
                  <Badge variant={STATE_TONE[c.state] ?? "outline"}>{c.state}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-xs text-default-500">
                  <span>{t("onboarding.completion")}</span>
                  <span className="font-semibold tabular-nums">{c.percent}%</span>
                </div>
                <Progress value={c.percent} />
                <div className="flex flex-wrap gap-1.5">
                  {c.checks.map((ch) => (
                    <Badge key={ch.key} variant={ch.ok ? "default" : "secondary"} className="text-[10px]">
                      {t(`onboarding.check.${ch.key}`)}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}