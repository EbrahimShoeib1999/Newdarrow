import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardHeader, CardBody, Table, TableHeader, TableColumn, TableBody, TableRow, TableCell, Button, Spinner, Chip, Input, Select, SelectItem, Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, useDisclosure } from "@heroui/react";
import { RefreshCw, AlertTriangle } from "lucide-react";
import { PlatformService, type ImpersonationRecord, type PlatformCompany } from "@/features/platform/api/platform.service";

export default function PlatformImpersonationPage() {
  const { t } = useTranslation("platform");
  const [items, setItems] = useState<ImpersonationRecord[]>([]);
  const [companies, setCompanies] = useState<PlatformCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [companyId, setCompanyId] = useState("");
  const [reason, setReason] = useState("");
  const { isOpen, onOpen, onClose } = useDisclosure();

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const [imp, comp] = await Promise.all([
        PlatformService.listImpersonation({ page: 1, limit: 100 }),
        PlatformService.listCompanies({ page: 1, limit: 100 }),
      ]);
      setItems(imp.items); setCompanies(comp.items);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);

  const start = async () => {
    if (!companyId || reason.trim().length < 3) { setError(t("impersonation.reasonRequired")); return; }
    setSaving(true); setError(null);
    try { await PlatformService.startImpersonation({ companyId, reason }); onClose(); setReason(""); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setSaving(false); }
  };
  const stop = async (id: string) => {
    try { await PlatformService.stopImpersonation(id); await load(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };

  return (
    <div className="space-y-4">
      <Card className="border border-default-200/60 shadow-sm">
        <CardHeader className="flex items-center justify-between p-4">
          <div><h2 className="text-lg font-bold">{t("impersonation.title")}</h2><p className="text-xs text-default-500">{t("impersonation.description")}</p></div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.refresh")} onPress={load}><RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /></Button>
            <Button size="sm" color="primary" onPress={onOpen}>{t("impersonation.start")}</Button>
          </div>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {error && <div className="flex items-center gap-3 p-4 text-danger"><AlertTriangle className="w-5 h-5" /><span className="text-sm flex-1">{error}</span><Button size="sm" color="danger" variant="flat" onPress={load}>{t("actions.retry")}</Button></div>}
          <Table aria-label={t("impersonation.title")} shadow="none">
            <TableHeader>
              <TableColumn>{t("impersonation.company")}</TableColumn>
              <TableColumn>{t("impersonation.reason")}</TableColumn>
              <TableColumn>{t("impersonation.started")}</TableColumn>
              <TableColumn>{t("actions.status")}</TableColumn>
              <TableColumn>{t("actions.actions")}</TableColumn>
            </TableHeader>
            <TableBody emptyContent={loading ? t("actions.loading") : t("actions.noData")} isLoading={loading} loadingContent={<Spinner label={t("actions.loading")} />}>
              {items.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-semibold">{r.companyName}</TableCell>
                  <TableCell className="text-xs max-w-xs truncate">{r.reason}</TableCell>
                  <TableCell className="text-xs">{new Date(r.startedAt).toLocaleString()}</TableCell>
                  <TableCell><Chip size="sm" variant="dot" color={r.status === "ACTIVE" ? "warning" : "default"}>{r.status}</Chip></TableCell>
                  <TableCell><Button size="sm" variant="light" color="danger" onPress={() => stop(r.id)} isDisabled={r.status !== "ACTIVE"}>{t("impersonation.stop")}</Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardBody>
      </Card>

      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalContent>
          <ModalHeader>{t("impersonation.start")}</ModalHeader>
          <ModalBody className="space-y-3">
            <Select label={t("impersonation.company")} selectedKeys={companyId ? [companyId] : []} onSelectionChange={(k) => setCompanyId(Array.from(k as Set<string>)[0] || "")}>
              {companies.map((c) => <SelectItem key={c.id}>{c.name}</SelectItem>)}
            </Select>
            <Input label={t("impersonation.reason")} value={reason} onValueChange={setReason} placeholder={t("impersonation.reasonPlaceholder")} />
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onClose}>{t("actions.cancel")}</Button>
            <Button color="primary" isLoading={saving} onPress={start}>{t("impersonation.start")}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}