import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Card,
  CardHeader,
  CardBody,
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
import { cn } from "@/lib/utils";
import {
  PlatformService,
  type SubscriptionPlan,
  type ModuleCatalogEntry,
} from "@/features/platform/api/platform.service";

interface PlanFormState {
  code: string;
  name: string;
  description: string;
  currency: string;
  priceMonthly: number;
  priceYearly: number;
  maxUsers: number;
  maxBranches: number;
  storageQuotaMb: number;
  trialDays: number;
  isPublic: boolean;
  isActive: boolean;
  moduleKeys: string[];
}

const EMPTY_FORM: PlanFormState = {
  code: "",
  name: "",
  description: "",
  currency: "SAR",
  priceMonthly: 0,
  priceYearly: 0,
  maxUsers: 10,
  maxBranches: 2,
  storageQuotaMb: 10240,
  trialDays: 14,
  isPublic: true,
  isActive: true,
  moduleKeys: [],
};

export default function PlatformPlansPage() {
  const { t } = useTranslation("platform");
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [modules, setModules] = useState<ModuleCatalogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<"create" | "edit">("create");
  const [form, setForm] = useState<PlanFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, m] = await Promise.all([PlatformService.listPlans(), PlatformService.listModules()]);
      setPlans(p);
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

  const openCreate = () => {
    setMode("create");
    setForm(EMPTY_FORM);
    setEditingId(null);
    onOpen();
  };

  const openEdit = (plan: SubscriptionPlan) => {
    setMode("edit");
    setEditingId(plan.id);
    setForm({
      code: plan.code,
      name: plan.name,
      description: plan.description ?? "",
      currency: plan.currency,
      priceMonthly: plan.priceMonthly,
      priceYearly: plan.priceYearly,
      maxUsers: plan.maxUsers,
      maxBranches: plan.maxBranches,
      storageQuotaMb: plan.storageQuotaMb,
      trialDays: plan.trialDays,
      isPublic: plan.isPublic,
      isActive: plan.isActive,
      moduleKeys: (plan.entitlements ?? []).map((e) => e.moduleKey),
    });
    onOpen();
  };

  const toggleModule = (key: string) => {
    setForm((f) => ({
      ...f,
      moduleKeys: f.moduleKeys.includes(key)
        ? f.moduleKeys.filter((k) => k !== key)
        : [...f.moduleKeys, key],
    }));
  };

  const persistEntitlements = async (planId: string, keys: string[], previous: string[]) => {
    const toAdd = keys.filter((k) => !previous.includes(k));
    const toRemove = previous.filter((k) => !keys.includes(k));
    await Promise.all([
      ...toAdd.map((k) => PlatformService.addPlanEntitlement(planId, k)),
      ...toRemove.map((k) => PlatformService.removePlanEntitlement(planId, k)),
    ]);
  };

  const handleSave = async () => {
    if (!form.code || !form.name) return;
    setSaving(true);
    setError(null);
    try {
      if (mode === "create") {
        await PlatformService.createPlan({
          code: form.code,
          name: form.name,
          description: form.description,
          currency: form.currency,
          priceMonthly: form.priceMonthly,
          priceYearly: form.priceYearly,
          maxUsers: form.maxUsers,
          maxBranches: form.maxBranches,
          storageQuotaMb: form.storageQuotaMb,
          trialDays: form.trialDays,
          isPublic: form.isPublic,
          isActive: form.isActive,
          moduleKeys: form.moduleKeys,
        });
      } else if (editingId) {
        const previous = plans.find((p) => p.id === editingId)?.entitlements?.map((e) => e.moduleKey) ?? [];
        await PlatformService.updatePlan(editingId, {
          name: form.name,
          description: form.description,
          currency: form.currency,
          priceMonthly: form.priceMonthly,
          priceYearly: form.priceYearly,
          maxUsers: form.maxUsers,
          maxBranches: form.maxBranches,
          storageQuotaMb: form.storageQuotaMb,
          trialDays: form.trialDays,
          isPublic: form.isPublic,
          isActive: form.isActive,
        });
        await persistEntitlements(editingId, form.moduleKeys, previous);
      }
      onClose();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (plan: SubscriptionPlan) => {
    if (!window.confirm(t("plans.deleteConfirm", { code: plan.code }))) return;
    try {
      await PlatformService.deletePlan(plan.id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const moduleName = useMemo(() => {
    const map = new Map(modules.map((m) => [m.key, m.name]));
    return (key: string) => map.get(key) ?? key;
  }, [modules]);

  return (
    <div className="space-y-4">
      <Card className="border border-default-200/60 shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row justify-between gap-3 p-4">
          <div>
            <h2 className="text-lg font-bold">{t("plans.title")}</h2>
            <p className="text-xs text-default-500">{t("plans.description")}</p>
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
        <CardBody className="p-4">
          {error && !isOpen && (
            <div className="mb-3 flex items-center gap-3 rounded-lg border border-danger/30 bg-danger/5 p-3 text-danger">
              <AlertTriangle className="w-5 h-5" />
              <span className="text-sm flex-1">{error}</span>
              <Button size="sm" color="danger" variant="flat" onPress={load}>{t("actions.retry")}</Button>
            </div>
          )}
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-default-500">
              <Spinner label={t("actions.loading")} />
            </div>
          ) : plans.length === 0 ? (
            <p className="py-10 text-center text-sm text-default-500">{t("actions.noData")}</p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {plans.map((plan) => {
                const subscribers = plan._count?.subscriptions ?? 0;
                const isPrimary = subscribers === Math.max(...plans.map((p) => p._count?.subscriptions ?? 0)) && subscribers > 0;
                return (
                  <div
                    key={plan.id}
                    className={cn(
                      "group relative flex flex-col rounded-2xl border bg-background p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md",
                      isPrimary ? "border-primary ring-1 ring-primary/40" : "border-default-200/70",
                      !plan.isActive && "opacity-70",
                    )}
                  >
                    {isPrimary && (
                      <span className="absolute -top-2.5 start-4 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-primary-foreground">
                        {t("plans.popular")}
                      </span>
                    )}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-black tracking-tight">{plan.name}</h3>
                        <span className="font-mono text-[11px] text-default-400">{plan.code}</span>
                      </div>
                      <Chip size="sm" variant={plan.isActive ? "flat" : "dot"} color={plan.isActive ? "success" : "warning"}>
                        {plan.isActive ? t("actions.active") : t("actions.inactive")}
                      </Chip>
                    </div>

                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-3xl font-black tracking-tight tabular-nums">{plan.currency} {plan.priceMonthly}</span>
                      <span className="text-xs text-default-400">/ {t("plans.monthly")}</span>
                    </div>
                    {plan.trialDays > 0 && (
                      <p className="mt-1 text-xs font-medium text-default-500">{t("plans.trialDays")}: {plan.trialDays}</p>
                    )}

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-default-100/60 p-3 text-center">
                      <div><p className="text-[10px] uppercase tracking-wide text-default-400">{t("plans.maxUsers")}</p><p className="text-sm font-bold tabular-nums">{plan.maxUsers}</p></div>
                      <div><p className="text-[10px] uppercase tracking-wide text-default-400">{t("plans.maxBranches")}</p><p className="text-sm font-bold tabular-nums">{plan.maxBranches}</p></div>
                      <div><p className="text-[10px] uppercase tracking-wide text-default-400">{t("plans.storageQuotaMb")}</p><p className="text-sm font-bold tabular-nums">{Math.round(plan.storageQuotaMb / 1024)}GB</p></div>
                    </div>

                    <div className="mt-4 flex-1">
                      <p className="mb-1.5 text-[10px] font-black uppercase tracking-widest text-default-400">{t("plans.modules")}</p>
                      <div className="flex flex-wrap gap-1">
                        {(plan.entitlements ?? []).length > 0 ? (
                          plan.entitlements!.map((e) => (
                            <Chip key={e.id} size="sm" variant="flat" className="text-[10px]">{moduleName(e.moduleKey)}</Chip>
                          ))
                        ) : (
                          <span className="text-xs text-default-400">—</span>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-default-100 pt-3">
                      <span className="text-xs text-default-500">{t("plans.subscribers")}: <span className="font-bold text-foreground tabular-nums">{subscribers}</span></span>
                      <div className="flex items-center gap-1.5">
                        <Button size="sm" variant="flat" color="primary" onPress={() => openEdit(plan)}>{t("actions.edit")}</Button>
                        <Button size="sm" variant="light" color="danger" isIconOnly aria-label={t("actions.delete")} onPress={() => handleDelete(plan)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      <Modal isOpen={isOpen} onClose={onClose} size="2xl">
        <ModalContent>
          <ModalHeader className="flex flex-col items-start">
            <span className="text-lg font-bold">{mode === "create" ? t("plans.createTitle") : t("plans.editTitle")}</span>
          </ModalHeader>
          <ModalBody className="max-h-[70vh] overflow-y-auto">
            {error && isOpen && (
              <div className="flex items-center gap-2 p-3 text-danger bg-danger/10 rounded-lg mb-3">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm">{error}</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={t("plans.code")} value={form.code} isReadOnly={mode === "edit"} onValueChange={(v) => setForm((f) => ({ ...f, code: v }))} />
              <Input label={t("plans.name")} value={form.name} onValueChange={(v) => setForm((f) => ({ ...f, name: v }))} />
              <Input label={t("plans.description")} value={form.description} onValueChange={(v) => setForm((f) => ({ ...f, description: v }))} className="sm:col-span-2" />
              <Select
                label={t("plans.currency")}
                selectedKeys={[form.currency]}
                onSelectionChange={(k) => setForm((f) => ({ ...f, currency: Array.from(k as Set<string>)[0] || "SAR" }))}
              >
                <SelectItem key="SAR">SAR</SelectItem>
                <SelectItem key="USD">USD</SelectItem>
                <SelectItem key="EUR">EUR</SelectItem>
              </Select>
              <Input label={t("plans.trialDays")} type="number" value={String(form.trialDays)} onValueChange={(v) => setForm((f) => ({ ...f, trialDays: Number(v) || 0 }))} />
              <Input label={t("plans.priceMonthly")} type="number" value={String(form.priceMonthly)} onValueChange={(v) => setForm((f) => ({ ...f, priceMonthly: Number(v) || 0 }))} />
              <Input label={t("plans.priceYearly")} type="number" value={String(form.priceYearly)} onValueChange={(v) => setForm((f) => ({ ...f, priceYearly: Number(v) || 0 }))} />
              <Input label={t("plans.maxUsers")} type="number" value={String(form.maxUsers)} onValueChange={(v) => setForm((f) => ({ ...f, maxUsers: Number(v) || 0 }))} />
              <Input label={t("plans.maxBranches")} type="number" value={String(form.maxBranches)} onValueChange={(v) => setForm((f) => ({ ...f, maxBranches: Number(v) || 0 }))} />
              <Input label={t("plans.storageQuotaMb")} type="number" value={String(form.storageQuotaMb)} onValueChange={(v) => setForm((f) => ({ ...f, storageQuotaMb: Number(v) || 0 }))} />
              <div className="flex items-center gap-4">
                <Checkbox isSelected={form.isPublic} onValueChange={(v) => setForm((f) => ({ ...f, isPublic: v }))}>{t("plans.isPublic")}</Checkbox>
                <Checkbox isSelected={form.isActive} onValueChange={(v) => setForm((f) => ({ ...f, isActive: v }))}>{t("plans.isActive")}</Checkbox>
              </div>
            </div>

            <div className="mt-4">
              <h4 className="text-sm font-semibold mb-1">{t("plans.entitlements")}</h4>
              <p className="text-xs text-default-500 mb-2">{t("plans.entitlementsHint")}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {modules.map((m) => (
                  <Checkbox
                    key={m.key}
                    size="sm"
                    isSelected={form.moduleKeys.includes(m.key)}
                    onValueChange={() => toggleModule(m.key)}
                  >
                    {m.name} <span className="text-default-400 font-mono text-xs">({m.key})</span>
                  </Checkbox>
                ))}
              </div>
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onClose}>{t("actions.cancel")}</Button>
            <Button color="primary" isLoading={saving} isDisabled={!form.code || !form.name} onPress={handleSave}>
              {mode === "create" ? t("actions.create") : t("actions.update")}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}