"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BarRows, ConfirmDialog, DataTable, DonutChart, KpiGrid, Panel, RecordFormDialog,
  countBy, formatHkd, sumBy, toneOf, type FormField,
} from "@/components/admin/modules/shared";
import { DEPARTMENT_LIST, PROCUREMENT_CATEGORIES, PROCUREMENT_STATUSES, type ProcurementRow } from "@/lib/admin-module-data";
import { useWorkspace } from "@/lib/workspace-store";

const FIELDS: FormField[] = [
  { key: "id", label: "申請單號", required: true, placeholder: "例如：PR-2027-011" },
  { key: "item", label: "採購項目", required: true, placeholder: "例如：辦公室印表機碳粉" },
  { key: "category", label: "品類", type: "select", options: PROCUREMENT_CATEGORIES },
  { key: "department", label: "申請部門", type: "select", options: DEPARTMENT_LIST },
  { key: "applicant", label: "申請人", required: true, placeholder: "例如：李志豪" },
  { key: "amount", label: "金額 (HK$)", type: "number", required: true },
  { key: "date", label: "申請日期", type: "date", required: true },
  { key: "status", label: "審批狀態", type: "select", options: PROCUREMENT_STATUSES },
];

const COLORS = ["#6B8BA4", "#6E8F74", "#D9817A", "#C9AE6A", "#9A8BB0", "#A7B4C0"];

export function ProcurementPanel() {
  const { data, upsert, remove } = useWorkspace();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProcurementRow | null>(null);
  const [deleting, setDeleting] = useState<ProcurementRow | null>(null);
  const rows = data.procurements;

  const total = sumBy(rows, (r) => Number(r.amount) || 0);
  const pending = rows.filter((r) => r.status === "待審批");
  const approved = rows.filter((r) => r.status === "已批准" || r.status === "已完成");
  const rejected = rows.filter((r) => r.status === "已駁回").length;
  const approvalRate = rows.length ? Math.round((approved.length / rows.length) * 1000) / 10 : 0;

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of rows) map.set(r.category || "未分類", (map.get(r.category || "未分類") ?? 0) + (Number(r.amount) || 0));
    return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  }, [rows]);
  const byStatus = useMemo(() => countBy(rows, (r) => r.status || "未設定"), [rows]);
  const byDept = useMemo(() => countBy(rows, (r) => r.department || "未分類"), [rows]);

  const save = (values: Record<string, string>) => {
    upsert("procurements", {
      id: values.id.trim(),
      item: values.item.trim(),
      category: values.category,
      department: values.department,
      applicant: values.applicant.trim(),
      amount: Math.max(0, Number(values.amount) || 0),
      date: values.date,
      status: values.status,
    });
  };

  return (
    <div className="space-y-5">
      <KpiGrid items={[
        { label: "採購申請", value: String(rows.length), sub: `總額 ${formatHkd(total)}`, tone: "blue" },
        { label: "待審批", value: String(pending.length), sub: formatHkd(sumBy(pending, (r) => Number(r.amount) || 0)), tone: "orange" },
        { label: "已批准／完成", value: String(approved.length), sub: `通過率 ${approvalRate}%`, tone: "sage" },
        { label: "已批准金額", value: formatHkd(sumBy(approved, (r) => Number(r.amount) || 0)), sub: "預算執行", tone: "sage" },
        { label: "已駁回", value: String(rejected), sub: "需修正重提", tone: "coral" },
      ]} />

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="採購品類金額" description="依申請金額排序">
          <BarRows rows={byCategory.map((r, i) => ({ ...r, display: formatHkd(r.value), color: COLORS[i % COLORS.length] }))} />
        </Panel>
        <Panel title="審批狀態分布" description="申請件數">
          <DonutChart rows={byStatus.map((r, i) => ({ ...r, color: ["#6B8BA4", "#6E8F74", "#D9817A", "#C9AE6A"][i % 4] }))} centerLabel="總申請數" centerValue={String(rows.length)} />
        </Panel>
        <Panel title="部門申請量" description="各部門採購件數">
          <BarRows rows={byDept.map((r) => ({ ...r, color: "#6B8BA4" }))} />
        </Panel>
      </div>

      <Panel
        title="採購申請明細"
        description="可新增、編輯或刪除申請單，金額與審批統計即時更新"
        action={<Button variant="blue" size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-3.5 w-3.5" />新增採購申請</Button>}
      >
        <DataTable
          headers={["單號", "採購項目", "品類", "申請部門", "申請人", "金額", "日期", "狀態"]}
          rows={rows}
          filterLabel="狀態"
          filterOptions={PROCUREMENT_STATUSES}
          filterValue={(r) => r.status}
          searchPlaceholder="搜尋項目、單號、申請人…"
          cells={(r) => [
            <span key="id" className="font-mono text-xs text-slate-500">{r.id}</span>,
            <span key="item" className="font-medium text-slate-800">{r.item}</span>,
            r.category, r.department, r.applicant,
            <span key="amt" className="font-medium tabular-nums">{formatHkd(r.amount)}</span>,
            r.date,
            <Badge key="st" tone={toneOf(r.status)}>{r.status}</Badge>,
          ]}
          onEdit={(r) => { setEditing(r); setFormOpen(true); }}
          onDelete={(r) => setDeleting(r)}
        />
      </Panel>

      <RecordFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "編輯採購申請" : "新增採購申請"}
        fields={FIELDS}
        initial={editing as unknown as Record<string, unknown> | null}
        onSubmit={save}
      />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="刪除採購申請"
        description={`確定刪除「${deleting?.item ?? ""}」（${deleting?.id ?? ""}）？此操作無法復原。`}
        onConfirm={() => deleting && remove("procurements", deleting.id)}
      />
    </div>
  );
}
