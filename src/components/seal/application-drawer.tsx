"use client";

import { CheckCircle2, CircleDashed, Clock, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { canDecide, resolveCurrentNode, sortLogs } from "@/lib/seal-state-machine";
import {
  ACTION_LABELS,
  APPROVAL_NODES,
  NODE_LABELS,
  type ApprovalLog,
  type SealApplication,
  type SealDecision,
} from "@/types/seal";
import { StatusBadge, formatDateTime } from "@/components/seal/seal-shared";
import { cn } from "@/lib/utils";

interface ApplicationDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  application: SealApplication | null;
  logs: ApprovalLog[];
  busy: boolean;
  onDecide: (decision: SealDecision) => void;
}

type StepState = "done" | "current" | "rejected" | "todo";

const STEP_STYLE: Record<StepState, string> = {
  done: "bg-[#E3EDE4] text-[#4B6B50] ring-[#8FA98B]/40",
  current: "bg-[#E1EAF2] text-[#3F5D76] ring-[#6B8BA4]/50",
  rejected: "bg-[#F6DEDB] text-[#A4514A] ring-[#D9817A]/50",
  todo: "bg-white/70 text-slate-400 ring-slate-200",
};

function TimelineDot({ log }: { log: ApprovalLog }) {
  const cls =
    log.action === "reject"
      ? "bg-[#D9817A]"
      : log.action === "approve" || log.action === "complete"
        ? "bg-[#8FA98B]"
        : "bg-[#6B8BA4]";
  return <span className={cn("mt-1 h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-white", cls)} />;
}

export function ApplicationDrawer({
  open,
  onOpenChange,
  application,
  logs,
  busy,
  onDecide,
}: ApplicationDrawerProps) {
  const sorted = sortLogs(logs);
  const currentNode = resolveCurrentNode(logs);
  const visited = new Set(logs.map((l) => l.node));
  const decidable = application ? canDecide(application.status, currentNode) : false;

  const stepState = (node: (typeof APPROVAL_NODES)[number]): StepState => {
    if (!application) return "todo";
    if (node === currentNode && application.status === "已駁回") return "rejected";
    if (node === currentNode && application.status === "審批中") return "current";
    if (visited.has(node)) return "done";
    return "todo";
  };

  return (
    <Sheet open={open && !!application} onOpenChange={onOpenChange}>
      <SheetContent aria-describedby={undefined}>
        {application && (
          <>
            <SheetHeader>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-slate-500">
                  #{String(application.id).padStart(4, "0")}
                </span>
                <StatusBadge status={application.status} />
              </div>
              <SheetTitle className="mt-1.5">用印申請詳情</SheetTitle>
              <SheetDescription>{application.reason}</SheetDescription>
            </SheetHeader>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {/* 基本資訊 */}
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl border border-white/80 bg-white/80 p-4 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">申請人</dt>
                  <dd className="mt-0.5 font-medium text-slate-800">{application.applicantName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">所屬部門</dt>
                  <dd className="mt-0.5 font-medium text-slate-800">{application.department}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">用印類型</dt>
                  <dd className="mt-0.5 font-medium text-slate-800">{application.sealType}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">申請時間</dt>
                  <dd className="mt-0.5 font-medium tabular-nums text-slate-800">
                    {formatDateTime(application.appliedAt)}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-slate-500">申請事由</dt>
                  <dd className="mt-0.5 text-slate-800">{application.reason}</dd>
                </div>
              </dl>

              {/* 流程節點 */}
              <div>
                <p className="mb-2 text-sm font-semibold text-slate-800">審批節點</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {APPROVAL_NODES.map((node) => {
                    const state = stepState(node);
                    return (
                      <div
                        key={node}
                        className={cn(
                          "flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium ring-1",
                          STEP_STYLE[state],
                        )}
                      >
                        {state === "done" && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                        {state === "current" && <Clock className="h-3.5 w-3.5 shrink-0" />}
                        {state === "rejected" && <XCircle className="h-3.5 w-3.5 shrink-0" />}
                        {state === "todo" && <CircleDashed className="h-3.5 w-3.5 shrink-0" />}
                        {NODE_LABELS[node]}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 審批時間軸 */}
              <div>
                <p className="mb-3 text-sm font-semibold text-slate-800">審批時間軸</p>
                <ol className="relative space-y-4 border-l border-slate-200 pl-5">
                  {sorted.map((log) => (
                    <li key={log.id} className="relative">
                      <span className="absolute -left-[27px] top-0.5">
                        <TimelineDot log={log} />
                      </span>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                        <p className="text-sm font-medium text-slate-800">
                          {NODE_LABELS[log.node]} · {ACTION_LABELS[log.action]}
                        </p>
                        <time className="text-[11px] tabular-nums text-slate-500">
                          {formatDateTime(log.occurredAt)}
                        </time>
                      </div>
                      <p className="text-xs text-slate-500">操作人：{log.actor}</p>
                      {log.comment && <p className="mt-1 text-xs text-slate-600">備註：{log.comment}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* 操作區 */}
            <div className="border-t border-slate-200/70 bg-white/80 px-6 py-4">
              {decidable ? (
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    variant="sage"
                    className="h-10 rounded-xl"
                    disabled={busy}
                    onClick={() => onDecide("approve")}
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    通過（推入下一關）
                  </Button>
                  <Button
                    variant="coral"
                    className="h-10 rounded-xl"
                    disabled={busy}
                    onClick={() => onDecide("reject")}
                  >
                    <XCircle className="h-4 w-4" />
                    駁回
                  </Button>
                </div>
              ) : (
                <p className="text-center text-sm text-slate-500">
                  {application.status === "已通過"
                    ? "此單據已完成用印並結案。"
                    : application.status === "已駁回"
                      ? "此單據已駁回，流程已結束。"
                      : "目前節點不可審批。"}
                </p>
              )}
              {decidable && (
                <p className="mt-2 text-center text-[11px] text-slate-500">
                  目前環節：{NODE_LABELS[currentNode]}
                  {currentNode === "admin" ? "（通過後即完成用印）" : "（通過後推入行政審核）"}
                </p>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
