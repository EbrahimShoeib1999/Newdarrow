import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardHeader, CardBody, Table, TableHeader, TableColumn, TableBody, TableRow, TableCell, Button, Spinner, Chip } from "@heroui/react";
import { RefreshCw, AlertTriangle } from "lucide-react";
import { PlatformService, type PlatformSession } from "@/features/platform/api/platform.service";

export default function PlatformSessionsPage() {
  const { t } = useTranslation("platform");
  const [items, setItems] = useState<PlatformSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    setLoading(true); setError(null);
    try { setItems((await PlatformService.listSessions({ page: 1, limit: 100 })).items); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  const revoke = async (id: string) => {
    try { await PlatformService.revokeSession(id); await load(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };
  return (
    <div className="space-y-4">
      <Card className="border border-default-200/60 shadow-sm">
        <CardHeader className="flex items-center justify-between p-4">
          <div><h2 className="text-lg font-bold">{t("sessions.title")}</h2><p className="text-xs text-default-500">{t("sessions.description")}</p></div>
          <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.refresh")} onPress={load}><RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /></Button>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {error && <div className="flex items-center gap-3 p-4 text-danger"><AlertTriangle className="w-5 h-5" /><span className="text-sm flex-1">{error}</span><Button size="sm" color="danger" variant="flat" onPress={load}>{t("actions.retry")}</Button></div>}
          <Table aria-label={t("sessions.title")} shadow="none">
            <TableHeader>
              <TableColumn>{t("users.name")}</TableColumn>
              <TableColumn>{t("sessions.started")}</TableColumn>
              <TableColumn>{t("sessions.expires")}</TableColumn>
              <TableColumn>{t("actions.status")}</TableColumn>
              <TableColumn>{t("actions.actions")}</TableColumn>
            </TableHeader>
            <TableBody emptyContent={loading ? t("actions.loading") : t("actions.noData")} isLoading={loading} loadingContent={<Spinner label={t("actions.loading")} />}>
              {items.map((s) => (
                <TableRow key={s.id}>
                  <TableCell><div className="font-semibold">{s.userName}</div><div className="text-xs text-default-500">{s.userEmail}</div></TableCell>
                  <TableCell className="text-xs">{new Date(s.createdAt).toLocaleString()}</TableCell>
                  <TableCell className="text-xs">{new Date(s.expiresAt).toLocaleString()}</TableCell>
                  <TableCell><Chip size="sm" variant="dot" color={s.status === "ACTIVE" ? "success" : "default"}>{s.status}</Chip></TableCell>
                  <TableCell><Button size="sm" variant="light" color="danger" onPress={() => revoke(s.id)} isDisabled={s.status !== "ACTIVE"}>{t("sessions.revoke")}</Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}