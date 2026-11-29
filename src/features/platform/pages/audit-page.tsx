import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Card,
  CardHeader,
  CardBody,
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Button,
  Chip,
  Spinner,
} from "@heroui/react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { PlatformService, type PlatformAuditEntry } from "@/features/platform/api/platform.service";

export default function PlatformAuditPage() {
  const { t } = useTranslation("platform");
  const [items, setItems] = useState<PlatformAuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await PlatformService.listAudit({ page: 1, limit: 100 });
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-4">
      <Card className="border border-default-200/60 shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row justify-between gap-3 p-4">
          <div>
            <h2 className="text-lg font-bold">{t("audit.title")}</h2>
            <p className="text-xs text-default-500">{t("audit.description")}</p>
          </div>
          <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.refresh")} onPress={load}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {error && (
            <div className="flex items-center gap-3 p-4 text-danger">
              <AlertTriangle className="w-5 h-5" />
              <span className="text-sm flex-1">{error}</span>
              <Button size="sm" color="danger" variant="flat" onPress={load}>{t("actions.retry")}</Button>
            </div>
          )}
          <Table aria-label={t("audit.title")} shadow="none">
            <TableHeader>
              <TableColumn>{t("audit.timestamp")}</TableColumn>
              <TableColumn>{t("audit.action")}</TableColumn>
              <TableColumn>{t("audit.category")}</TableColumn>
              <TableColumn>{t("audit.actor")}</TableColumn>
              <TableColumn>{t("audit.target")}</TableColumn>
              <TableColumn>{t("audit.tenant")}</TableColumn>
            </TableHeader>
            <TableBody
              emptyContent={loading ? t("actions.loading") : t("actions.noData")}
              isLoading={loading}
              loadingContent={<Spinner label={t("actions.loading")} />}
            >
              {items.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-mono text-xs text-default-500">
                    {new Date(a.timestamp).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <Chip size="sm" variant="flat" color="primary">{a.action}</Chip>
                  </TableCell>
                  <TableCell className="text-xs">{a.category}</TableCell>
                  <TableCell className="text-xs">{a.actorEmail || a.actorId}</TableCell>
                  <TableCell className="text-xs font-mono">
                    {a.targetEntity}{a.targetId ? ` · ${a.targetId}` : ""}
                  </TableCell>
                  <TableCell className="text-xs">{a.targetTenant || "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}