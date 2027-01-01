"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  computeCalendar,
  computeConsistency,
  computeDepartmentDistribution,
  computeFunnel,
  computeKpis,
  computeOverdue,
  computeSealTypeDistribution,
  computeTrend,
  toDateKey,
} from "@/lib/seal-metrics";
import type { SealApplication, SealDecision, SealType } from "@/types/seal";
import { DEPARTMENTS, SEAL_TYPES } from "@/types/seal";
import { cn } from "@/lib/utils";
import { Sidebar, NAV_ITEMS, type NavKey } from "@/components/seal/sidebar";
import { DashboardHeader } from "@/components/seal/dashboard-header";
import { KpiCards } from "@/components/seal/kpi-cards";
import { TrendChart } from "@/components/seal/trend-chart";
import { ApprovalFunnel } from "@/components/seal/approval-funnel";
import { SealCalendar } from "@/components/seal/seal-calendar";
import { DepartmentDonut } from "@/components/seal/department-donut";
import { SealTypeBars } from "@/components/seal/seal-type-bars";
import { ApplicationTable } from "@/components/seal/application-table";
import { ApplicationDrawer } from "@/components/seal/application-drawer";
import { NewApplicationDrawer, type NewApplicationFormValues } from "@/components/seal/new-application-drawer";
import { OverdueList } from "@/components/seal/overdue-list";
import { TodoChecklist } from "@/components/seal/todo-checklist";
import {
  ConfirmDialog, Panel, RecordFormDialog,
  type FormField,
} from "@/components/admin/modules/shared";
import { DataManagerDialog } from "@/components/admin/data-manager-dialog";
import { WorkbenchPanel } from "@/components/admin/modules/workbench-panel";
import { MeetingsPanel } from "@/components/admin/modules/meetings-panel";
import { TasksPanel } from "@/components/admin/modules/tasks-panel";
import { AssetsPanel } from "@/components/admin/modules/assets-panel";
import { ProcurementPanel } from "@/components/admin/modules/procurement-panel";
import { ExpensePanel } from "@/components/admin/modules/expense-panel";
import { ReviewPanel } from "@/components/admin/modules/review-panel";
import { useWorkspace } from "@/lib/workspace-store";

const VALID_KEYS = new Set<string>(NAV_ITEMS.map((n) => n.key));

function readTabFromUrl(): NavKey {
  if (typeof window === "undefined") return "seal";
  const fromQuery = new URLSearchParams(window.location.search).get("tab");
  if (fromQuery && VALID_KEYS.has(fromQuery)) return fromQuery as NavKey;
  const fromHash = window.location.hash.replace("#", "");
  if (fromHash && VALID_KEYS.has(fromHash)) return fromHash as NavKey;
  return "seal";
}

const SEAL_EDIT_FIELDS: FormField[] = [
  { key: "id", label: "申請編號", required: true },
  { key: "applicantName", label: "申請人", required: true },
  { key: "department", label: "所屬部門", type: "select", options: DEPARTMENTS },
  { key: "sealType", label: "用印類型", type: "select", options: SEAL_TYPES },
  { key: "appliedAt", label: "申請日期", type: "date", required: true },
  { key: "status", label: "審批狀態", type: "select", options: ["審批中", "已通過", "已駁回"] },
  { key: "reason", label: "申請事由", required: true },
];

