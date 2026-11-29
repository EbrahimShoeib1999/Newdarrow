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
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Spinner,
} from "@heroui/react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import {
  PlatformService,
  type Subscription,
  type SubscriptionPlan,
  type SubscriptionStatus,
  type BillingInterval,
} from "@/features/platform/api/platform.service";

const STATUSES: SubscriptionStatus[] = [
  "TRIALING",
  "ACTIVE",
  "PAST_DUE",
  "GRACE_PERIOD",
  "SUSPENDED",
  "CANCELLED",
  "EXPIRED",
];
const INTERVALS: BillingInterval[] = ["MONTHLY", "YEARLY"];

function statusColor(status: SubscriptionStatus): "success" | "warning" | "danger" | "default" {
  if (status === "ACTIVE") return "success";
  if (status === "TRIALING" || status === "GRACE_PERIOD" || status === "PAST_DUE") return "warning";
  if (status === "SUSPENDED" || status === "CANCELLED" || status === "EXPIRED") return "danger";
  return "default";
}

export default function PlatformSubscriptionsPage() {
  const { t } = useTranslation("platform");
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<Subscription | null>(null);
  const [status, setStatus] = useState<SubscriptionStatus>("ACTIVE");
  const [planId, setPlanId] = useState<string>("");
  const [interval, setIntervalValue] = useState<BillingInterval>("MONTHLY");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, p] = await Promise.all([
        PlatformService.listSubscriptions({ page: 1, limit: 100 }),
        PlatformService.listPlans(),
      ]);
      setSubs(s.items);
      setPlans(p);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openChange = (sub: Subscription) => {
    setSelected(sub);
    setStatus(sub.status);
    setPlanId(sub.planId);
    setIntervalValue(sub.billingInterval);
    setReason("");
    onOpen();
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      await PlatformService.changeSubscription(selected.companyId, {
        status,
        planId: planId || undefined,
        billingInterval: interval,
        reason: reason || undefined,
      });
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
            <h2 className="text-lg font-bold">{t("subscriptions.title")}</h2>
            <p className="text-xs text-default-500">{t("subscriptions.description")}</p>
          </div>
          <Button size="sm" variant="flat" isIconOnly aria-label={t("actions.refresh")} onPress={load}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {error && !isOpen && (
            <div className="flex items-center gap-3 p-4 text-danger">
              <AlertTriangle className="w-5 h-5" />
              <span className="text-sm flex-1">{error}</span>
              <Button size="sm" color="danger" variant="flat" onPress={load}>{t("actions.retry")}</Button>
            </div>
          )}
          <Table aria-label={t("subscriptions.title")} shadow="none">
            <TableHeader>
              <TableColumn>{t("subscriptions.company")}</TableColumn>
              <TableColumn>{t("subscriptions.plan")}</TableColumn>
              <TableColumn>{t("subscriptions.status")}</TableColumn>
              <TableColumn>{t("subscriptions.billingInterval")}</TableColumn>
              <TableColumn>{t("subscriptions.periodStart")}</TableColumn>
              <TableColumn>{t("subscriptions.periodEnd")}</TableColumn>
              <TableColumn>{t("actions.actions")}</TableColumn>
            </TableHeader>
            <TableBody
              emptyContent={loading ? t("actions.loading") : t("actions.noData")}
              isLoading={loading}
              loadingContent={<Spinner label={t("actions.loading")} />}
            >
              {subs.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <div className="font-semibold">{s.company?.name || s.companyId}</div>
                    <div className="text-xs text-default-400 font-mono">{s.companyId}</div>
                  </TableCell>
                  <TableCell className="text-xs">{s.plan?.name || s.planId}</TableCell>
                  <TableCell>
                    <Chip size="sm" variant="flat" color={statusColor(s.status)}>{s.status}</Chip>
                  </TableCell>
                  <TableCell className="text-xs">{s.billingInterval}</TableCell>
                  <TableCell className="text-xs">{new Date(s.currentPeriodStart).toLocaleDateString()}</TableCell>
                  <TableCell className="text-xs">{new Date(s.currentPeriodEnd).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Button size="sm" variant="flat" color="primary" onPress={() => openChange(s)}>
                      {t("actions.change")}
                    </Button>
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
            <span className="text-lg font-bold">{t("subscriptions.changeTitle")}</span>
            <span className="text-xs text-default-500">{selected?.company?.name || selected?.companyId}</span>
          </ModalHeader>
          <ModalBody className="space-y-3">
            {error && isOpen && (
              <div className="flex items-center gap-2 p-3 text-danger bg-danger/10 rounded-lg">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm">{error}</span>
              </div>
            )}
            <Select
              label={t("subscriptions.plan")}
              selectedKeys={planId ? [planId] : []}
              onSelectionChange={(k) => setPlanId(Array.from(k as Set<string>)[0] || "")}
            >
              {plans.map((p) => (
                <SelectItem key={p.id}>{p.name} ({p.code})</SelectItem>
              ))}
            </Select>
            <Select
              label={t("subscriptions.status")}
              selectedKeys={[status]}
              onSelectionChange={(k) => setStatus(Array.from(k as Set<string>)[0] as SubscriptionStatus)}
            >
              {STATUSES.map((s) => (
                <SelectItem key={s}>{s}</SelectItem>
              ))}
            </Select>
            <Select
              label={t("subscriptions.billingInterval")}
              selectedKeys={[interval]}
              onSelectionChange={(k) => setIntervalValue(Array.from(k as Set<string>)[0] as BillingInterval)}
            >
              {INTERVALS.map((i) => (
                <SelectItem key={i}>{i}</SelectItem>
              ))}
            </Select>
            <Input label={t("actions.reason")} placeholder={t("actions.optional")} value={reason} onValueChange={setReason} />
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