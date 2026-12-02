import { useEffect, useRef, useState } from "react";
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
  Select,
  SelectItem,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Spinner,
} from "@heroui/react";
import { Search, AlertTriangle, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { ROLE_LABELS } from "@/lib/permissions";
import type { UserRole } from "@/features/auth/types/auth.types";
import { PlatformService, type PlatformUser } from "@/features/platform/api/platform.service";

const ROLE_FILTERS: UserRole[] = [
  "platform_admin",
  "super_admin",
  "admin",
  "manager",
  "global_hr_manager",
  "employee",
  "viewer",
];

const PAGE_SIZES = [10, 20, 50];

export default function PlatformUsersPage() {
  const { t } = useTranslation("platform");
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [selected, setSelected] = useState<PlatformUser | null>(null);
  const [editRole, setEditRole] = useState<UserRole>("employee");
  const [saving, setSaving] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();

  // Debounce the search box so we don't hit the API on every keystroke.
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [search]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await PlatformService.listUsers({
        page,
        limit,
        search: debouncedSearch || undefined,
        role: roleFilter === "ALL" ? undefined : roleFilter.toUpperCase(),
        status: statusFilter === "ALL" ? undefined : statusFilter.toUpperCase(),
      });
      setUsers(res.items);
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
  }, [page, limit, debouncedSearch, roleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const openEdit = (u: PlatformUser) => {
    setSelected(u);
    setEditRole((u.role.toLowerCase() as UserRole) ?? "employee");
    onOpen();
  };

  const saveRole = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      if (editRole.toLowerCase() !== selected.role.toLowerCase()) {
        await PlatformService.updateUserRole(selected.id, editRole.toUpperCase());
      }
      onClose();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (target: PlatformUser, newStatus: "active" | "suspended" | "disabled") => {
    const statusMap = { active: "ACTIVE", suspended: "SUSPENDED", disabled: "REMOVED" } as const;
    try {
      await PlatformService.updateUserStatus(target.id, statusMap[newStatus]);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const rangeStart = total === 0 ? 0 : (page - 1) * limit + 1;
  const rangeEnd = Math.min(page * limit, total);

  return (
    <div className="space-y-4">
      <Card className="border border-default-200/60 shadow-sm">
        <CardHeader className="flex flex-col gap-3 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">{t("users.title")}</h2>
              <p className="text-xs text-default-500">{t("users.description")}</p>
            </div>
            <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.refresh")} onPress={load}>
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              size="sm"
              aria-label={t("actions.search")}
              placeholder={t("actions.search")}
              startContent={<Search className="w-4 h-4 text-default-400" />}
              value={search}
              onValueChange={setSearch}
              className="w-full sm:w-64"
            />
            <Select
              size="sm"
              className="w-40"
              aria-label={t("users.role")}
              selectedKeys={[roleFilter]}
              onSelectionChange={(k) => {
                setRoleFilter(Array.from(k as Set<string>)[0] || "ALL");
                setPage(1);
              }}
            >
              {(["ALL", ...ROLE_FILTERS] as string[]).map((r) => {
                const label = r === "ALL" ? t("actions.all") : ROLE_LABELS[r as UserRole]?.en || r;
                return (
                  <SelectItem key={r} textValue={label}>{label}</SelectItem>
                );
              })}
            </Select>
            <Select
              size="sm"
              className="w-36"
              aria-label={t("users.accountStatus")}
              selectedKeys={[statusFilter]}
              onSelectionChange={(k) => {
                setStatusFilter(Array.from(k as Set<string>)[0] || "ALL");
                setPage(1);
              }}
            >
              <SelectItem key="ALL">{t("actions.all")}</SelectItem>
              <SelectItem key="active">{t("actions.active")}</SelectItem>
              <SelectItem key="suspended">{t("users.suspend")}</SelectItem>
            </Select>
          </div>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {error && (
            <div className="flex items-center gap-3 p-4 text-danger">
              <AlertTriangle className="w-5 h-5" />
              <span className="text-sm flex-1">{error}</span>
              <Button size="sm" color="danger" variant="flat" onPress={load}>{t("actions.retry")}</Button>
            </div>
          )}
          <Table aria-label={t("users.title")} shadow="none">
            <TableHeader>
              <TableColumn>{t("users.name")}</TableColumn>
              <TableColumn>{t("users.company")}</TableColumn>
              <TableColumn>{t("users.role")}</TableColumn>
              <TableColumn>{t("users.accountStatus")}</TableColumn>
              <TableColumn>{t("actions.actions")}</TableColumn>
            </TableHeader>
            <TableBody
              emptyContent={loading ? t("actions.loading") : t("actions.noData")}
              isLoading={loading}
              loadingContent={<Spinner label={t("actions.loading")} />}
            >
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="font-semibold">{u.name}</div>
                    <div className="text-xs text-default-500">{u.email}</div>
                  </TableCell>
                  <TableCell>{u.companyName || "—"}</TableCell>
                  <TableCell>
                    <Chip size="sm" variant="flat" color={u.isPlatformAdmin ? "danger" : "primary"}>
                      {ROLE_LABELS[u.role.toLowerCase() as UserRole]?.en || u.role}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <Chip size="sm" variant="dot" color={u.status === "active" ? "success" : "warning"}>
                      {u.status.toUpperCase()}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant="flat" color="primary" onPress={() => openEdit(u)}>
                        {t("users.editRole")}
                      </Button>
                      {u.status === "active" ? (
                        <>
                          <Button size="sm" variant="light" color="warning" onPress={() => changeStatus(u, "suspended")}>
                            {t("users.suspend")}
                          </Button>
                          <Button size="sm" variant="light" color="danger" onPress={() => changeStatus(u, "disabled")}>
                            {t("users.disable")}
                          </Button>
                        </>
                      ) : (
                        <Button size="sm" variant="flat" color="success" onPress={() => changeStatus(u, "active")}>
                          {t("users.reactivate")}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardBody>
      </Card>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1">
        <p className="text-xs text-default-500">
          {rangeStart}–{rangeEnd} {t("actions.of")} {total}
        </p>
        <div className="flex items-center gap-2">
          <Select
            size="sm"
            className="w-28"
            aria-label={t("actions.pageSize")}
            selectedKeys={[String(limit)]}
            onSelectionChange={(k) => {
              setLimit(Number(Array.from(k as Set<string>)[0]) || 20);
              setPage(1);
            }}
          >
            {PAGE_SIZES.map((s) => (
              <SelectItem key={String(s)}>{s}</SelectItem>
            ))}
          </Select>
          <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.previous")} onPress={() => setPage((p) => Math.max(1, p - 1))} isDisabled={page <= 1 || loading}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-xs font-semibold tabular-nums">
            {page} / {totalPages}
          </span>
          <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.next")} onPress={() => setPage((p) => Math.min(totalPages, p + 1))} isDisabled={page >= totalPages || loading}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalContent>
          <ModalHeader>{t("users.editRole")}: {selected?.name}</ModalHeader>
          <ModalBody>
            <Select
              label={t("users.role")}
              selectedKeys={[editRole]}
              onSelectionChange={(k) => setEditRole(Array.from(k as Set<string>)[0] as UserRole)}
            >
              {ROLE_FILTERS.filter((r) => r !== "platform_admin").map((r) => (
                <SelectItem key={r}>{ROLE_LABELS[r]?.en || r}</SelectItem>
              ))}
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