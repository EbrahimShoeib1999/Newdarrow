import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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
  Input,
  Button,
  Chip,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Select,
  SelectItem,
  useDisclosure,
  Spinner,
} from "@heroui/react";
import { Search, AlertTriangle, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import {
  PlatformService,
  type CompanyStatus,
  type PlatformCompany,
} from "@/features/platform/api/platform.service";

const STATUS_OPTIONS: CompanyStatus[] = [
  "ACTIVE",
  "SUSPENDED",
  "ARCHIVED",
  "PROVISIONING",
  "PENDING_SETUP",
];

function statusColor(status: CompanyStatus | null): "success" | "warning" | "danger" | "default" {
  switch (status) {
    case "ACTIVE":
      return "success";
    case "SUSPENDED":
      return "warning";
    case "ARCHIVED":
      return "danger";
    default:
      return "default";
  }
}

export default function PlatformCompaniesPage() {
  const { t } = useTranslation("platform");
  const navigate = useNavigate();
  const [data, setData] = useState<PlatformCompany[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selected, setSelected] = useState<PlatformCompany | null>(null);
  const [nextStatus, setNextStatus] = useState<CompanyStatus>("ACTIVE");
  const [saving, setSaving] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();

  useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [search]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await PlatformService.listCompanies({ page, limit, search: debouncedSearch || undefined });
      setData(res.items);
      setTotal(res.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const filtered = data;

  const openChange = (company: PlatformCompany) => {
    setSelected(company);
    setNextStatus((company.status as CompanyStatus) ?? "ACTIVE");
    onOpen();
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await PlatformService.changeCompanyStatus(selected.id, nextStatus);
      onClose();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border border-default-200/60 shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row justify-between gap-3 p-4">
          <div>
            <h2 className="text-lg font-bold">{t("companies.title")}</h2>
            <p className="text-xs text-default-500">{t("companies.description")}</p>
          </div>
          <div className="flex items-center gap-2">
            <Input
              size="sm"
              aria-label={t("actions.search")}
              placeholder={t("actions.search")}
              startContent={<Search className="w-4 h-4 text-default-400" />}
              value={search}
              onValueChange={setSearch}
              className="max-w-xs"
            />
            <Button
              size="sm"
              variant="flat"
              isIconOnly
              aria-label={t("actions.refresh")}
              onPress={() => load()}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {error && (
            <div className="flex items-center gap-3 p-4 text-danger">
              <AlertTriangle className="w-5 h-5" />
              <span className="text-sm flex-1">{error}</span>
              <Button size="sm" color="danger" variant="flat" onPress={() => load()}>
                {t("actions.retry")}
              </Button>
            </div>
          )}
          <Table aria-label={t("companies.title")} shadow="none">
            <TableHeader>
              <TableColumn>{t("companies.name")}</TableColumn>
              <TableColumn>{t("companies.code")}</TableColumn>
              <TableColumn>{t("companies.status")}</TableColumn>
              <TableColumn>{t("companies.plan")}</TableColumn>
              <TableColumn>{t("companies.members")}</TableColumn>
              <TableColumn>{t("companies.branches")}</TableColumn>
              <TableColumn>{t("actions.actions")}</TableColumn>
            </TableHeader>
            <TableBody
              emptyContent={loading ? t("actions.loading") : t("actions.noData")}
              isLoading={loading}
              loadingContent={<Spinner label={t("actions.loading")} />}
            >
              {filtered.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <div className="font-semibold">{c.name}</div>
                    <div className="text-xs text-default-400 font-mono">{c.id}</div>
                  </TableCell>
                  <TableCell>{c.code || "—"}</TableCell>
                  <TableCell>
                    <Chip size="sm" variant="flat" color={statusColor(c.status)}>
                      {c.status || "—"}
                    </Chip>
                  </TableCell>
                  <TableCell className="text-xs">
                    {c.subscription?.plan?.name || c.subscription?.planId || "—"}
                  </TableCell>
                  <TableCell>{c._count?.memberships ?? 0}</TableCell>
                  <TableCell>{c._count?.branches ?? 0}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant="flat" color="primary" onPress={() => navigate(`/platform/companies/${c.id}`)}>
                        {t("actions.view")}
                      </Button>
                      <Button size="sm" variant="light" onPress={() => openChange(c)}>
                        {t("actions.changeStatus")}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardBody>
      </Card>

      {/* Pagination */}
      <div className="flex items-center justify-between px-1">
        <p className="text-xs text-default-500">
          {total === 0 ? 0 : (page - 1) * limit + 1}–{Math.min(page * limit, total)} {t("actions.of")} {total}
        </p>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.previous")} onPress={() => setPage((p) => Math.max(1, p - 1))} isDisabled={page <= 1 || loading}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-xs font-semibold tabular-nums">{page} / {totalPages}</span>
          <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.next")} onPress={() => setPage((p) => Math.min(totalPages, p + 1))} isDisabled={page >= totalPages || loading}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalContent>
          <ModalHeader>{t("companies.changeStatus")}</ModalHeader>
          <ModalBody>
            <p className="text-sm text-default-500 mb-3">
              {t("companies.name")}: <span className="font-semibold text-foreground">{selected?.name}</span>
            </p>
            <Select
              label={t("companies.newStatus")}
              selectedKeys={[nextStatus]}
              onSelectionChange={(k) => setNextStatus(Array.from(k as Set<string>)[0] as CompanyStatus)}
            >
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s}>{s}</SelectItem>
              ))}
            </Select>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onClose}>{t("actions.cancel")}</Button>
            <Button color="primary" isLoading={saving} onPress={handleSave}>{t("actions.update")}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}