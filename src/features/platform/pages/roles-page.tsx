import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RefreshCw, AlertTriangle } from "lucide-react";
import { PlatformService, type RoleInfo } from "@/features/platform/api/platform.service";

export default function PlatformRolesPage() {
  const { t } = useTranslation("platform");
  const [roles, setRoles] = useState<RoleInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    setLoading(true); setError(null);
    try { setRoles((await PlatformService.listRoles()).roles); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h2 className="text-lg font-bold">{t("roles.title")}</h2><p className="text-xs text-default-500">{t("roles.description")}</p></div>
        <Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw className="mr-2 h-4 w-4" />{t("actions.refresh")}</Button>
      </div>
      {error && <div className="flex items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-destructive"><AlertTriangle className="h-5 w-5" /><span className="text-sm flex-1">{error}</span></div>}
      {loading ? <p className="text-sm text-default-500">{t("actions.loading")}</p> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {roles.map((r) => (
            <Card key={r.role} className="border border-default-200/70 shadow-sm">
              <CardHeader className="pb-2"><span className="text-sm font-black">{r.role}</span></CardHeader>
              <CardContent className="flex flex-wrap gap-1.5">
                {r.permissions.length === 0 ? <span className="text-xs text-default-400">—</span> : r.permissions.map((p) => <Badge key={p} variant="secondary" className="text-[10px] font-mono">{p}</Badge>)}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}