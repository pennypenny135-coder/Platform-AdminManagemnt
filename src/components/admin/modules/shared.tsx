"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type Tone = "sage" | "blue" | "orange" | "coral" | "yellow" | "slate";

export function toneOf(value: string): Tone {
  if (["已通過", "已確認", "已完成", "在用", "已批准", "已付款", "已核准", "已舉行"].includes(value)) return "sage";
  if (["審批中", "進行中", "待確認", "待審核", "待審批"].includes(value)) return "blue";
  if (["待處理", "已駁回", "已取消", "已報廢", "高"].includes(value)) return "coral";
  if (["閒置", "維修中", "中", "待確認"].includes(value)) return "orange";
  if (["低"].includes(value)) return "yellow";
  return "slate";
}

export function Panel({ title, description, action, className, children }: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader className="flex-col gap-2 sm:flex-row sm:items-center">
        <div>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {action}
      </CardHeader>
      <CardContent className="flex-1 pt-0">{children}</CardContent>
    </Card>
  );
}

export function KpiGrid({ items }: { items: Array<{ label: string; value: string; sub?: string; tone?: Tone }> }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {items.map((k) => (
        <Card key={k.label} className="p-4">
          <p className="text-xs font-medium text-slate-500">{k.label}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-800 tabular-nums">{k.value}</p>
          {k.sub && (
            <p className="mt-1">
              <Badge tone={k.tone ?? "slate"} className="text-[10px]">{k.sub}</Badge>
            </p>
          )}
        </Card>
      ))}
    </div>
  );
}

