"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  createSealApplication,
  createTodoItem,
  decideSealApplication,
  fetchSealState,
  setTodoItemDone,
} from "@/lib/seal-client";
import type { SealDecision, SealState } from "@/types/seal";
import { cn } from "@/lib/utils";
import { Sidebar } from "@/components/seal/sidebar";
import { DashboardHeader } from "@/components/seal/dashboard-header";
import { KpiCards } from "@/components/seal/kpi-cards";
import { TrendChart } from "@/components/seal/trend-chart";
import { ApprovalFunnel } from "@/components/seal/approval-funnel";
import { SealCalendar } from "@/components/seal/seal-calendar";
import { DepartmentDonut } from "@/components/seal/department-donut";
import { SealTypeBars } from "@/components/seal/seal-type-bars";
import { ApplicationTable } from "@/components/seal/application-table";
import { ApplicationDrawer } from "@/components/seal/application-drawer";
import {
  NewApplicationDrawer,
  type NewApplicationFormValues,
} from "@/components/seal/new-application-drawer";
import { OverdueList } from "@/components/seal/overdue-list";
import { TodoChecklist } from "@/components/seal/todo-checklist";

function Panel({
  title,
  description,
  className,
  children,
}: {
  title: string;
  description?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
      </CardHeader>
      <CardContent className="flex-1">{children}</CardContent>
    </Card>
  );
}

