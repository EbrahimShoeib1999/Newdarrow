import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardHeader, CardBody, Table, TableHeader, TableColumn, TableBody, TableRow, TableCell, Button, Spinner, Chip } from "@heroui/react";
import { RefreshCw, AlertTriangle } from "lucide-react";
import { PlatformService, type PlatformInvoice } from "@/features/platform/api/platform.service";

export default function PlatformInvoicesPage() {
  const { t } = useTranslation("platform");
  const [items, setItems] = useState<PlatformInvoice[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    setLoading(true); setError(null);
    try { const r = await PlatformService.listInvoices({ page: 1, limit: 100 }); setItems(r.items); setTotal(r.total); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  return (
    <div className="space-y-4">
      <Card className="border border-default-200/60 shadow-sm">
        <CardHeader className="flex items-center justify-between p-4">
          <div><h2 className="text-lg font-bold">{t("invoices.title")}</h2><p className="text-xs text-default-500">{t("invoices.description")}</p></div>
          <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.refresh")} onPress={load}><RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /></Button>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {error && <div className="flex items-center gap-3 p-4 text-danger"><AlertTriangle className="w-5 h-5" /><span className="text-sm flex-1">{error}</span><Button size="sm" color="danger" variant="flat" onPress={load}>{t("actions.retry")}</Button></div>}
          <Table aria-label={t("invoices.title")} shadow="none">
            <TableHeader>
              <TableColumn>{t("invoices.number")}</TableColumn>
              <TableColumn>{t("invoices.company")}</TableColumn>
              <TableColumn>{t("invoices.amount")}</TableColumn>
              <TableColumn>{t("invoices.status")}</TableColumn>
              <TableColumn>{t("invoices.issued")}</TableColumn>
            </TableHeader>
            <TableBody emptyContent={loading ? t("actions.loading") : t("actions.noData")} isLoading={loading} loadingContent={<Spinner label={t("actions.loading")} />}>
              {items.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-semibold">{r.invoiceNumber}</TableCell>
                  <TableCell className="text-xs">{r.companyName}</TableCell>
                  <TableCell className="tabular-nums">{r.currency} {r.grandTotal}</TableCell>
                  <TableCell><Chip size="sm" variant="flat" color={r.status === "PAID" ? "success" : "default"}>{r.status}</Chip></TableCell>
                  <TableCell className="text-xs">{new Date(r.issueDate).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}