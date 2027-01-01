import type { FunnelStage } from "@/lib/seal-metrics";
import { formatPercent } from "@/components/seal/seal-shared";

/** 四層審批漏斗：寬度依人數等比縮放（最小寬度保留文字可讀性） */
const LAYER_COLORS = ["#7D97AB", "#6282A0", "#4F6F8A", "#6E8F74"];

export function ApprovalFunnel({ stages }: { stages: FunnelStage[] }) {
  const base = stages[0]?.count ?? 0;

  return (
    <div className="flex flex-col gap-2.5">
      {stages.map((stage, i) => {
        const width = base === 0 ? 100 : Math.max(36, (stage.count / base) * 100);
        return (
          <div key={stage.key} className="flex flex-col items-center">
            <div
              className="flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-white shadow-sm transition-all duration-500"
              style={{ width: `${width}%`, background: LAYER_COLORS[i] }}
            >
              <span className="truncate text-xs font-semibold sm:text-sm">{stage.label}</span>
              <span className="text-sm font-bold tabular-nums sm:text-base">{stage.count} 件</span>
            </div>
            <p className="mt-1 text-center text-[11px] text-slate-500">
              {i === 0
                ? "起點（100%）"
                : `較上一階段 ${formatPercent(stage.rateFromPrev ?? 0)} ・ 整體 ${formatPercent(stage.rateFromStart)}`}
            </p>
          </div>
        );
      })}
    </div>
  );
}
