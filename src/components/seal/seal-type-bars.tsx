import type { Distribution } from "@/lib/seal-metrics";
import { TYPE_COLORS } from "@/components/seal/seal-shared";
import type { SealType } from "@/types/seal";

/** 橫向進度條：長度依件數相對最大值縮放，標籤同時顯示件數與佔比 */
export function SealTypeBars({ dist }: { dist: Distribution<SealType> }) {
  const max = Math.max(1, ...dist.items.map((i) => i.count));

  return (
    <div className="flex flex-col gap-4">
      <ul className="space-y-4">
        {dist.items.map((item) => (
          <li key={item.name}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: TYPE_COLORS[item.name] }} />
                {item.name}
              </span>
              <span className="flex items-baseline gap-2 tabular-nums">
                <span className="font-semibold text-slate-900">{item.count} 件</span>
                <span className="w-14 text-right text-xs text-slate-500">{item.ratio.toFixed(1)}%</span>
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/70">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${(item.count / max) * 100}%`,
                  background: TYPE_COLORS[item.name],
                }}
              />
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between border-t border-slate-200/80 pt-3 text-sm font-semibold text-slate-800">
        <span>加總</span>
        <span className="tabular-nums">{dist.sum} 件</span>
      </div>
    </div>
  );
}