export function BarRows({ rows, empty = "尚無資料" }: {
  rows: Array<{ label: string; value: number; display?: string; color?: string }>;
  empty?: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0) return <p className="py-8 text-center text-xs text-slate-400">{empty}</p>;
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="truncate text-slate-700">{r.label}</span>
            <span className="shrink-0 font-semibold tabular-nums text-slate-800">{r.display ?? r.value.toLocaleString("zh-HK")}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full" style={{ width: `${Math.max(2, (r.value / max) * 100)}%`, background: r.color ?? "#6B8BA4" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DonutChart({ rows, centerLabel, centerValue }: {
  rows: Array<{ label: string; value: number; color: string }>;
  centerLabel: string;
  centerValue: string;
}) {
  const total = rows.reduce((s, r) => s + r.value, 0);
  const colors = ["#6B8BA4", "#6E8F74", "#D9817A", "#C9AE6A", "#9A8BB0", "#A7B4C0", "#8FA98B"];
  let offset = 0;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          <circle cx="80" cy="80" r={radius} fill="none" stroke="#EDF0F3" strokeWidth="20" />
          {total > 0 && rows.map((r, i) => {
            const len = (r.value / total) * circumference;
            const el = (
              <circle
                key={r.label}
                cx="80" cy="80" r={radius} fill="none"
                stroke={r.color || colors[i % colors.length]}
                strokeWidth="20"
                strokeDasharray={`${len} ${circumference - len}`}
                strokeDashoffset={-offset}
              />
            );
            offset += len;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-semibold tabular-nums text-slate-800">{centerValue}</span>
          <span className="text-[10px] text-slate-500">{centerLabel}</span>
        </div>
      </div>
      <div className="min-w-[140px] flex-1 space-y-2">
        {rows.length === 0 && <p className="text-xs text-slate-400">尚無資料</p>}
        {rows.map((r, i) => (
          <div key={r.label} className="flex items-center gap-2 text-xs">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.color || colors[i % colors.length] }} />
            <span className="min-w-0 flex-1 truncate text-slate-700">{r.label}</span>
            <span className="shrink-0 font-semibold tabular-nums text-slate-800">{r.value}</span>
            <span className="w-11 shrink-0 text-right tabular-nums text-slate-400">
              {total ? `${Math.round((r.value / total) * 100)}%` : "0%"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TrendBars({ points, formatValue }: {
  points: Array<{ label: string; value: number }>;
  formatValue?: (v: number) => string;
}) {
  const max = Math.max(1, ...points.map((p) => p.value));
  return (
    <div className="flex h-44 items-end gap-2 pt-4">
      {points.length === 0 && <p className="m-auto text-xs text-slate-400">尚無資料</p>}
      {points.map((p) => (
        <div key={p.label} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
          <span className="text-[10px] font-medium tabular-nums text-slate-600">
            {formatValue ? formatValue(p.value) : p.value}
          </span>
          <div className="flex h-32 w-full items-end justify-center">
            <div
              className="w-full max-w-9 rounded-t-lg bg-[#6B8BA4]/85 transition-all hover:bg-[#6B8BA4]"
              style={{ height: `${Math.max(4, (p.value / max) * 100)}%` }}
              title={`${p.label}：${formatValue ? formatValue(p.value) : p.value}`}
            />
          </div>
          <span className="truncate text-[10px] text-slate-500">{p.label}</span>
        </div>
      ))}
    </div>
  );
}

export type FormField = {
  key: string;
  label: string;
  type?: "text" | "number" | "date" | "time" | "select";
  options?: readonly string[];
  required?: boolean;
  placeholder?: string;
};

export interface DataTableProps<T> {
  headers: string[];
  rows: T[];
  cells: (row: T) => ReactNode[];
  searchPlaceholder?: string;
  filterLabel?: string;
  filterOptions?: readonly string[];
  filterValue?: (row: T) => string;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  empty?: string;
}

export function DataTable<T>({
  headers, rows, cells, searchPlaceholder = "搜尋…", filterLabel, filterOptions,
  filterValue, onEdit, onDelete, empty = "沒有符合條件的資料",
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("全部");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter !== "全部" && filterValue && filterValue(r) !== filter) return false;
      if (!q) return true;
      return cells(r).some((c) => typeof c === "string" && c.toLowerCase().includes(q));
    });
  }, [rows, query, filter, filterValue, cells]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="pl-8"
          />
        </div>
        {filterOptions && filterValue && (
          <Select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={filterLabel ?? "篩選"} className="w-40">
            <option value="全部">全部{filterLabel ?? "狀態"}</option>
            {filterOptions.map((o) => <option key={o} value={o}>{o}</option>)}
          </Select>
        )}
        <span className="ml-auto text-xs text-slate-500">共 {rows.length} 筆，顯示 {visible.length} 筆</span>
      </div>
      <div className="max-h-[440px] overflow-auto rounded-xl border border-slate-200/70 bg-white/60">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 bg-[#F4F6F8] text-xs font-semibold text-slate-600">
            <tr>
              {headers.map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
              {(onEdit || onDelete) && <th className="px-4 py-3 text-right">操作</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70 text-slate-700">
            {visible.length === 0 && (
              <tr><td colSpan={headers.length + (onEdit || onDelete ? 1 : 0)} className="px-4 py-10 text-center text-sm text-slate-500">{empty}</td></tr>
            )}
            {visible.map((row, idx) => (
              <tr key={idx} className="transition-colors hover:bg-white/80">
                {cells(row).map((cell, ci) => <td key={ci} className="max-w-[240px] truncate px-4 py-3" title={typeof cell === "string" ? cell : undefined}>{cell}</td>)}
                {(onEdit || onDelete) && (
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      {onEdit && <Button variant="outline" size="icon" onClick={() => onEdit(row)} aria-label="編輯" title="編輯"><Pencil className="h-3.5 w-3.5" /></Button>}
                      {onDelete && <Button variant="ghost" size="icon" onClick={() => onDelete(row)} aria-label="刪除" title="刪除" className="text-[#A4514A] hover:bg-[#F6DEDB]"><Trash2 className="h-3.5 w-3.5" /></Button>}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, description, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70]" role="presentation">
      <div className="absolute inset-0 bg-slate-900/35" onClick={onClose} aria-hidden="true" />
      <div role="dialog" aria-modal="true" aria-label={title} className="absolute left-1/2 top-1/2 flex max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl border border-white/80 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="關閉" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-4 w-4" /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function RecordFormDialog({ open, onClose, title, fields, initial, onSubmit }: {
  open: boolean;
  onClose: () => void;
  title: string;
  fields: FormField[];
  initial?: Record<string, unknown> | null;
  onSubmit: (values: Record<string, string>) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    const next: Record<string, string> = {};
    for (const f of fields) {
      const raw = initial?.[f.key];
      next[f.key] = raw === undefined || raw === null ? (f.type === "select" ? (f.options?.[0] ?? "") : "") : String(raw);
    }
    setValues(next);
    setError(null);
  }, [open, initial, fields]);

  const submit = () => {
    for (const f of fields) {
      if (f.required && !values[f.key]?.trim()) {
        setError(`請填寫「${f.label}」`);
        return;
      }
    }
    onSubmit(values);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={title} description="儲存後所有 KPI、圖表與列表將即時更新，並自動儲存於本機">
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map((f) => (
            <label key={f.key} className={cn("block", f.type === "text" && f.key.length > 8 && "sm:col-span-2")}>
              <span className="mb-1 block text-xs font-medium text-slate-700">{f.label}{f.required ? " *" : ""}</span>
              {f.type === "select" ? (
                <Select value={values[f.key] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} className="h-9">
                  {(f.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
                </Select>
              ) : (
                <Input
                  type={f.type ?? "text"}
                  value={values[f.key] ?? ""}
                  placeholder={f.placeholder}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                  className="h-9"
                />
              )}
            </label>
          ))}
        </div>
        {error && <p className="rounded-xl bg-[#F6DEDB] px-3 py-2 text-xs text-[#A4514A]" role="alert">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-slate-200/70 pt-4">
          <Button variant="outline" onClick={onClose}>取消</Button>
          <Button variant="default" onClick={submit}><Plus className="h-3.5 w-3.5" />儲存</Button>
        </div>
      </div>
    </Modal>
  );
}

export function ConfirmDialog({ open, onClose, title, description, confirmLabel = "確認刪除", danger = true, onConfirm }: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm leading-relaxed text-slate-600">{description}</p>
      <div className="mt-5 flex justify-end gap-2 border-t border-slate-200/70 pt-4">
        <Button variant="outline" onClick={onClose}>取消</Button>
        <Button variant={danger ? "coral" : "default"} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function formatHkd(value: number): string {
  return `HK$${Math.round(value).toLocaleString("zh-HK")}`;
}

export function countBy<T>(rows: T[], key: (r: T) => string): Array<{ label: string; value: number }> {
  const map = new Map<string, number>();
  for (const r of rows) {
    const k = key(r);
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

export function sumBy<T>(rows: T[], key: (r: T) => number): number {
  return rows.reduce((s, r) => s + key(r), 0);
}
