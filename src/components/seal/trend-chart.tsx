"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TrendPoint } from "@/lib/seal-metrics";
import { PALETTE } from "@/components/seal/seal-shared";

export function TrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 26, right: 14, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="sealTrendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={PALETTE.blue} stopOpacity={0.32} />
              <stop offset="100%" stopColor={PALETTE.blue} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 12, fill: "#475569" }}
          />
          <YAxis allowDecimals={false} hide domain={[0, (max: number) => Math.max(max + 2, 4)]} />
          <Tooltip
            cursor={{ stroke: "#CBD5E1" }}
            formatter={(value) => [`${value} 件`, "申請件數"]}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #E2E8F0",
              fontSize: 12,
              boxShadow: "0 4px 12px rgba(15,23,42,0.08)",
            }}
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke={PALETTE.blue}
            strokeWidth={2.2}
            fill="url(#sealTrendFill)"
            dot={{ r: 3.5, fill: "#FFFFFF", stroke: PALETTE.blue, strokeWidth: 2 }}
            activeDot={{ r: 5 }}
          >
            <LabelList
              dataKey="count"
              position="top"
              formatter={(v: unknown) => `${v}件`}
              style={{ fontSize: 12, fill: "#1E293B", fontWeight: 600 }}
            />
          </Area>
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
