"use client";

import { useMemo, useState } from "react";
import { Eye, Pencil, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { StatusBadge, formatDate } from "@/components/seal/seal-shared";
import type { ApprovalStatus, SealApplication } from "@/types/seal";

type StatusFilter = "全部" | ApprovalStatus;
const STATUS_OPTIONS: StatusFilter[] = ["全部", "審批中", "已通過", "已駁回"];

interface ApplicationTableProps {
  applications: SealApplication[];
  onView: (id: number) => void;
  onEdit: (app: SealApplication) => void;
  onDelete: (app: SealApplication) => void;
}

export function ApplicationTable({ applications, onView, onEdit, onDelete }: ApplicationTableProps) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("全部");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return applications.filter((a) => {
      if (status !== "全部" && a.status !== status) return false;
      if (!q) return true;
      return [a.applicantName, a.department, a.sealType, a.reason, String(a.id)]
        .some((field) => field.toLowerCase().includes(q));
    });
  }, [applications, query, status]);

  return (
    <Card>
      <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center">
        <div>
          <CardTitle>用印申請列表</CardTitle>
          <CardDescription>
            全部申請 {applications.length} 筆，目前顯示 {rows.length} 筆
          </CardDescription>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋申請人、部門、事由…"
              className="pl-8 sm:w-64"
              aria-label="搜尋申請"
            />
          </div>
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
            aria-label="篩選審批狀態"
            className="sm:w-36"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s === "全部" ? "全部狀態" : s}
              </option>
            ))}
          </Select>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <div className="max-h-[460px] overflow-auto rounded-xl border border-slate-200/70 bg-white/60">
          <table className="w-full min-w-[920px] border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 bg-[#F4F6F8] text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">序號</th>
                <th className="px-4 py-3">申請日期</th>
                <th className="px-4 py-3">申請人</th>
                <th className="px-4 py-3">所屬部門</th>
                <th className="px-4 py-3">用印類型</th>
                <th className="px-4 py-3">申請事由</th>
                <th className="px-4 py-3">審批狀態</th>
                <th className="px-4 py-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 text-slate-700">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                    沒有符合條件的用印申請
                  </td>
                </tr>
              )}
              {rows.map((a) => (
                <tr key={a.id} className="transition-colors hover:bg-white/80">
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">
                    #{String(a.id).padStart(4, "0")}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{formatDate(a.appliedAt)}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{a.applicantName}</td>
                  <td className="px-4 py-3">{a.department}</td>
                  <td className="px-4 py-3">{a.sealType}</td>
                  <td className="max-w-[220px] truncate px-4 py-3" title={a.reason}>
                    {a.reason}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={a.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <Button variant="outline" size="sm" onClick={() => onView(a.id)}>
                        <Eye className="h-3.5 w-3.5" />
                        查看
                      </Button>
                      <Button variant="outline" size="icon" onClick={() => onEdit(a)} aria-label={`編輯 #${a.id}`} title="編輯申請"><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => onDelete(a)} aria-label={`刪除 #${a.id}`} title="刪除申請" className="text-[#A4514A] hover:bg-[#F6DEDB]"><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
