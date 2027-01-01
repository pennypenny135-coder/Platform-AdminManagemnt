"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BarRows, ConfirmDialog, DataTable, DonutChart, KpiGrid, Panel, RecordFormDialog,
  countBy, todayKey, toneOf, type FormField,
} from "@/components/admin/modules/shared";
import { DEPARTMENT_LIST, TASK_PRIORITIES, TASK_STATUSES, type AdminTaskRow } from "@/lib/admin-module-data";
import { useWorkspace } from "@/lib/workspace-store";

const FIELDS: FormField[] = [
  { key: "id", label: "任務編號", required: true, placeholder: "例如：AT-012" },
  { key: "title", label: "任務內容", required: true, placeholder: "例如：整理月度行政報告" },
  { key: "owner", label: "負責人", required: true, placeholder: "例如：李志豪" },
  { key: "department", label: "所屬部門", type: "select", options: DEPARTMENT_LIST },
  { key: "dueDate", label: "截止日期", type: "date", required: true },
  { key: "priority", label: "優先級", type: "select", options: TASK_PRIORITIES },
  { key: "status", label: "狀態", type: "select", options: TASK_STATUSES },
];

export function TasksPanel() {
  const { data, upsert, remove } = useWorkspace();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminTaskRow | null>(null);
  const [deleting, setDeleting] = useState<AdminTaskRow | null>(null);
  const rows = data.adminTasks;

  const today = todayKey();
  const done = rows.filter((r) => r.status === "已完成").length;
  const doing = rows.filter((r) => r.status === "進行中").length;
  const todo = rows.filter((r) => r.status === "待處理").length;
  const overdue = rows.filter((r) => r.status !== "已完成" && r.dueDate < today).length;
  const rate = rows.length ? Math.round((done / rows.length) * 1000) / 10 : 0;

  const byStatus = useMemo(() => countBy(rows, (r) => r.status || "未設定"), [rows]);
  const byOwner = useMemo(() => countBy(rows, (r) => r.owner || "未指派"), [rows]);
  const byDept = useMemo(() => countBy(rows, (r) => r.department || "未分類"), [rows]);

  const save = (values: Record<string, string>) => {
    upsert("adminTasks", {
      id: values.id.trim(),
      title: values.title.trim(),
      owner: values.owner.trim(),
      department: values.department,
      dueDate: values.dueDate,
      priority: values.priority,
      status: values.status,
    });
  };

  return (
    <div className="space-y-5">
      <KpiGrid items={[
        { label: "任務總數", value: String(rows.length), sub: `完成率 ${rate}%`, tone: "blue" },
        { label: "待處理", value: String(todo), sub: todo > 0 ? "待分派" : "已清空", tone: todo > 0 ? "orange" : "sage" },
        { label: "進行中", value: String(doing), sub: "跟進中", tone: "blue" },
        { label: "已完成", value: String(done), sub: "本月累計", tone: "sage" },
        { label: "逾期未完成", value: String(overdue), sub: overdue > 0 ? "需優先處理" : "無逾期", tone: overdue > 0 ? "coral" : "sage" },
      ]} />

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="任務狀態分布" description="待處理／進行中／已完成">
          <DonutChart rows={byStatus.map((r, i) => ({ ...r, color: ["#D9817A", "#6B8BA4", "#6E8F74"][i % 3] }))} centerLabel="完成率" centerValue={`${rate}%`} />
        </Panel>
        <Panel title="負責人工作量" description="每人目前在冊任務數">
          <BarRows rows={byOwner.map((r, i) => ({ ...r, color: ["#6B8BA4", "#6E8F74", "#C9AE6A", "#9A8BB0", "#D9817A"][i % 5] }))} />
        </Panel>
        <Panel title="部門任務分布" description="各部門分派任務數">
          <BarRows rows={byDept.map((r) => ({ ...r, color: "#8FA98B" }))} />
        </Panel>
      </div>

      <Panel
        title="行政任務明細"
        description="逾期任務以紅色標示，可新增、編輯或刪除"
        action={<Button variant="blue" size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-3.5 w-3.5" />新增任務</Button>}
      >
        <DataTable
          headers={["編號", "任務內容", "負責人", "部門", "截止日", "優先級", "狀態"]}
          rows={rows}
          filterLabel="狀態"
          filterOptions={TASK_STATUSES}
          filterValue={(r) => r.status}
          searchPlaceholder="搜尋任務、負責人、部門…"
          cells={(r) => [
            <span key="id" className="font-mono text-xs text-slate-500">{r.id}</span>,
            <span key="title" className="font-medium text-slate-800">{r.title}</span>,
            r.owner, r.department,
            <span key="due" className={r.status !== "已完成" && r.dueDate < today ? "font-semibold text-[#C2403A]" : "tabular-nums"}>{r.dueDate}</span>,
            <Badge key="pri" tone={toneOf(r.priority)}>{r.priority}</Badge>,
            <Badge key="st" tone={toneOf(r.status)}>{r.status}</Badge>,
          ]}
          onEdit={(r) => { setEditing(r); setFormOpen(true); }}
          onDelete={(r) => setDeleting(r)}
        />
      </Panel>

      <RecordFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "編輯行政任務" : "新增行政任務"}
        fields={FIELDS}
        initial={editing as unknown as Record<string, unknown> | null}
        onSubmit={save}
      />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="刪除行政任務"
        description={`確定刪除「${deleting?.title ?? ""}」（${deleting?.id ?? ""}）？此操作無法復原。`}
        onConfirm={() => deleting && remove("adminTasks", deleting.id)}
      />
    </div>
  );
}
