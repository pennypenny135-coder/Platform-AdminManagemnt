"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BarRows, ConfirmDialog, DataTable, DonutChart, KpiGrid, Panel, RecordFormDialog,
  countBy, todayKey, toneOf, type FormField,
} from "@/components/admin/modules/shared";
import { MEETING_CATEGORIES, MEETING_ROOMS, MEETING_STATUSES, type MeetingRow } from "@/lib/admin-module-data";
import { useWorkspace } from "@/lib/workspace-store";

const FIELDS: FormField[] = [
  { key: "id", label: "會議編號", required: true, placeholder: "例如：MTG-012" },
  { key: "title", label: "會議主題", required: true, placeholder: "例如：月度檢討會" },
  { key: "date", label: "日期", type: "date", required: true },
  { key: "time", label: "時間", type: "time", required: true },
  { key: "room", label: "會議室", type: "select", options: MEETING_ROOMS },
  { key: "host", label: "主持人", required: true, placeholder: "例如：林運營" },
  { key: "attendees", label: "預計人數", type: "number", required: true },
  { key: "category", label: "會議類型", type: "select", options: MEETING_CATEGORIES },
  { key: "status", label: "狀態", type: "select", options: MEETING_STATUSES },
];

const COLORS = ["#6B8BA4", "#6E8F74", "#D9817A", "#C9AE6A", "#9A8BB0", "#A7B4C0"];

export function MeetingsPanel() {
  const { data, upsert, remove } = useWorkspace();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MeetingRow | null>(null);
  const [deleting, setDeleting] = useState<MeetingRow | null>(null);
  const rows = data.meetings;

  const today = todayKey();
  const monthKey = today.slice(0, 7);
  const monthly = rows.filter((r) => r.date.startsWith(monthKey));
  const upcoming = rows.filter((r) => r.date >= today && r.status !== "已取消");
  const pending = rows.filter((r) => r.status === "待確認").length;
  const attendees = rows.filter((r) => r.status !== "已取消").reduce((s, r) => s + Number(r.attendees || 0), 0);

  const byCategory = useMemo(() => countBy(rows, (r) => r.category || "未分類"), [rows]);
  const byRoom = useMemo(() => countBy(rows, (r) => r.room || "未指定"), [rows]);
  const byStatus = useMemo(() => countBy(rows, (r) => r.status || "未設定"), [rows]);

  const save = (values: Record<string, string>) => {
    upsert("meetings", {
      id: values.id.trim(),
      title: values.title.trim(),
      date: values.date,
      time: values.time,
      room: values.room,
      host: values.host.trim(),
      attendees: Math.max(0, Number(values.attendees) || 0),
      category: values.category,
      status: values.status,
    });
  };

  return (
    <div className="space-y-5">
      <KpiGrid items={[
        { label: "本月會議", value: String(monthly.length), sub: `共 ${rows.length} 筆`, tone: "blue" },
        { label: "即將舉行", value: String(upcoming.length), sub: "未取消", tone: "sage" },
        { label: "待確認", value: String(pending), sub: pending > 0 ? "需跟進" : "已全數確認", tone: pending > 0 ? "orange" : "sage" },
        { label: "累計參會人次", value: attendees.toLocaleString("zh-HK"), sub: "不含已取消" },
        { label: "會議室使用", value: String(byRoom.length), sub: "個場地", tone: "blue" },
      ]} />

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="會議類型分布" description="依全部會議分類統計">
          <DonutChart rows={byCategory.map((r, i) => ({ ...r, color: COLORS[i % COLORS.length] }))} centerLabel="總會議數" centerValue={String(rows.length)} />
        </Panel>
        <Panel title="會議室使用次數" description="場地預約負載">
          <BarRows rows={byRoom.map((r, i) => ({ ...r, color: COLORS[(i + 1) % COLORS.length] }))} />
        </Panel>
        <Panel title="會議狀態" description="確認與執行進度">
          <BarRows rows={byStatus.map((r) => ({ ...r, color: toneOf(r.label) === "sage" ? "#6E8F74" : toneOf(r.label) === "orange" ? "#D9817A" : "#6B8BA4" }))} />
        </Panel>
      </div>

      <Panel
        title="會議安排明細"
        description="可新增、編輯或刪除會議；所有統計即時重算"
        action={<Button variant="blue" size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-3.5 w-3.5" />新增會議</Button>}
      >
        <DataTable
          headers={["編號", "會議主題", "日期", "時間", "地點", "主持人", "人數", "類型", "狀態"]}
          rows={rows}
          filterLabel="狀態"
          filterOptions={MEETING_STATUSES}
          filterValue={(r) => r.status}
          searchPlaceholder="搜尋主題、主持人、地點…"
          cells={(r) => [
            <span key="id" className="font-mono text-xs text-slate-500">{r.id}</span>,
            <span key="title" className="font-medium text-slate-800">{r.title}</span>,
            r.date, r.time, r.room, r.host,
            <span key="att" className="tabular-nums">{r.attendees} 人</span>,
            r.category,
            <Badge key="st" tone={toneOf(r.status)}>{r.status}</Badge>,
          ]}
          onEdit={(r) => { setEditing(r); setFormOpen(true); }}
          onDelete={(r) => setDeleting(r)}
        />
      </Panel>

      <RecordFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "編輯會議" : "新增會議"}
        fields={FIELDS}
        initial={editing as unknown as Record<string, unknown> | null}
        onSubmit={save}
      />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="刪除會議"
        description={`確定刪除「${deleting?.title ?? ""}」（${deleting?.id ?? ""}）？此操作無法復原。`}
        onConfirm={() => deleting && remove("meetings", deleting.id)}
      />
    </div>
  );
}
