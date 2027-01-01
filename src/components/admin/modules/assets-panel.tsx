"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BarRows, ConfirmDialog, DataTable, DonutChart, KpiGrid, Panel, RecordFormDialog,
  countBy, formatHkd, sumBy, toneOf, type FormField,
} from "@/components/admin/modules/shared";
import { ASSET_CATEGORIES, ASSET_STATUSES, DEPARTMENT_LIST, type AssetRow } from "@/lib/admin-module-data";
import { useWorkspace } from "@/lib/workspace-store";

const FIELDS: FormField[] = [
  { key: "id", label: "資產編號", required: true, placeholder: "例如：AS-0013" },
  { key: "name", label: "資產名稱", required: true, placeholder: "例如：筆記型電腦" },
  { key: "category", label: "資產類別", type: "select", options: ASSET_CATEGORIES },
  { key: "department", label: "使用部門", type: "select", options: DEPARTMENT_LIST },
  { key: "custodian", label: "保管人", required: true, placeholder: "例如：李志豪" },
  { key: "purchaseDate", label: "購置日期", type: "date", required: true },
  { key: "value", label: "原值 (HK$)", type: "number", required: true },
  { key: "status", label: "狀態", type: "select", options: ASSET_STATUSES },
];

const COLORS = ["#6B8BA4", "#6E8F74", "#D9817A", "#C9AE6A", "#9A8BB0", "#A7B4C0"];

export function AssetsPanel() {
  const { data, upsert, remove } = useWorkspace();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AssetRow | null>(null);
  const [deleting, setDeleting] = useState<AssetRow | null>(null);
  const rows = data.assets;

  const totalValue = sumBy(rows, (r) => Number(r.value) || 0);
  const active = rows.filter((r) => r.status === "在用").length;
  const idle = rows.filter((r) => r.status === "閒置").length;
  const repair = rows.filter((r) => r.status === "維修中").length;
  const activeValue = sumBy(rows.filter((r) => r.status === "在用"), (r) => Number(r.value) || 0);

  const byCategory = useMemo(() => countBy(rows, (r) => r.category || "未分類"), [rows]);
  const byDeptValue = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of rows) map.set(r.department || "未分類", (map.get(r.department || "未分類") ?? 0) + (Number(r.value) || 0));
    return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  }, [rows]);
  const byStatus = useMemo(() => countBy(rows, (r) => r.status || "未設定"), [rows]);

  const save = (values: Record<string, string>) => {
    upsert("assets", {
      id: values.id.trim(),
      name: values.name.trim(),
      category: values.category,
      department: values.department,
      custodian: values.custodian.trim(),
      purchaseDate: values.purchaseDate,
      value: Math.max(0, Number(values.value) || 0),
      status: values.status,
    });
  };

  return (
    <div className="space-y-5">
      <KpiGrid items={[
        { label: "資產總數", value: String(rows.length), sub: `${byCategory.length} 個類別`, tone: "blue" },
        { label: "資產總原值", value: formatHkd(totalValue), sub: "在用的 " + formatHkd(activeValue), tone: "sage" },
        { label: "在用", value: String(active), sub: rows.length ? `${Math.round((active / rows.length) * 100)}%` : "0%", tone: "sage" },
        { label: "閒置／維修中", value: `${idle} / ${repair}`, sub: "需盤點", tone: "orange" },
        { label: "已報廢", value: String(rows.filter((r) => r.status === "已報廢").length), sub: "待除帳", tone: "slate" },
      ]} />

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="資產類別分布" description="依資產數量">
          <DonutChart rows={byCategory.map((r, i) => ({ ...r, color: COLORS[i % COLORS.length] }))} centerLabel="總件數" centerValue={String(rows.length)} />
        </Panel>
        <Panel title="各部門資產原值" description="依持有原值排序">
          <BarRows rows={byDeptValue.map((r, i) => ({ ...r, display: formatHkd(r.value), color: COLORS[(i + 1) % COLORS.length] }))} />
        </Panel>
        <Panel title="資產健康度" description="使用狀態統計">
          <BarRows rows={byStatus.map((r) => ({ ...r, color: toneOf(r.label) === "sage" ? "#6E8F74" : toneOf(r.label) === "coral" ? "#D9817A" : "#6B8BA4" }))} />
        </Panel>
      </div>

      <Panel
        title="固定資產台賬"
        description="可新增、編輯或刪除資產；原值與分布即時重算"
        action={<Button variant="blue" size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-3.5 w-3.5" />新增資產</Button>}
      >
        <DataTable
          headers={["編號", "資產名稱", "類別", "使用部門", "保管人", "購置日", "原值", "狀態"]}
          rows={rows}
          filterLabel="狀態"
          filterOptions={ASSET_STATUSES}
          filterValue={(r) => r.status}
          searchPlaceholder="搜尋資產、保管人、部門…"
          cells={(r) => [
            <span key="id" className="font-mono text-xs text-slate-500">{r.id}</span>,
            <span key="name" className="font-medium text-slate-800">{r.name}</span>,
            r.category, r.department, r.custodian, r.purchaseDate,
            <span key="val" className="tabular-nums">{formatHkd(r.value)}</span>,
            <Badge key="st" tone={toneOf(r.status)}>{r.status}</Badge>,
          ]}
          onEdit={(r) => { setEditing(r); setFormOpen(true); }}
          onDelete={(r) => setDeleting(r)}
        />
      </Panel>

      <RecordFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "編輯資產" : "新增資產"}
        fields={FIELDS}
        initial={editing as unknown as Record<string, unknown> | null}
        onSubmit={save}
      />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="刪除資產"
        description={`確定從台賬刪除「${deleting?.name ?? ""}」（${deleting?.id ?? ""}）？此操作無法復原。`}
        onConfirm={() => deleting && remove("assets", deleting.id)}
      />
    </div>
  );
}
