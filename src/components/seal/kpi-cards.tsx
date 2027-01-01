import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, CheckCircle2, Clock, FileText, XCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { KpiSummary } from "@/lib/seal-metrics";
import { formatPercent } from "@/components/seal/seal-shared";

interface KpiCardsProps {
  kpi: KpiSummary;
}

function Trend({ value }: { value: number | null }) {
  if (value === null) return <span className="text-slate-500">上月無資料</span>;
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={up ? "inline-flex items-center gap-0.5 text-[#4B6B50]" : "inline-flex items-center gap-0.5 text-[#A4514A]"}>
      <Icon className="h-3.5 w-3.5" />
      較上月 {up ? "+" : ""}
      {value.toFixed(1)}%
    </span>
  );
}

function IconBubble({ tone, children }: { tone: string; children: ReactNode }) {
  return <div className={`grid h-11 w-11 place-items-center rounded-2xl ${tone}`}>{children}</div>;
}

export function KpiCards({ kpi }: KpiCardsProps) {
  const items = [
    {
      label: "本月用印申請",
      value: kpi.total,
      unit: "件",
      footer: <Trend value={kpi.momRate} />,
      icon: (
        <IconBubble tone="bg-[#E1EAF2] text-[#4F6F8A]">
          <FileText className="h-5 w-5" />
        </IconBubble>
      ),
    },
    {
      label: "已審批",
      value: kpi.approved,
      unit: "件",
      footer: <span className="text-slate-600">佔比 {formatPercent(kpi.approvedRate)}</span>,
      icon: (
        <IconBubble tone="bg-[#E3EDE4] text-[#4B6B50]">
          <CheckCircle2 className="h-5 w-5" />
        </IconBubble>
      ),
    },
    {
      label: "審批中",
      value: kpi.pending,
      unit: "件",
      footer: <span className="text-slate-600">佔比 {formatPercent(kpi.pendingRate)}</span>,
      icon: (
        <IconBubble tone="bg-[#E4E9EE] text-[#4A5F72]">
          <Clock className="h-5 w-5" />
        </IconBubble>
      ),
    },
    {
      label: "已駁回",
      value: kpi.rejected,
      unit: "件",
      footer: <span className="text-slate-600">佔比 {formatPercent(kpi.rejectedRate)}</span>,
      icon: (
        <IconBubble tone="bg-[#F6DEDB] text-[#A4514A]">
          <XCircle className="h-5 w-5" />
        </IconBubble>
      ),
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} className="flex items-center justify-between p-5">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-600">{item.label}</p>
            <p className="mt-1.5 flex items-baseline gap-1">
              <span className="text-3xl font-semibold tabular-nums text-slate-900">{item.value}</span>
              <span className="text-sm text-slate-500">{item.unit}</span>
            </p>
            <p className="mt-1.5 text-xs">{item.footer}</p>
          </div>
          {item.icon}
        </Card>
      ))}
    </div>
  );
}
