import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardHeader, CardBody, Table, TableHeader, TableColumn, TableBody, TableRow, TableCell, Input, Button, Spinner, Chip, Select, SelectItem, Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, useDisclosure } from "@heroui/react";
import { Search, RefreshCw, AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import { PlatformService, type PlatformStaff } from "@/features/platform/api/platform.service";
import { useAuth } from "@/features/auth/context/auth-context";

const ROLES = ["SUPER_ADMIN", "PLATFORM_ADMIN", "AUDITOR", "SUPPORT", "BILLING_ADMIN", "OPERATIONS_ADMIN"];

export default function PlatformStaffPage() {
  const { t } = useTranslation("platform");
  const { user } = useAuth();
  const [items, setItems] = useState<PlatformStaff[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<PlatformStaff | null>(null);
  const [role, setRole] = useState("PLATFORM_ADMIN");
  const [saving, setSaving] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();

  useEffect(() => {
    const id = setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 350);
    return () => clearTimeout(id);
  }, [search]);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const res = await PlatformService.listStaff({ page, limit, search: debounced || undefined });
      setItems(res.items); setTotal(res.total);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); /* eslint-disable-next-line */ }, [page, debounced]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const openRole = (s: PlatformStaff) => { setSelected(s); setRole(s.platformRole ?? "PLATFORM_ADMIN"); onOpen(); };
  const saveRole = async () => {
    if (!selected) return;
    setSaving(true);
    try { await PlatformService.changeStaffRole(selected.id, role); onClose(); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setSaving(false); }
  };
  const toggleStatus = async (s: PlatformStaff) => {
    try { await PlatformService.changeStaffStatus(s.id, !s.isPlatformAdmin); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };

  return (
    <div className="space-y-4">
      <Card className="border border-default-200/60 shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row justify-between gap-3 p-4">
          <div><h2 className="text-lg font-bold">{t("staff.title")}</h2><p className="text-xs text-default-500">{t("staff.description")}</p></div>
          <div className="flex items-center gap-2">
            <Input size="sm" aria-label={t("actions.search")} placeholder={t("actions.search")} startContent={<Search className="w-4 h-4 text-default-400" />} value={search} onValueChange={setSearch} className="max-w-xs" />
            <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.refresh")} onPress={load}><RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /></Button>
          </div>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {error && <div className="flex items-center gap-3 p-4 text-danger"><AlertTriangle className="w-5 h-5" /><span className="text-sm flex-1">{error}</span><Button size="sm" color="danger" variant="flat" onPress={load}>{t("actions.retry")}</Button></div>}
          <Table aria-label={t("staff.title")} shadow="none">
            <TableHeader>
              <TableColumn>{t("users.name")}</TableColumn>
              <TableColumn>{t("users.role")}</TableColumn>
              <TableColumn>{t("actions.status")}</TableColumn>
              <TableColumn>{t("staff.created")}</TableColumn>
              <TableColumn>{t("actions.actions")}</TableColumn>
            </TableHeader>
            <TableBody emptyContent={loading ? t("actions.loading") : t("actions.noData")} isLoading={loading} loadingContent={<Spinner label={t("actions.loading")} />}>
              {items.map((s) => {
                const isSelf = s.id === user?.id;
                return (
                  <TableRow key={s.id}>
                    <TableCell><div className="font-semibold">{s.name}</div><div className="text-xs text-default-500">{s.email}</div></TableCell>
                    <TableCell><Chip size="sm" variant="flat" color="danger">{s.platformRole ?? "PLATFORM_ADMIN"}</Chip></TableCell>
                    <TableCell><Chip size="sm" variant="dot" color={s.isPlatformAdmin ? "success" : "default"}>{s.isPlatformAdmin ? t("actions.active") : t("actions.inactive")}</Chip></TableCell>
                    <TableCell className="text-xs text-default-500">{new Date(s.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Button size="sm" variant="flat" color="primary" isDisabled={isSelf} onPress={() => openRole(s)}>{t("staff.changeRole")}</Button>
                        <Button size="sm" variant="light" color={s.isPlatformAdmin ? "warning" : "success"} isDisabled={isSelf} onPress={() => toggleStatus(s)}>{s.isPlatformAdmin ? t("staff.deactivate") : t("staff.activate")}</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardBody>
      </Card>
      <div className="flex items-center justify-between px-1">
        <p className="text-xs text-default-500">{total === 0 ? 0 : (page - 1) * limit + 1}–{Math.min(page * limit, total)} {t("actions.of")} {total}</p>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.previous")} onPress={() => setPage((p) => Math.max(1, p - 1))} isDisabled={page <= 1 || loading}><ChevronLeft className="w-4 h-4" /></Button>
          <span className="text-xs font-semibold tabular-nums">{page} / {totalPages}</span>
          <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.next")} onPress={() => setPage((p) => Math.min(totalPages, p + 1))} isDisabled={page >= totalPages || loading}><ChevronRight className="w-4 h-4" /></Button>
        </div>
      </div>

      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalContent>
          <ModalHeader>{t("staff.changeRole")}: {selected?.name}</ModalHeader>
          <ModalBody>
            <Select label={t("users.role")} selectedKeys={[role]} onSelectionChange={(k) => setRole(Array.from(k as Set<string>)[0] || "PLATFORM_ADMIN")}>
              {ROLES.map((r) => <SelectItem key={r}>{r}</SelectItem>)}
            </Select>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onClose}>{t("actions.cancel")}</Button>
            <Button color="primary" isLoading={saving} onPress={saveRole}>{t("actions.save")}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}