"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BarRows, ConfirmDialog, DataTable, DonutChart, KpiGrid, Panel, RecordFormDialog,
  countBy, formatHkd, sumBy, toneOf, type FormField,
} from "@/components/admin/modules/shared";
import { DEPARTMENT_LIST, EXPENSE_CATEGORIES, EXPENSE_STATUSES, type ExpenseRow } from "@/lib/admin-module-data";
import { useWorkspace } from "@/lib/workspace-store";

const FIELDS: FormField[] = [
  { key: "id", label: "報銷單號", required: true, placeholder: "例如：EX-0011" },
  { key: "applicant", label: "報銷人", required: true, placeholder: "例如：陳美玲" },
  { key: "department", label: "所屬部門", type: "select", options: DEPARTMENT_LIST },
  { key: "category", label: "費用類別", type: "select", options: EXPENSE_CATEGORIES },
  { key: "amount", label: "金額 (HK$)", type: "number", required: true },
  { key: "date", label: "發生日期", type: "date", required: true },
  { key: "status", label: "審核狀態", type: "select", options: EXPENSE_STATUSES },
];

const COLORS = ["#6B8BA4", "#6E8F74", "#D9817A", "#C9AE6A", "#9A8BB0", "#A7B4C0"];

export function ExpensePanel() {
  const { data, upsert, remove } = useWorkspace();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseRow | null>(null);
  const [deleting, setDeleting] = useState<ExpenseRow | null>(null);
  const rows = data.expenses;

  const total = sumBy(rows, (r) => Number(r.amount) || 0);
  const pending = rows.filter((r) => r.status === "待審核");
  const paid = rows.filter((r) => r.status === "已付款");
  const rejected = rows.filter((r) => r.status === "已駁回");

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of rows) map.set(r.category || "未分類", (map.get(r.category || "未分類") ?? 0) + (Number(r.amount) || 0));
    return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  }, [rows]);
  const byDept = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of rows) map.set(r.department || "未分類", (map.get(r.department || "未分類") ?? 0) + (Number(r.amount) || 0));
    return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  }, [rows]);
  const byStatus = useMemo(() => countBy(rows, (r) => r.status || "未設定"), [rows]);

  const save = (values: Record<string, string>) => {
    upsert("expenses", {
      id: values.id.trim(),
      applicant: values.applicant.trim(),
      department: values.department,
      category: values.category,
      amount: Math.max(0, Number(values.amount) || 0),
      date: values.date,
      status: values.status,
    });
  };

  return (
    <div className="space-y-5">
      <KpiGrid items={[
        { label: "報銷筆數", value: String(rows.length), sub: `總額 ${formatHkd(total)}`, tone: "blue" },
        { label: "待審核", value: String(pending.length), sub: formatHkd(sumBy(pending, (r) => Number(r.amount) || 0)), tone: "orange" },
        { label: "已付款", value: formatHkd(sumBy(paid, (r) => Number(r.amount) || 0)), sub: `${paid.length} 筆`, tone: "sage" },
        { label: "平均單筆", value: formatHkd(rows.length ? total / rows.length : 0), sub: "全部報銷", tone: "blue" },
        { label: "已駁回", value: String(rejected.length), sub: formatHkd(sumBy(rejected, (r) => Number(r.amount) || 0)), tone: "coral" },
      ]} />

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="費用類別金額" description="依類別統計">
          <DonutChart rows={byCategory.map((r, i) => ({ ...r, color: COLORS[i % COLORS.length] }))} centerLabel="總金額" centerValue={formatHkd(total)} />
        </Panel>
        <Panel title="部門報銷金額" description="依部門排序">
          <BarRows rows={byDept.map((r, i) => ({ ...r, display: formatHkd(r.value), color: COLORS[(i + 1) % COLORS.length] }))} />
        </Panel>
        <Panel title="審核狀態" description="筆數分布">
          <BarRows rows={byStatus.map((r) => ({ ...r, color: toneOf(r.label) === "sage" ? "#6E8F74" : toneOf(r.label) === "coral" ? "#D9817A" : "#6B8BA4" }))} />
        </Panel>
      </div>

      <Panel
        title="費用報銷明細"
        description="可新增、編輯或刪除報銷單；金額、類別與部門榜即時重算"
        action={<Button variant="blue" size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-3.5 w-3.5" />新增報銷單</Button>}
      >
        <DataTable
          headers={["單號", "報銷人", "部門", "費用類別", "金額", "日期", "狀態"]}
          rows={rows}
          filterLabel="狀態"
          filterOptions={EXPENSE_STATUSES}
          filterValue={(r) => r.status}
          searchPlaceholder="搜尋報銷人、單號、類別…"
          cells={(r) => [
            <span key="id" className="font-mono text-xs text-slate-500">{r.id}</span>,
            <span key="applicant" className="font-medium text-slate-800">{r.applicant}</span>,
            r.department, r.category,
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
        title={editing ? "編輯報銷單" : "新增報銷單"}
        fields={FIELDS}
        initial={editing as unknown as Record<string, unknown> | null}
        onSubmit={save}
      />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="刪除報銷單"
        description={`確定刪除「${deleting?.id ?? ""}」（${deleting?.applicant ?? ""}，${formatHkd(Number(deleting?.amount) || 0)}）？此操作無法復原。`}
        onConfirm={() => deleting && remove("expenses", deleting.id)}
      />
    </div>
  );
}
