"use client";

import { useMemo } from "react";
import { ArrowRight, CalendarDays, ListChecks, Package, Receipt, ShoppingCart, Stamp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BarRows, DonutChart, KpiGrid, Panel, formatHkd, todayKey, toneOf,
} from "@/components/admin/modules/shared";
import { computeConsistency, computeKpis, computeOverdue, toDateKey } from "@/lib/seal-metrics";
import { useWorkspace } from "@/lib/workspace-store";

const SHORTCUTS = [
  { key: "meetings", label: "會議安排", icon: CalendarDays, desc: "預約與場地管理", color: "#6B8BA4" },
  { key: "tasks", label: "行政任務", icon: ListChecks, desc: "分派與進度追蹤", color: "#6E8F74" },
  { key: "assets", label: "資產台賬", icon: Package, desc: "固定資產與保管", color: "#C9AE6A" },
  { key: "procurement", label: "採購申請", icon: ShoppingCart, desc: "申請與預算審批", color: "#9A8BB0" },
  { key: "seal", label: "用印管理", icon: Stamp, desc: "流程審批與日曆", color: "#D9817A" },
  { key: "expense", label: "費用報銷", icon: Receipt, desc: "報銷與付款狀態", color: "#8FA98B" },
];

export function WorkbenchPanel({ onNavigate }: { onNavigate: (key: string) => void }) {
  const { data } = useWorkspace();
  const now = useMemo(() => new Date(), []);
  const today = todayKey();
  const kpi = useMemo(() => computeKpis(data.applications, now), [data.applications, now]);
  const overdueSeals = useMemo(() => computeOverdue(data.applications, data.logs, now), [data.applications, data.logs, now]);
  const consistency = useMemo(() => computeConsistency(data.applications, data.logs, now), [data.applications, data.logs, now]);

  const upcomingMeetings = data.meetings
    .filter((m) => m.date >= today && m.status !== "已取消")
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
    .slice(0, 5);
  const urgentTasks = data.adminTasks
    .filter((t) => t.status !== "已完成" && t.dueDate <= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);
  const pendingApprovals = data.procurements.filter((r) => r.status === "待審批").length + data.expenses.filter((r) => r.status === "待審核").length;
  const taskDone = data.adminTasks.filter((t) => t.status === "已完成").length;
  const taskRate = data.adminTasks.length ? Math.round((taskDone / data.adminTasks.length) * 1000) / 10 : 0;
  const assetValue = data.assets.reduce((s, r) => s + (Number(r.value) || 0), 0);
  const expensePending = data.expenses.filter((r) => r.status === "待審核").reduce((s, r) => s + (Number(r.amount) || 0), 0);

  const deptVolume = useMemo(() => {
    const map = new Map<string, number>();
    const add = (dept: string) => map.set(dept || "其他", (map.get(dept || "其他") ?? 0) + 1);
    data.applications.forEach((r) => add(r.department));
    data.adminTasks.forEach((r) => add(r.department));
    data.procurements.forEach((r) => add(r.department));
    data.expenses.forEach((r) => add(r.department));
    return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  }, [data]);

  const moduleMix = [
    { label: "用印申請", value: data.applications.length, color: "#D9817A" },
    { label: "行政任務", value: data.adminTasks.length, color: "#6E8F74" },
    { label: "會議安排", value: data.meetings.length, color: "#6B8BA4" },
    { label: "採購申請", value: data.procurements.length, color: "#9A8BB0" },
    { label: "費用報銷", value: data.expenses.length, color: "#C9AE6A" },
    { label: "資產台賬", value: data.assets.length, color: "#8FA98B" },
  ];

  return (
    <div className="space-y-5">
      <KpiGrid items={[
        { label: "本月用印申請", value: String(kpi.total), sub: `通過率 ${kpi.approvedRate}%`, tone: "blue" },
        { label: "待審批事項", value: String(pendingApprovals + kpi.pending), sub: "採購／報銷／用印", tone: "orange" },
        { label: "行政任務完成率", value: `${taskRate}%`, sub: `${taskDone}/${data.adminTasks.length} 項`, tone: "sage" },
        { label: "即將舉行會議", value: String(upcomingMeetings.length), sub: "未取消", tone: "blue" },
        { label: "資產總原值", value: formatHkd(assetValue), sub: `待審報銷 ${formatHkd(expensePending)}`, tone: "sage" },
      ]} />

      <div>
        <p className="mb-2.5 text-xs font-semibold text-slate-600">快捷入口</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {SHORTCUTS.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => onNavigate(s.key)}
                className="flex cursor-pointer flex-col items-start gap-2 rounded-2xl border border-white/80 bg-white/75 p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="grid h-9 w-9 place-items-center rounded-xl text-white" style={{ background: s.color }}><Icon className="h-4 w-4" /></span>
                <span className="text-sm font-semibold text-slate-800">{s.label}</span>
                <span className="text-[11px] text-slate-500">{s.desc}</span>
                <ArrowRight className="mt-1 h-3.5 w-3.5 text-slate-400" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="各模組資料量" description="工作台收錄的行政事項">
          <DonutChart rows={moduleMix} centerLabel="總筆數" centerValue={String(moduleMix.reduce((s, r) => s + r.value, 0))} />
        </Panel>
        <Panel title="各部門事項量" description="跨模組行政負載">
          <BarRows rows={deptVolume.map((r, i) => ({ ...r, color: ["#6B8BA4", "#6E8F74", "#D9817A", "#C9AE6A", "#9A8BB0", "#A7B4C0"][i % 6] }))} />
        </Panel>
        <Panel title="今日概況" description="需優先處理的事項">
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-white/70 px-3 py-2.5">
              <span className="text-slate-600">用印逾期單據</span>
              <Badge tone={overdueSeals.length ? "coral" : "sage"}>{overdueSeals.length} 筆</Badge>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white/70 px-3 py-2.5">
              <span className="text-slate-600">逾期／今日到期行政任務</span>
              <Badge tone={urgentTasks.length ? "coral" : "sage"}>{urgentTasks.length} 項</Badge>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white/70 px-3 py-2.5">
              <span className="text-slate-600">數據一致性校驗</span>
              <Badge tone={consistency.allOk ? "sage" : "coral"}>{consistency.allOk ? "5/5 通過" : "存在異常"}</Badge>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white/70 px-3 py-2.5">
              <span className="text-slate-600">本期基準日</span>
              <span className="font-medium tabular-nums text-slate-800">{today}</span>
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="近期會議日程" description="依日期排序的下 5 場會議" action={<Button variant="ghost" size="sm" onClick={() => onNavigate("meetings")}>查看全部</Button>}>
          <ul className="divide-y divide-slate-200/70">
            {upcomingMeetings.length === 0 && <li className="py-8 text-center text-xs text-slate-400">目前沒有即將舉行的會議</li>}
            {upcomingMeetings.map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-2.5 text-xs">
                <span className="w-20 shrink-0 font-medium tabular-nums text-slate-500">{m.date.slice(5)} {m.time}</span>
                <span className="min-w-0 flex-1 truncate font-medium text-slate-800">{m.title}</span>
                <span className="hidden shrink-0 text-slate-500 sm:inline">{m.room}</span>
                <Badge tone={toneOf(m.status)}>{m.status}</Badge>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="緊急行政任務" description="今日到期或已逾期未完成" action={<Button variant="ghost" size="sm" onClick={() => onNavigate("tasks")}>查看全部</Button>}>
          <ul className="divide-y divide-slate-200/70">
            {urgentTasks.length === 0 && <li className="py-8 text-center text-xs text-slate-400">目前沒有緊急任務</li>}
            {urgentTasks.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2.5 text-xs">
                <Badge tone={t.dueDate < today ? "coral" : "orange"}>{t.dueDate < today ? "逾期" : "今日"}</Badge>
                <span className="min-w-0 flex-1 truncate font-medium text-slate-800">{t.title}</span>
                <span className="shrink-0 text-slate-500">{t.owner}</span>
                <Badge tone={toneOf(t.priority)}>{t.priority}</Badge>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="用印逾期與待辦提醒" description="來自用印管理狀態機，點「前往處理」可進入審批" action={<Button variant="ghost" size="sm" onClick={() => onNavigate("seal")}>前往用印管理</Button>}>
        <div className="divide-y divide-slate-200/70 text-xs">
          {overdueSeals.slice(0, 4).map((item) => (
            <div key={item.application.id} className="flex items-center gap-3 py-2.5">
              <Badge tone="coral">停留 {Math.round(item.waitingDays)} 天</Badge>
              <span className="min-w-0 flex-1 truncate text-slate-800">#{String(item.application.id).padStart(4, "0")} {item.application.reason}</span>
              <span className="shrink-0 text-slate-500">{item.application.applicantName}</span>
            </div>
          ))}
          {overdueSeals.length === 0 && data.todos.filter((t) => !t.done).slice(0, 4).map((t) => (
            <div key={t.id} className="flex items-center gap-3 py-2.5">
              <Badge tone="blue">待辦</Badge>
              <span className="min-w-0 flex-1 truncate text-slate-800">{t.title}</span>
              <span className="shrink-0 tabular-nums text-slate-500">{toDateKey(t.dueDate)}</span>
            </div>
          ))}
          {overdueSeals.length === 0 && data.todos.every((t) => t.done) && (
            <p className="py-6 text-center text-slate-400">目前沒有逾期或用印待辦</p>
          )}
        </div>
      </Panel>
    </div>
  );
}
