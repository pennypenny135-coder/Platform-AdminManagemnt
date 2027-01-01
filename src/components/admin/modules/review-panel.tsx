"use client";

import { useMemo, useState } from "react";
import { Plus, ShieldCheck, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BarRows, ConfirmDialog, DataTable, KpiGrid, Panel, RecordFormDialog,
  countBy, formatHkd, todayKey, toneOf, type FormField,
} from "@/components/admin/modules/shared";
import { REPORT_FORMATS, type ReportRow } from "@/lib/admin-module-data";
import { computeConsistency, computeKpis, computeTrend } from "@/lib/seal-metrics";
import { countRows, useWorkspace } from "@/lib/workspace-store";

const FIELDS: FormField[] = [
  { key: "id", label: "報表編號", required: true, placeholder: "例如：RP-07" },
  { key: "name", label: "報表名稱", required: true, placeholder: "例如：月度行政成本分析" },
  { key: "module", label: "所屬模組", required: true, placeholder: "例如：數據複盤" },
  { key: "owner", label: "負責人", required: true, placeholder: "例如：王曉彤" },
  { key: "updatedAt", label: "更新日期", type: "date", required: true },
  { key: "format", label: "格式", type: "select", options: REPORT_FORMATS },
];

export function ReviewPanel({ onOpenDataManager }: { onOpenDataManager: () => void }) {
  const { data, upsert, remove } = useWorkspace();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ReportRow | null>(null);
  const [deleting, setDeleting] = useState<ReportRow | null>(null);
  const now = useMemo(() => new Date(), []);
  const consistency = useMemo(() => computeConsistency(data.applications, data.logs, now), [data.applications, data.logs, now]);
  const kpi = useMemo(() => computeKpis(data.applications, now), [data.applications, now]);
  const trend = useMemo(() => computeTrend(data.applications, now), [data.applications, now]);
  const totalRows = countRows(data);
  const expenseTotal = data.expenses.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const procurementTotal = data.procurements.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  const deptVolume = useMemo(() => {
    const map = new Map<string, number>();
    const add = (dept: string) => map.set(dept || "其他", (map.get(dept || "其他") ?? 0) + 1);
    data.applications.forEach((r) => add(r.department));
    data.adminTasks.forEach((r) => add(r.department));
    data.procurements.forEach((r) => add(r.department));
    data.expenses.forEach((r) => add(r.department));
    data.assets.forEach((r) => add(r.department));
    return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  }, [data]);

  const byModule = useMemo(() => countBy(data.reports, (r) => r.module || "未分類"), [data.reports]);

  const save = (values: Record<string, string>) => {
    upsert("reports", {
      id: values.id.trim(),
      name: values.name.trim(),
      module: values.module.trim(),
      owner: values.owner.trim(),
      updatedAt: values.updatedAt,
      format: values.format,
    });
  };

  return (
    <div className="space-y-5">
      <KpiGrid items={[
        { label: "一致性校驗", value: consistency.allOk ? "5 / 5" : `${consistency.checks.filter((c) => c.ok).length} / 5`, sub: consistency.allOk ? "全部通過" : "存在異常", tone: consistency.allOk ? "sage" : "coral" },
        { label: "工作台資料量", value: totalRows.toLocaleString("zh-HK"), sub: "筆明細與紀錄", tone: "blue" },
        { label: "本月用印申請", value: String(kpi.total), sub: `通過率 ${kpi.approvedRate}%`, tone: "sage" },
        { label: "採購申請總額", value: formatHkd(procurementTotal), sub: `${data.procurements.length} 筆`, tone: "blue" },
        { label: "報銷總額", value: formatHkd(expenseTotal), sub: `${data.expenses.length} 筆`, tone: "orange" },
      ]} />

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="各部門事項量" description="跨用印、任務、採購、報銷與資產">
          <BarRows rows={deptVolume.map((r, i) => ({ ...r, color: ["#6B8BA4", "#6E8F74", "#D9817A", "#C9AE6A", "#9A8BB0", "#A7B4C0"][i % 6] }))} />
        </Panel>
        <Panel title="近 6 個月用印趨勢" description="每月申請件數">
          <BarRows rows={trend.map((p) => ({ label: p.label, value: p.count }))} />
        </Panel>
        <Panel title="報表庫分布" description="依所屬模組">
          <BarRows rows={byModule.map((r, i) => ({ ...r, color: ["#6E8F74", "#6B8BA4", "#C9AE6A"][i % 3] }))} />
        </Panel>
      </div>

      <Panel
        title="數據一致性校驗清單"
        description="用印 KPI、部門分布、印章類型與審批漏斗口徑互校"
        action={consistency.allOk ? <Badge tone="sage"><ShieldCheck className="h-3 w-3" />全部通過</Badge> : <Badge tone="coral"><ShieldAlert className="h-3 w-3" />存在異常</Badge>}
      >
        <div className="divide-y divide-slate-200/70">
          {consistency.checks.map((c) => (
            <div key={c.label} className="flex items-center gap-3 py-2.5 text-xs">
              <Badge tone={c.ok ? "sage" : "coral"}>{c.ok ? "通過" : "異常"}</Badge>
              <span className="min-w-0 flex-1 text-slate-700">{c.label}</span>
              <span className="tabular-nums text-slate-500">預期 {c.expected} ／ 實際 {c.actual}</span>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        title="報表庫"
        description="管理定期行政報表與出口；可新增、編輯或刪除"
        action={<div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onOpenDataManager}>數據管理（匯入／匯出／清除）</Button>
          <Button variant="blue" size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-3.5 w-3.5" />新增報表</Button>
        </div>}
      >
        <DataTable
          headers={["編號", "報表名稱", "所屬模組", "負責人", "更新日期", "格式"]}
          rows={data.reports}
          searchPlaceholder="搜尋報表、負責人…"
          cells={(r) => [
            <span key="id" className="font-mono text-xs text-slate-500">{r.id}</span>,
            <span key="name" className="font-medium text-slate-800">{r.name}</span>,
            r.module, r.owner, r.updatedAt,
            <Badge key="fmt" tone={toneOf(r.format)}>{r.format}</Badge>,
          ]}
          onEdit={(r) => { setEditing(r); setFormOpen(true); }}
          onDelete={(r) => setDeleting(r)}
        />
      </Panel>

      <Panel title="數據口徑說明" description="所有面板共用同一份本機資料，避免口徑不一致">
        <div className="grid gap-3 text-xs text-slate-600 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200/70 bg-white/60 p-3"><p className="font-semibold text-slate-800">單一資料來源</p><p className="mt-1">用印申請、審批紀錄、待辦與其餘六個模組明細均由 WorkspaceProvider 統一管理，任何新增／編輯／刪除即時同步至全部圖表與 KPI。</p></div>
          <div className="rounded-xl border border-slate-200/70 bg-white/60 p-3"><p className="font-semibold text-slate-800">用印狀態機</p><p className="mt-1">審批通過／駁回仍依原有狀態機（提交 → 部門審核 → 行政審核 → 完成用印）產生紀錄，漏斗與逾期判斷以紀錄為唯一依據。</p></div>
          <div className="rounded-xl border border-slate-200/70 bg-white/60 p-3"><p className="font-semibold text-slate-800">幣別與日期</p><p className="mt-1">金額以 HK$ 顯示；「本月」依使用者本機日期計算，與用印管理既有指標一致。</p></div>
          <div className="rounded-xl border border-slate-200/70 bg-white/60 p-3"><p className="font-semibold text-slate-800">備份還原</p><p className="mt-1">資料自動存於瀏覽器，可於頂欄「數據管理」匯出 JSON 備份、匯入、一鍵清除或恢復示範資料（含 {todayKey()} 最新日期口徑）。</p></div>
        </div>
      </Panel>

      <RecordFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "編輯報表" : "新增報表"}
        fields={FIELDS}
        initial={editing as unknown as Record<string, unknown> | null}
        onSubmit={save}
      />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="刪除報表"
        description={`確定刪除報表「${deleting?.name ?? ""}」（${deleting?.id ?? ""}）？此操作無法復原。`}
        onConfirm={() => deleting && remove("reports", deleting.id)}
      />
    </div>
  );
}
