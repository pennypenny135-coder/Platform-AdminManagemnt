import { Badge } from "@/components/ui/badge";
import type { ApprovalStatus, Department, SealType } from "@/types/seal";

/** 淡雅低飽和度莫蘭迪色盤 */
export const PALETTE = {
  blue: "#6B8BA4", // 霧藍
  orange: "#D9956B", // 淺陶橙
  sage: "#8FA98B", // 鼠尾草綠
  yellow: "#E3C76F", // 淡鵝黃
  coral: "#D9817A", // 珊瑚紅
  mauve: "#A99BB5", // 灰紫
  gray: "#B7BEC6", // 霧灰
} as const;

export const DEPT_COLORS: Record<Department, string> = {
  綜合部: PALETTE.blue,
  市場部: PALETTE.orange,
  產品部: PALETTE.sage,
  財務部: PALETTE.yellow,
  人事部: PALETTE.mauve,
  其他: PALETTE.gray,
};

export const TYPE_COLORS: Record<SealType, string> = {
  合同專用章: PALETTE.blue,
  公章: PALETTE.orange,
  財務專用章: PALETTE.sage,
  發票專用章: PALETTE.yellow,
  法定代表人章: PALETTE.mauve,
};

export function StatusBadge({ status }: { status: ApprovalStatus }) {
  const tone = status === "已通過" ? "sage" : status === "已駁回" ? "coral" : "blue";
  return <Badge tone={tone}>{status}</Badge>;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** 2027/01/01 */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
}

/** 2027/01/01 08:13 */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${formatDate(iso)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 9 天 4 小時 */
export function formatWaiting(days: number): string {
  const whole = Math.floor(days);
  const hours = Math.floor((days - whole) * 24);
  return `${whole} 天 ${hours} 小時`;
}

/** 以 YYYY-MM-DD 格式化為 M/D */
export function formatShortDateKey(key: string): string {
  const [, m, d] = key.split("-");
  return `${Number(m)}/${Number(d)}`;
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}