/** 用印管理儀表板：所有統計皆由同一份狀態即時計算，審批後整頁同步更新 */
export function SealDashboard() {
  const [state, setState] = useState<SealState | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const applyState = useCallback((next: SealState) => {
    setState(next);
    setNow(new Date());
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const data = await fetchSealState();
      applyState(data);
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "載入失敗");
    }
  }, [applyState]);

  useEffect(() => {
    let cancelled = false;
    fetchSealState()
      .then((data) => {
        if (cancelled) return;
        applyState(data);
        setLoadError(null);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setLoadError(e instanceof Error ? e.message : "載入失敗");
      });
    return () => {
      cancelled = true;
    };
  }, [applyState]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((message: string) => setToast(message), []);

  const metrics = useMemo(() => {
    if (!state || !now) return null;
    const { applications, logs } = state;
    return {
      kpi: computeKpis(applications, now),
      trend: computeTrend(applications, now),
      funnel: computeFunnel(applications, logs, now),
      calendar: computeCalendar(applications, logs, now),
      dept: computeDepartmentDistribution(applications, now),
      type: computeSealTypeDistribution(applications, now),
      overdue: computeOverdue(applications, logs, now),
      consistency: computeConsistency(applications, logs, now),
    };
  }, [state, now]);

  const selectedApp = useMemo(
    () => state?.applications.find((a) => a.id === selectedId) ?? null,
    [state, selectedId],
  );
  const selectedLogs = useMemo(
    () =>
      state && selectedId !== null
        ? state.logs.filter((l) => l.applicationId === selectedId)
        : [],
    [state, selectedId],
  );

  const openDetail = (id: number) => {
    setSelectedId(id);
    setDetailOpen(true);
  };

  const handleDecide = async (decision: SealDecision) => {
    if (selectedId === null) return;
    setBusy(true);
    try {
      const next = await decideSealApplication(selectedId, decision);
      applyState(next);
      notify(
        decision === "approve"
          ? "審批已通過，單據已推入下一關；KPI、漏斗與圖表已即時更新"
          : "已駁回該申請；KPI、漏斗與圖表已即時更新",
      );
    } catch (e) {
      notify(e instanceof Error ? e.message : "審批失敗，請稍後再試");
      void loadAll();
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (values: NewApplicationFormValues) => {
    setBusy(true);
    try {
      const next = await createSealApplication(values);
      applyState(next);
      setNewOpen(false);
      notify(`已建立「${values.applicantName}」的用印申請，已進入部門審核`);
    } finally {
      setBusy(false);
    }
  };

  const handleAddTodo = async (title: string, dueDate: string) => {
    applyState(await createTodoItem(title, dueDate));
  };

  const handleToggleTodo = async (id: number, done: boolean) => {
    try {
      applyState(await setTodoItemDone(id, done));
    } catch (e) {
      notify(e instanceof Error ? e.message : "更新待辦失敗");
    }
  };

  if (!state || !metrics || !now) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#EEF1F4] p-6">
        {loadError ? (
          <Card className="w-full max-w-sm p-6 text-center">
            <AlertTriangle className="mx-auto h-6 w-6 text-[#D9817A]" />
            <p className="mt-3 font-semibold text-slate-800">無法載入用印管理資料</p>
            <p className="mt-1 text-sm text-slate-500">{loadError}</p>
            <Button className="mt-4" onClick={() => void loadAll()}>
              重新載入
            </Button>
          </Card>
        ) : (
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin" />
            載入用印管理資料中…
          </div>
        )}
      </div>
    );
  }

  const dateLabel = now.toLocaleDateString("zh-TW", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  return (
    <div className="min-h-screen bg-[#EEF1F4] text-slate-900">
      <Sidebar
        open={navOpen}
        onClose={() => setNavOpen(false)}
        onComingSoon={(label) => notify(`「${label}」模組即將推出，目前開放「用印管理」`)}
      />

      <div className="lg:pl-60">
        <DashboardHeader
          dateLabel={dateLabel}
          consistencyOk={metrics.consistency.allOk}
          onMenu={() => setNavOpen(true)}
          onCreate={() => setNewOpen(true)}
        />

        <main className="mx-auto max-w-[1400px] space-y-5 p-4 sm:p-6 lg:p-8">
          <section aria-label="關鍵指標">
            <KpiCards kpi={metrics.kpi} />
          </section>

          <section className="grid gap-5 xl:grid-cols-3">
            <Panel title="近 6 個月用印申請趨勢" description="每月申請件數">
              <TrendChart data={metrics.trend} />
            </Panel>
            <Panel title="審批流程轉化" description="本月各階段人數（由審批狀態機紀錄計算）">
              <ApprovalFunnel stages={metrics.funnel} />
            </Panel>
            <Panel title="本月用印日曆" description="依申請日與當前審批狀態標示">
              <SealCalendar data={metrics.calendar} today={now.getDate()} />
            </Panel>
          </section>

          <section className="grid gap-5 lg:grid-cols-2">
            <Panel title="部門用印申請分布" description="本月件數與佔比">
              <DepartmentDonut dist={metrics.dept} />
            </Panel>
            <Panel title="用印類型分布" description="本月各印章類型件數與佔比">
              <SealTypeBars dist={metrics.type} />
            </Panel>
          </section>

          <ApplicationTable applications={state.applications} onView={openDetail} />

          <section className="grid gap-5 lg:grid-cols-[55fr_45fr]">
            <OverdueList items={metrics.overdue} onNotify={notify} />
            <TodoChecklist
              todos={state.todos}
              todayKey={toDateKey(now)}
              onAdd={handleAddTodo}
              onToggle={handleToggleTodo}
            />
          </section>

          <footer className="pb-4 pt-2 text-center text-xs text-slate-400">
            資料來源：PostgreSQL（Drizzle ORM，不可用時自動降級至內建演示資料）· 所有統計由 src/lib/seal-metrics.ts 即時計算
          </footer>
        </main>
      </div>

      <ApplicationDrawer
        open={detailOpen}
        onOpenChange={setDetailOpen}
        application={selectedApp}
        logs={selectedLogs}
        busy={busy}
        onDecide={handleDecide}
      />

      <NewApplicationDrawer
        open={newOpen}
        onOpenChange={setNewOpen}
        busy={busy}
        onSubmit={handleCreate}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-[60] max-w-sm rounded-xl bg-slate-800 px-4 py-3 text-sm text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
