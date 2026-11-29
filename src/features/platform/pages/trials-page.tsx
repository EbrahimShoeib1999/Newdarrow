import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardHeader, CardBody, Table, TableHeader, TableColumn, TableBody, TableRow, TableCell, Button, Spinner, Chip, Select, SelectItem } from "@heroui/react";
import { RefreshCw, AlertTriangle } from "lucide-react";
import { PlatformService, type TrialRecord } from "@/features/platform/api/platform.service";

const FILTERS = ["ALL", "ACTIVE", "EXPIRING", "EXPIRED", "CONVERTED"];

export default function PlatformTrialsPage() {
  const { t } = useTranslation("platform");
  const [items, setItems] = useState<TrialRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const r = await PlatformService.listTrials({ page: 1, limit: 100, status: status === "ALL" ? undefined : status });
      setItems(r.items); setTotal(r.total);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); /* eslint-disable-next-line */ }, [status]);

  return (
    <div className="space-y-4">
      <Card className="border border-default-200/60 shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row justify-between gap-3 p-4">
          <div><h2 className="text-lg font-bold">{t("trials.title")}</h2><p className="text-xs text-default-500">{t("trials.description")}</p></div>
          <div className="flex items-center gap-2">
            <Select size="sm" className="w-40" aria-label={t("actions.status")} selectedKeys={[status]} onSelectionChange={(k) => setStatus(Array.from(k as Set<string>)[0] || "ALL")}>
              {FILTERS.map((f) => <SelectItem key={f}>{f === "ALL" ? t("actions.all") : f}</SelectItem>)}
            </Select>
            <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.refresh")} onPress={load}><RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /></Button>
          </div>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {error && <div className="flex items-center gap-3 p-4 text-danger"><AlertTriangle className="w-5 h-5" /><span className="text-sm flex-1">{error}</span><Button size="sm" color="danger" variant="flat" onPress={load}>{t("actions.retry")}</Button></div>}
          <Table aria-label={t("trials.title")} shadow="none">
            <TableHeader>
              <TableColumn>{t("trials.company")}</TableColumn>
              <TableColumn>{t("trials.status")}</TableColumn>
              <TableColumn>{t("trials.started")}</TableColumn>
              <TableColumn>{t("trials.expires")}</TableColumn>
              <TableColumn>{t("trials.remaining")}</TableColumn>
            </TableHeader>
            <TableBody emptyContent={loading ? t("actions.loading") : t("actions.noData")} isLoading={loading} loadingContent={<Spinner label={t("actions.loading")} />}>
              {items.map((tr) => (
                <TableRow key={tr.id}>
                  <TableCell className="font-semibold">{tr.companyName}</TableCell>
                  <TableCell><Chip size="sm" variant="dot" color={tr.status === "ACTIVE" ? "success" : tr.status === "EXPIRED" ? "default" : "warning"}>{tr.status}</Chip></TableCell>
                  <TableCell className="text-xs">{new Date(tr.claimedAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-xs">{new Date(tr.expiresAt).toLocaleDateString()}</TableCell>
                  <TableCell className="tabular-nums font-semibold">{tr.daysRemaining}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardBody>
      </Card>
      <p className="px-1 text-xs text-default-500">{total} {t("trials.total")}</p>
    </div>
  );
}