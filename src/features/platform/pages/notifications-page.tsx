import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, AlertTriangle, Bell, CheckCheck } from "lucide-react";
import { PlatformService, type PlatformNotification } from "@/features/platform/api/platform.service";
import { cn } from "@/lib/utils";

const SEV_TONE: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  critical: "destructive", warning: "secondary", info: "outline",
};

export default function PlatformNotificationsPage() {
  const { t } = useTranslation("platform");
  const [items, setItems] = useState<PlatformNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const r = await PlatformService.listNotifications({ page: 1, limit: 100 });
      setItems(r.items); setUnread(r.unread);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);

  const markRead = async (id: string) => {
    try { await PlatformService.markNotificationRead(id); await load(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };
  const markAll = async () => {
    try { await PlatformService.markAllNotificationsRead(); await load(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h2 className="text-lg font-bold">{t("notifications.title")}</h2><p className="text-xs text-default-500">{t("notifications.description")}</p></div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void markAll()}><CheckCheck className="mr-2 h-4 w-4" />{t("notifications.markAll")}</Button>
          <Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw className={cn("mr-2 h-4 w-4", loading && "animate-spin")} />{t("actions.refresh")}</Button>
        </div>
      </div>
      {error && <div className="flex items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-destructive"><AlertTriangle className="h-5 w-5" /><span className="text-sm flex-1">{error}</span><Button size="sm" variant="outline" onClick={() => void load()}>{t("actions.retry")}</Button></div>}
      {loading ? (
        <p className="text-sm text-default-500">{t("actions.loading")}</p>
      ) : items.length === 0 ? (
        <Card className="border border-default-200/70"><CardContent className="flex flex-col items-center gap-2 p-10 text-center text-default-500"><Bell className="h-8 w-8" /><p className="text-sm">{t("notifications.empty")}</p></CardContent></Card>
      ) : (
        <div className="space-y-2">
          {items.map((n) => (
            <Card key={n.id} className={cn("border shadow-sm", n.read ? "border-default-200/60" : "border-primary/40 bg-primary/5")}>
              <CardContent className="flex items-start justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant={SEV_TONE[n.severity] ?? "outline"}>{n.category}</Badge>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-primary" />}
                  </div>
                  <p className="mt-1 text-sm font-semibold">{n.title}</p>
                  <p className="text-xs text-default-500">{n.message}</p>
                  <p className="mt-1 text-[11px] text-default-400">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
                {!n.read && <Button size="sm" variant="outline" onClick={() => void markRead(n.id)}>{t("notifications.markRead")}</Button>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <p className="px-1 text-xs text-default-500">{t("notifications.unread")}: {unread}</p>
    </div>
  );
}