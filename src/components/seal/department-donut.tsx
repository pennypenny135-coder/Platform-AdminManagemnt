"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { Distribution } from "@/lib/seal-metrics";
import { DEPT_COLORS, PALETTE } from "@/components/seal/seal-shared";
import type { Department } from "@/types/seal";

export function DepartmentDonut({ dist }: { dist: Distribution<Department> }) {
  const hasData = dist.total > 0;
  const chartData = hasData
    ? dist.items.filter((i) => i.count > 0).map((i) => ({ name: i.name, value: i.count }))
    : [{ name: "無資料", value: 1 }];

  const colorOf = (name: string) =>
    hasData ? DEPT_COLORS[name as Department] ?? PALETTE.gray : PALETTE.gray;

  return (
    <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-2">
      <div className="relative mx-auto h-[210px] w-[210px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="94%"
              paddingAngle={hasData ? 2 : 0}
              stroke="none"
              startAngle={90}
              endAngle={-270}
            >
              {chartData.map((d) => (
                <Cell key={d.name} fill={colorOf(d.name)} />
              ))}
            </Pie>
            <Tooltip formatter={(value, name) => [`${value} 件`, name]} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-slate-500">本月總件數</span>
          <span className="text-3xl font-semibold tabular-nums text-slate-900">{dist.total}</span>
          <span className="text-[11px] text-slate-400">件</span>
        </div>
      </div>

      <ul className="space-y-2.5">
        {dist.items.map((item) => (
          <li key={item.name} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 text-slate-700">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: DEPT_COLORS[item.name] }} />
              {item.name}
            </span>
            <span className="flex items-baseline gap-2 tabular-nums">
              <span className="font-semibold text-slate-900">{item.count} 件</span>
              <span className="w-14 text-right text-xs text-slate-500">{item.ratio.toFixed(1)}%</span>
            </span>
          </li>
        ))}
        <li className="flex items-center justify-between border-t border-slate-200/80 pt-2.5 text-sm font-semibold text-slate-800">
          <span>加總</span>
          <span className="tabular-nums">{dist.sum} 件</span>
        </li>
      </ul>
    </div>
  );
}
