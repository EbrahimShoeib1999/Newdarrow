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
  Input,
  Button,
  Chip,
  Select,
  SelectItem,
  Checkbox,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Spinner,
} from "@heroui/react";
import { Plus, AlertTriangle, RefreshCw, Trash2 } from "lucide-react";
import { PlatformService, type ModuleCatalogEntry } from "@/features/platform/api/platform.service";

const CATEGORIES = ["CORE", "SALES", "MARKETING", "HR", "FINANCE", "SUPPORT", "ANALYTICS", "OPERATIONS", "HUMAN_RESOURCES", "CUSTOM"];

export default function PlatformModulesPage() {
  const { t } = useTranslation("platform");
  const [modules, setModules] = useState<ModuleCatalogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<"create" | "edit">("create");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("CORE");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setModules(await PlatformService.listModules());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setMode("create");
    setEditingId(null);
    setKey("");
    setName("");
    setCategory("CORE");
    setIsActive(true);
    setError(null);
    onOpen();
  };

  const openEdit = (m: ModuleCatalogEntry) => {
    setMode("edit");
    setEditingId(m.id);
    setKey(m.key);
    setName(m.name);
    setCategory(m.category || "CORE");
    setIsActive(m.isActive);
    setError(null);
    onOpen();
  };

  const handleSave = async () => {
    if (!key || !name) return;
    setSaving(true);
    setError(null);
    try {
      if (mode === "create") {
        await PlatformService.createModule({ key, name, category, isActive });
      } else if (editingId) {
        await PlatformService.updateModule(editingId, { name, category, isActive, key });
      }
      onClose();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (m: ModuleCatalogEntry) => {
    if (!window.confirm(t("modules.deleteConfirm", { key: m.key }))) return;
    try {
      await PlatformService.deleteModule(m.id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border border-default-200/60 shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row justify-between gap-3 p-4">
          <div>
            <h2 className="text-lg font-bold">{t("modules.title")}</h2>
            <p className="text-xs text-default-500">{t("modules.description")}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.refresh")} onPress={load}>
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
            <Button size="sm" color="primary" startContent={<Plus className="w-4 h-4" />} onPress={openCreate}>
              {t("actions.create")}
            </Button>
          </div>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {error && !isOpen && (
            <div className="flex items-center gap-3 p-4 text-danger">
              <AlertTriangle className="w-5 h-5" />
              <span className="text-sm flex-1">{error}</span>
              <Button size="sm" color="danger" variant="flat" onPress={load}>{t("actions.retry")}</Button>
            </div>
          )}
          <Table aria-label={t("modules.title")} shadow="none">
            <TableHeader>
              <TableColumn>{t("modules.key")}</TableColumn>
              <TableColumn>{t("modules.name")}</TableColumn>
              <TableColumn>{t("modules.category")}</TableColumn>
              <TableColumn>{t("modules.status")}</TableColumn>
              <TableColumn>{t("plans.modules")}</TableColumn>
              <TableColumn>{t("actions.actions")}</TableColumn>
            </TableHeader>
            <TableBody
              emptyContent={loading ? t("actions.loading") : t("actions.noData")}
              isLoading={loading}
              loadingContent={<Spinner label={t("actions.loading")} />}
            >
              {modules.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-mono text-xs">{m.key}</TableCell>
                  <TableCell>
                    <div className="font-semibold">{m.name}</div>
                    {m.nameAr && <div className="text-xs text-default-400">{m.nameAr}</div>}
                  </TableCell>
                  <TableCell className="text-xs">{m.category}</TableCell>
                  <TableCell>
                    <Chip size="sm" variant="dot" color={m.isActive ? "success" : "warning"}>
                      {m.isActive ? t("actions.active") : t("actions.inactive")}
                    </Chip>
                  </TableCell>
                  <TableCell className="text-xs">{m.planEntitlements?.length ?? 0}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant="flat" color="primary" onPress={() => openEdit(m)}>{t("actions.edit")}</Button>
                      <Button size="sm" variant="light" color="danger" isIconOnly aria-label={t("actions.delete")} onPress={() => handleDelete(m)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardBody>
      </Card>

      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalContent>
          <ModalHeader className="flex flex-col items-start">
            <span className="text-lg font-bold">{mode === "create" ? t("modules.createTitle") : t("modules.editTitle")}</span>
          </ModalHeader>
          <ModalBody className="space-y-3">
            {error && isOpen && (
              <div className="flex items-center gap-2 p-3 text-danger bg-danger/10 rounded-lg">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm">{error}</span>
              </div>
            )}
            <Input label={t("modules.key")} value={key} isReadOnly={mode === "edit"} onValueChange={setKey} />
            <Input label={t("modules.name")} value={name} onValueChange={setName} />
            <Select
              label={t("modules.category")}
              selectedKeys={[category]}
              onSelectionChange={(k) => setCategory(Array.from(k as Set<string>)[0] || "CORE")}
            >
              {CATEGORIES.map((c) => (
                <SelectItem key={c}>{c}</SelectItem>
              ))}
            </Select>
            <Checkbox isSelected={isActive} onValueChange={setIsActive}>{t("modules.status")}</Checkbox>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onClose}>{t("actions.cancel")}</Button>
            <Button color="primary" isLoading={saving} isDisabled={!key || !name} onPress={handleSave}>
              {mode === "create" ? t("actions.create") : t("actions.update")}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}