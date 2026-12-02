"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { PlatformCard, PlatformCardHeader, PlatformCardTitle, PlatformCardDescription, PlatformCardContent, PlatformCardFooter } from "@/features/platform/components/PlatformCard";
import { Search, AlertTriangle, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import {
  PlatformService,
  type CompanyStatus,
  type PlatformCompany,
} from "@/features/platform/api/platform.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS: CompanyStatus[] = [
  "ACTIVE",
  "SUSPENDED",
  "ARCHIVED",
  "PROVISIONING",
  "PENDING_SETUP",
];

function statusColor(status: CompanyStatus | null): "success" | "warning" | "destructive" | "default" {
  switch (status) {
    case "ACTIVE":
      return "success";
    case "SUSPENDED":
      return "warning";
    case "ARCHIVED":
      return "destructive";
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

  const totalPages = Math.max(1, Math.ceil(total / limit));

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
  }, [page, debouncedSearch]);

  const openChange = (company: PlatformCompany) => {
    setSelected(company);
    setNextStatus((company.status as CompanyStatus) ?? "ACTIVE");
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await PlatformService.changeCompanyStatus(selected.id, nextStatus);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      <PlatformCard padding="none">
        <PlatformCardHeader className="flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <PlatformCardTitle>{t("companies.title")}</PlatformCardTitle>
            <PlatformCardDescription>{t("companies.description")}</PlatformCardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label={t("actions.search")}
              placeholder={t("actions.search")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xs"
            >
              <Search className="h-4 w-4 text-muted-foreground" slot="start" />
            </Input>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={load}
              disabled={loading}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-default-200/70 bg-background transition-all duration-200 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:opacity-50"
              aria-label={t("actions.refresh")}
            >
              <RefreshCw className="h-4 w-4" />
            </motion.button>
          </div>
        </PlatformCardHeader>

        <PlatformCardContent className="p-0">
          {error && (
            <div className="flex items-center gap-3 p-4 text-destructive border-b border-default-200/50">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span className="text-sm flex-1">{error}</span>
              <Button size="sm" variant="destructive" onClick={load}>
                {t("actions.retry")}
              </Button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full" role="grid" aria-label={t("companies.title")}>
              <thead>
                <tr className="border-b border-default-200/50">
                  <th className="text-left px-5 py-3 text-xs font-black uppercase tracking-[0.15em] text-muted-foreground">
                    {t("companies.name")}
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-black uppercase tracking-[0.15em] text-muted-foreground">
                    {t("companies.code")}
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-black uppercase tracking-[0.15em] text-muted-foreground">
                    {t("companies.status")}
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-black uppercase tracking-[0.15em] text-muted-foreground">
                    {t("companies.plan")}
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-black uppercase tracking-[0.15em] text-muted-foreground">
                    {t("companies.members")}
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-black uppercase tracking-[0.15em] text-muted-foreground">
                    {t("companies.branches")}
                  </th>
                  <th className="text-right px-5 py-3 text-xs font-black uppercase tracking-[0.15em] text-muted-foreground">
                    {t("actions.actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-default-200/50">
                {data.length === 0 && !loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-muted-foreground">
                      {t("actions.noData")}
                    </td>
                  </tr>
                ) : (
                  data.map((c) => (
                    <motion.tr
                      key={c.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: 0.05 }}
                      className="hover:bg-muted/50 transition-colors"
                    >
                      <td className="px-5 py-4">
                        <div className="font-semibold text-foreground">{c.name}</div>
                        <div className="text-xs text-muted-foreground font-mono">{c.id}</div>
                      </td>
                      <td className="px-5 py-4 text-sm text-muted-foreground">{c.code || "—"}</td>
                      <td className="px-5 py-4">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                            statusColor(c.status) === "success" && "bg-success/10 text-success",
                            statusColor(c.status) === "warning" && "bg-warning/10 text-warning",
                            statusColor(c.status) === "destructive" && "bg-destructive/10 text-destructive",
                            statusColor(c.status) === "default" && "bg-muted text-muted-foreground",
                          )}
                        >
                          {c.status || "—"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-sm text-muted-foreground max-w-[200px] truncate">
                        {c.subscription?.plan?.name || c.subscription?.planId || "—"}
                      </td>
                      <td className="px-5 py-4 text-sm text-muted-foreground">{c._count?.memberships ?? 0}</td>
                      <td className="px-5 py-4 text-sm text-muted-foreground">{c._count?.branches ?? 0}</td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => navigate(`/platform/companies/${c.id}`)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-default-200/70 bg-background px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                          >
                            {t("actions.view")}
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => openChange(c)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                          >
                            {t("actions.changeStatus")}
                          </motion.button>
                        </div>
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {loading && (
            <tbody>
              {[...Array(5)].map((_, i) => (
                <tr key={i}>
                  <td colSpan={7} className="px-5 py-4">
                    <div className="h-6 w-3/4 bg-muted animate-pulse rounded" />
                  </td>
                </tr>
              ))}
            </tbody>
          )}

          <PlatformCardFooter className="border-t border-default-200/50 pt-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1">
              <p className="text-xs text-muted-foreground">
                {total === 0 ? 0 : (page - 1) * limit + 1}–{Math.min(page * limit, total)} {t("actions.of")} {total}
              </p>
              <div className="flex items-center gap-2">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1 || loading}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-default-200/70 bg-background text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label={t("actions.previous")}
                >
                  <ChevronLeft className="h-4 w-4" />
                </motion.button>
                <span className="text-xs font-semibold tabular-nums text-foreground">
                  {page} / {totalPages}
                </span>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages || loading}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-default-200/70 bg-background text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label={t("actions.next")}
                >
                  <ChevronRight className="h-4 w-4" />
                </motion.button>
              </div>
            </div>
          </PlatformCardFooter>
        </PlatformCardContent>

        <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{t("companies.changeStatus")}</DialogTitle>
              <DialogDescription>
                {t("companies.name")}: <span className="font-semibold text-foreground">{selected?.name}</span>
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">{t("companies.newStatus")}</label>
                <Select value={nextStatus} onValueChange={(v) => setNextStatus(v as CompanyStatus)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t("actions.select")} />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSelected(null)}>
                {t("actions.cancel")}
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? t("actions.saving") : t("actions.update")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </PlatformCard>
    </motion.div>
  );
}