function SealPanel({
  now,
  onToast,
  onNew,
  onView,
  onEdit,
  onDeleteApp,
  onDeleteTodo,
}: {
  now: Date;
  onToast: (m: string) => void;
  onNew: () => void;
  onView: (id: number) => void;
  onEdit: (app: SealApplication) => void;
  onDeleteApp: (app: SealApplication) => void;
  onDeleteTodo: (id: number) => void;
}) {
  const { data, addTodo, toggleTodo } = useWorkspace();
  const metrics = useMemo(() => ({
    kpi: computeKpis(data.applications, now),
    trend: computeTrend(data.applications, now),
    funnel: computeFunnel(data.applications, data.logs, now),
    calendar: computeCalendar(data.applications, data.logs, now),
    dept: computeDepartmentDistribution(data.applications, now),
    type: computeSealTypeDistribution(data.applications, now),
    overdue: computeOverdue(data.applications, data.logs, now),
    consistency: computeConsistency(data.applications, data.logs, now),
  }), [data.applications, data.logs, now]);

  return (
    <>
      <section aria-label="關鍵指標"><KpiCards kpi={metrics.kpi} /></section>

      <section className="grid gap-5 xl:grid-cols-3">
        <Panel title="近 6 個月用印申請趨勢" description="每月申請件數"><TrendChart data={metrics.trend} /></Panel>
        <Panel title="審批流程轉化" description="本月各階段人數（由審批狀態機紀錄計算）"><ApprovalFunnel stages={metrics.funnel} /></Panel>
        <Panel title="本月用印日曆" description="依申請日與當前審批狀態標示"><SealCalendar data={metrics.calendar} today={now.getDate()} /></Panel>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <Panel title="部門用印申請分布" description="本月件數與佔比"><DepartmentDonut dist={metrics.dept} /></Panel>
        <Panel title="用印類型分布" description="本月各印章類型件數與佔比"><SealTypeBars dist={metrics.type} /></Panel>
      </section>

      <ApplicationTable applications={data.applications} onView={onView} onEdit={onEdit} onDelete={onDeleteApp} />

      <section className="grid gap-5 lg:grid-cols-[55fr_45fr]">
        <OverdueList items={metrics.overdue} onNotify={onToast} />
        <TodoChecklist
          todos={data.todos}
          todayKey={toDateKey(now)}
          onAdd={(title, dueDate) => { addTodo(title, dueDate); onToast("已新增用印待辦"); }}
          onToggle={(id, done) => toggleTodo(id, done)}
          onRemove={onDeleteTodo}
        />
      </section>
    </>
  );
}

