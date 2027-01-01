"use client";

import { useState } from "react";
import { AlertTriangle, BellRing, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { OverdueItem } from "@/lib/seal-metrics";
import { OVERDUE_THRESHOLD_DAYS } from "@/lib/seal-metrics";
import { NODE_LABELS } from "@/types/seal";
import { formatDate, formatWaiting } from "@/components/seal/seal-shared";

interface OverdueListProps {
  items: OverdueItem[];
  onNotify: (message: string) => void;
}

/** 逾期待處理：審批中且當前環節停留 > 3 天，依等待天數由大至小排序 */
export function OverdueList({ items, onNotify }: OverdueListProps) {
  const [reminded, setReminded] = useState<Record<number, boolean>>({});

  const remind = (item: OverdueItem) => {
    setReminded((prev) => ({ ...prev, [item.application.id]: true }));
    onNotify(`已發送催辦通知：${item.application.applicantName}（${NODE_LABELS[item.currentNode]}）`);
  };

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div>
          <CardTitle className="flex items-center gap-2">
            逾期待處理
            <span className="rounded-full bg-[#F6DEDB] px-2 py-0.5 text-[11px] font-semibold text-[#A4514A]">
              {items.length} 件
            </span>
          </CardTitle>
          <CardDescription>
            審批中且當前環節停留超過 {OVERDUE_THRESHOLD_DAYS} 天，依等待時長排序
          </CardDescription>
        </div>
        <AlertTriangle className="h-5 w-5 shrink-0 text-[#D9817A]" />
      </CardHeader>

      <CardContent className="flex-1 pt-0">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-10 text-center">
            <CheckCircle2 className="h-6 w-6 text-[#6E8F74]" />
            <p className="text-sm text-slate-600">目前沒有逾期待處理的單據</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200/70 bg-white/60">
            <table className="w-full min-w-[620px] border-collapse text-left text-sm">
              <thead className="bg-[#F4F6F8] text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-3 py-2.5">申請日期</th>
                  <th className="px-3 py-2.5">申請人</th>
                  <th className="px-3 py-2.5">申請事由</th>
                  <th className="px-3 py-2.5">當前環節</th>
                  <th className="px-3 py-2.5">等待時長</th>
                  <th className="px-3 py-2.5 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 text-slate-700">
                {items.map((item) => {
                  const done = !!reminded[item.application.id];
                  return (
                    <tr key={item.application.id} className="hover:bg-white/80">
                      <td className="px-3 py-2.5 tabular-nums">{formatDate(item.application.appliedAt)}</td>
                      <td className="px-3 py-2.5 font-medium text-slate-800">{item.application.applicantName}</td>
                      <td className="max-w-[180px] truncate px-3 py-2.5" title={item.application.reason}>
                        {item.application.reason}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="rounded-full bg-[#E4E9EE] px-2 py-0.5 text-xs text-[#4A5F72]">
                          {NODE_LABELS[item.currentNode]}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-semibold tabular-nums text-[#C2403A]">
                        {formatWaiting(item.waitingDays)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {done ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E3EDE4] px-2.5 py-1 text-xs font-medium text-[#4B6B50]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            已發送提示
                          </span>
                        ) : (
                          <Button variant="soft" size="sm" onClick={() => remind(item)}>
                            <BellRing className="h-3.5 w-3.5" />
                            催辦
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
