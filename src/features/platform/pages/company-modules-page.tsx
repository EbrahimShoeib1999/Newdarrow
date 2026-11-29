import { useEffect, useMemo, useState } from "react";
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
  Spinner,
  Alert,
} from "@heroui/react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import {
  PlatformService,
  type CompanyModule,
  type ModuleCatalogEntry,
  type PlatformCompany,
} from "@/features/platform/api/platform.service";

export default function PlatformCompanyModulesPage() {
  const { t } = useTranslation("platform");
  const [companies, setCompanies] = useState<PlatformCompany[]>([]);
  const [modules, setModules] = useState<ModuleCatalogEntry[]>([]);
  const [companyId, setCompanyId] = useState<string>("");
  const [companyModules, setCompanyModules] = useState<CompanyModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingModules, setLoadingModules] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [denied, setDenied] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadBase = async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, m] = await Promise.all([
        PlatformService.listCompanies({ page: 1, limit: 100 }),
        PlatformService.listModules(),
      ]);
      setCompanies(c.items);
      setModules(m);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBase();
  }, []);

  const loadCompanyModules = async (id: string) => {
    if (!id) {
      setCompanyModules([]);
      return;
    }
    setLoadingModules(true);
    setError(null);
    try {
      setCompanyModules(await PlatformService.listCompanyModules(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingModules(false);
    }
  };

  useEffect(() => {
    loadCompanyModules(companyId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  const enabledMap = useMemo(() => {
    const map = new Map<string, boolean>();
    companyModules.forEach((cm) => map.set(cm.moduleKey, cm.isEnabled));
    return map;
  }, [companyModules]);

  const toggle = async (moduleKey: string, isEnabled: boolean) => {
    if (!companyId) return;
    setBusyKey(moduleKey);
    setDenied(null);
    setError(null);
    try {
      if (isEnabled) {
        await PlatformService.disableCompanyModule(companyId, moduleKey);
      } else {
        await PlatformService.enableCompanyModule(companyId, moduleKey);
      }
      await loadCompanyModules(companyId);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
      setDenied(msg);
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border border-default-200/60 shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row justify-between gap-3 p-4">
          <div>
            <h2 className="text-lg font-bold">{t("companyModules.title")}</h2>
            <p className="text-xs text-default-500">{t("companyModules.description")}</p>
          </div>
          <div className="flex items-center gap-2">
            <Select
              size="sm"
              className="w-full sm:w-72"
              aria-label={t("companyModules.selectCompany")}
              placeholder={t("companyModules.selectCompany")}
              selectedKeys={companyId ? [companyId] : []}
              onSelectionChange={(k) => setCompanyId(Array.from(k as Set<string>)[0] || "")}
            >
              {companies.map((c) => (
                <SelectItem key={c.id}>{c.name}</SelectItem>
              ))}
            </Select>
            <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.refresh")} onPress={loadBase}>
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {denied && (
            <div className="p-3">
              <Alert color="danger" variant="flat" title={t("companyModules.denied")} description={denied} />
            </div>
          )}
          {!companyId ? (
            <div className="p-8 text-center text-default-500 text-sm">{t("companyModules.selectCompany")}</div>
          ) : (
            <Table aria-label={t("companyModules.title")} shadow="none">
              <TableHeader>
                <TableColumn>{t("companyModules.module")}</TableColumn>
                <TableColumn>{t("modules.category")}</TableColumn>
                <TableColumn>{t("companyModules.state")}</TableColumn>
                <TableColumn>{t("actions.actions")}</TableColumn>
              </TableHeader>
              <TableBody
                emptyContent={loadingModules ? t("actions.loading") : t("actions.noData")}
                isLoading={loadingModules}
                loadingContent={<Spinner label={t("actions.loading")} />}
              >
                {modules.map((m) => {
                  const isEnabled = enabledMap.get(m.key) === true;
                  return (
                    <TableRow key={m.id}>
                      <TableCell>
                        <div className="font-semibold">{m.name}</div>
                        <div className="text-xs text-default-400 font-mono">{m.key}</div>
                      </TableCell>
                      <TableCell className="text-xs">{m.category}</TableCell>
                      <TableCell>
                        <Chip size="sm" variant="dot" color={isEnabled ? "success" : "default"}>
                          {isEnabled ? t("companyModules.enabled") : t("companyModules.disabled")}
                        </Chip>
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="flat"
                          color={isEnabled ? "warning" : "success"}
                          isLoading={busyKey === m.key}
                          onPress={() => toggle(m.key, isEnabled)}
                        >
                          {isEnabled ? t("actions.disable") : t("actions.enable")}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
          {error && !denied && (
            <div className="flex items-center gap-2 p-3 text-danger">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm">{error}</span>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}