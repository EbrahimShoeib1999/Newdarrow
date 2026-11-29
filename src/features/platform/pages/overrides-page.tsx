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
  Select,
  SelectItem,
  Input,
  Spinner,
  Alert,
} from "@heroui/react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import {
  PlatformService,
  type PlatformOverride,
  type PlatformCompany,
  type ModuleCatalogEntry,
  type OverrideType,
} from "@/features/platform/api/platform.service";

export default function PlatformOverridesPage() {
  const { t } = useTranslation("platform");
  const [overrides, setOverrides] = useState<PlatformOverride[]>([]);
  const [companies, setCompanies] = useState<PlatformCompany[]>([]);
  const [modules, setModules] = useState<ModuleCatalogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [companyId, setCompanyId] = useState("");
  const [moduleKey, setModuleKey] = useState("");
  const [overrideType, setOverrideType] = useState<OverrideType>("GRANT");
  const [reason, setReason] = useState("");

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [o, c, m] = await Promise.all([
        PlatformService.listOverrides({ page: 1, limit: 100 }),
        PlatformService.listCompanies({ page: 1, limit: 100 }),
        PlatformService.listModules(),
      ]);
      setOverrides(o.items);
      setCompanies(c.items);
      setModules(m);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async () => {
    if (!companyId || !moduleKey) {
      setError("Company and module are required");
      return;
    }
    if (!window.confirm(t("overrides.confirm"))) return;
    setSaving(true);
    setError(null);
    try {
      await PlatformService.createOverride({ companyId, moduleKey, overrideType, reason: reason || undefined });
      setReason("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const companyName = (id: string) => companies.find((c) => c.id === id)?.name || id;
  const moduleLabel = (key: string) => {
    const m = modules.find((x) => x.key === key);
    return m ? `${m.name} (${m.key})` : key;
  };

  return (
    <div className="space-y-4">
      <Card className="border border-default-200/60 shadow-sm">
        <CardHeader className="p-4">
          <h2 className="text-lg font-bold">{t("overrides.createTitle")}</h2>
          <p className="text-xs text-default-500">{t("overrides.description")}</p>
        </CardHeader>
        <CardBody className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Select
              label={t("overrides.company")}
              selectedKeys={companyId ? [companyId] : []}
              onSelectionChange={(k) => setCompanyId(Array.from(k as Set<string>)[0] || "")}
            >
              {companies.map((c) => (
                <SelectItem key={c.id}>{c.name}</SelectItem>
              ))}
            </Select>
            <Select
              label={t("overrides.module")}
              selectedKeys={moduleKey ? [moduleKey] : []}
              onSelectionChange={(k) => setModuleKey(Array.from(k as Set<string>)[0] || "")}
            >
              {modules.map((m) => (
                <SelectItem key={m.key}>{m.name} ({m.key})</SelectItem>
              ))}
            </Select>
            <Select
              label={t("overrides.type")}
              selectedKeys={[overrideType]}
              onSelectionChange={(k) => setOverrideType(Array.from(k as Set<string>)[0] as OverrideType)}
            >
              <SelectItem key="GRANT">{t("actions.grant")}</SelectItem>
              <SelectItem key="DENY">{t("actions.deny")}</SelectItem>
            </Select>
            <Input label={t("overrides.reason")} placeholder={t("actions.optional")} value={reason} onValueChange={setReason} />
          </div>
          {error && (
            <Alert color="danger" variant="flat" title={t("actions.error")} description={error} />
          )}
          <Button color="primary" isLoading={saving} onPress={submit}>{t("actions.save")}</Button>
        </CardBody>
      </Card>

      <Card className="border border-default-200/60 shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row justify-between gap-3 p-4">
          <h2 className="text-lg font-bold">{t("overrides.current")}</h2>
          <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.refresh")} onPress={load}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          <Table aria-label={t("overrides.current")} shadow="none">
            <TableHeader>
              <TableColumn>{t("overrides.company")}</TableColumn>
              <TableColumn>{t("overrides.module")}</TableColumn>
              <TableColumn>{t("overrides.type")}</TableColumn>
              <TableColumn>{t("overrides.reason")}</TableColumn>
            </TableHeader>
            <TableBody
              emptyContent={loading ? t("actions.loading") : t("actions.noData")}
              isLoading={loading}
              loadingContent={<Spinner label={t("actions.loading")} />}
            >
              {overrides.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>{o.company?.name || companyName(o.companyId)}</TableCell>
                  <TableCell className="text-xs">{moduleLabel(o.moduleKey)}</TableCell>
                  <TableCell>
                    <Chip size="sm" variant="flat" color={o.overrideType === "GRANT" ? "success" : "danger"}>
                      {o.overrideType === "GRANT" ? t("actions.grant") : t("actions.deny")}
                    </Chip>
                  </TableCell>
                  <TableCell className="text-xs text-default-500">{o.reason || "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="p-3 text-xs text-default-400 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            {t("overrides.deleteUnsupported")}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}