/** 行政管理工作台：8 個模組共用同一份本機持久化資料，任何錄入即時同步 */
export function SealDashboard() {
  const {
    data, ready, createApplication, updateApplication, removeApplication,
    applyDecision, removeTodo,
  } = useWorkspace();
  const onToast = (m: string) => setToast(m);
  const [now, setNow] = useState<Date | null>(null);
  const [activeNav, setActiveNav] = useState<NavKey>("seal");
  const [navOpen, setNavOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<SealApplication | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SealApplication | null>(null);
  const [dataOpen, setDataOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setActiveNav(readTabFromUrl());
    setNow(new Date());
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigate = useCallback((key: string) => {
    setActiveNav(key as NavKey);
    setNavOpen(false);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", key);
      window.history.replaceState(null, "", url.toString());
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const selectedApp = useMemo(() => data.applications.find((a) => a.id === selectedId) ?? null, [data.applications, selectedId]);
  const selectedLogs = useMemo(() => data.logs.filter((l) => l.applicationId === selectedId), [data.logs, selectedId]);
  const consistency = useMemo(() => now ? computeConsistency(data.applications, data.logs, now) : null, [data.applications, data.logs, now]);

  const handleCreate = (values: NewApplicationFormValues) => {
    createApplication(values);
    setNewOpen(false);
    onToast(`已建立「${values.applicantName}」的用印申請，已進入部門審核`);
  };

  const handleDecide = (decision: SealDecision) => {
    if (selectedId === null) return;
    const result = applyDecision(selectedId, decision);
    onToast(result.ok ? `${result.message}；KPI、漏斗與圖表已即時更新` : result.message);
    if (result.ok) setDetailOpen(false);
  };

  const saveEdit = (values: Record<string, string>) => {
    if (!editTarget) return;
    updateApplication({
      ...editTarget,
      applicantName: values.applicantName.trim(),
      department: values.department as SealApplication["department"],
      sealType: values.sealType as SealType,
      reason: values.reason.trim(),
      status: values.status as SealApplication["status"],
      appliedAt: values.appliedAt ? new Date(`${values.appliedAt}T${editTarget.appliedAt.slice(11, 19) || "09:00:00"}`).toISOString() : editTarget.appliedAt,
    });
    onToast(`已更新用印申請 #${String(editTarget.id).padStart(4, "0")}`);
  };

  if (!ready || !now || !consistency) {
    return <div className="grid min-h-screen place-items-center bg-[#EEF1F4] text-sm text-slate-500">載入行政管理工作台資料中…</div>;
  }

  const dateLabel = now.toLocaleDateString("zh-TW", { year: "numeric", month: "long", day: "numeric", weekday: "long" });

  const renderActive = () => {
    switch (activeNav) {
      case "workbench": return <WorkbenchPanel onNavigate={navigate} />;
      case "meetings": return <MeetingsPanel />;
      case "tasks": return <TasksPanel />;
      case "assets": return <AssetsPanel />;
      case "procurement": return <ProcurementPanel />;
      case "expense": return <ExpensePanel />;
      case "review": return <ReviewPanel onOpenDataManager={() => setDataOpen(true)} />;
      case "seal":
      default:
        return (
          <SealPanel
            now={now}
            onToast={onToast}
            onNew={() => setNewOpen(true)}
            onView={(id) => { setSelectedId(id); setDetailOpen(true); }}
            onEdit={(app) => setEditTarget(app)}
            onDeleteApp={(app) => setDeleteTarget(app)}
            onDeleteTodo={(id) => { removeTodo(id); onToast("已刪除用印待辦"); }}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#EEF1F4] text-slate-900">
      <Sidebar open={navOpen} onClose={() => setNavOpen(false)} activeKey={activeNav} onSelect={navigate} />

      <div className="lg:pl-60">
        <DashboardHeader
          dateLabel={dateLabel}
          consistencyOk={consistency.allOk}
          onMenu={() => setNavOpen(true)}
          onCreate={() => setNewOpen(true)}
          onOpenDataManager={() => setDataOpen(true)}
          onToast={onToast}
          showCreateSeal={activeNav === "seal"}
        />

        <main className="mx-auto max-w-[1400px] space-y-5 p-4 sm:p-6 lg:p-8">
          {renderActive()}
          <footer className="pb-4 pt-2 text-center text-xs text-slate-400">
            資料保存在本機瀏覽器，可於頂欄「數據管理」匯入／匯出／一鍵清除／恢復 Sample Data · 所有統計由 src/lib/seal-metrics.ts 與各模組即時計算
          </footer>
        </main>
      </div>

      <ApplicationDrawer
        open={detailOpen}
        onOpenChange={setDetailOpen}
        application={selectedApp}
        logs={selectedLogs}
        busy={false}
        onDecide={handleDecide}
      />

      <NewApplicationDrawer open={newOpen} onOpenChange={setNewOpen} busy={false} onSubmit={handleCreate} />

      <RecordFormDialog
        open={editTarget !== null}
        onClose={() => setEditTarget(null)}
        title={editTarget ? `編輯用印申請 #${String(editTarget.id).padStart(4, "0")}` : "編輯用印申請"}
        fields={SEAL_EDIT_FIELDS}
        initial={editTarget ? { ...editTarget, appliedAt: toDateKey(editTarget.appliedAt) } : null}
        onSubmit={saveEdit}
      />
      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="刪除用印申請"
        description={`確定刪除 #${String(deleteTarget?.id ?? "").padStart(4, "0")}「${deleteTarget?.reason ?? ""}」及其審批紀錄？此操作無法復原。`}
        onConfirm={() => {
          if (deleteTarget) {
            removeApplication(deleteTarget.id);
            onToast(`已刪除用印申請 #${String(deleteTarget.id).padStart(4, "0")}`);
          }
        }}
      />
      <DataManagerDialog open={dataOpen} onClose={() => setDataOpen(false)} onToast={onToast} />

      {toast && (
        <div role="status" className="fixed bottom-6 right-6 z-[80] max-w-sm rounded-xl bg-slate-800 px-4 py-3 text-sm text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
