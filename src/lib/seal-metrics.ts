import {
  APPROVAL_NODES,
  DEPARTMENTS,
  NODE_LABELS,
  SEAL_TYPES,
  type ApprovalLog,
  type ApprovalNode,
  type Department,
  type SealApplication,
  type SealType,
} from "@/types/seal";
import { resolveCurrentNode, sortLogs } from "@/lib/seal-state-machine";

/**
 * 儀表板所有統計的純函式。
 * 所有圖表、KPI、漏斗、分布與逾期清單皆由此計算，確保全站數據一致。
 */

export const DAY_MS = 24 * 60 * 60 * 1000;
export const OVERDUE_THRESHOLD_DAYS = 3;

const pad = (n: number) => String(n).padStart(2, "0");

/** 本地時間 YYYY-MM-DD */
export function toDateKey(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 本地時間 YYYY-MM */
export function toMonthKey(input: Date | string): string {
  return toDateKey(input).slice(0, 7);
}

/** 以 now 為基準位移 n 天，回傳 YYYY-MM-DD */
export function addDays(now: Date, n: number): string {
  return toDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
}

function shiftMonthKey(now: Date, delta: number): string {
  const d = new Date(now.getFullYear(), now.getMonth() + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/** 本月單據（以 now 所在月份為準） */
export function getMonthlyApplications(
  apps: SealApplication[],
  now: Date,
): SealApplication[] {
  const key = toMonthKey(now);
  return apps.filter((a) => toMonthKey(a.appliedAt) === key);
}

/** 依 applicationId 分組流轉紀錄 */
export function groupLogsByApp(logs: ApprovalLog[]): Map<number, ApprovalLog[]> {
  const map = new Map<number, ApprovalLog[]>();
  for (const log of logs) {
    const list = map.get(log.applicationId);
    if (list) list.push(log);
    else map.set(log.applicationId, [log]);
  }
  return map;
}

export function ratio(part: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

/* ───────────── KPI ───────────── */

export interface KpiSummary {
  monthKey: string;
  total: number;
  approved: number;
  pending: number;
  rejected: number;
  approvedRate: number;
  pendingRate: number;
  rejectedRate: number;
  lastMonthTotal: number;
  /** 較上月環比（%）；上月為 0 時為 null */
  momRate: number | null;
}

export function computeKpis(apps: SealApplication[], now: Date): KpiSummary {
  const monthly = getMonthlyApplications(apps, now);
  const approved = monthly.filter((a) => a.status === "已通過").length;
  const pending = monthly.filter((a) => a.status === "審批中").length;
  const rejected = monthly.filter((a) => a.status === "已駁回").length;
  const total = monthly.length;

  const lastKey = shiftMonthKey(now, -1);
  const lastMonthTotal = apps.filter((a) => toMonthKey(a.appliedAt) === lastKey).length;

  return {
    monthKey: toMonthKey(now),
    total,
    approved,
    pending,
    rejected,
    approvedRate: ratio(approved, total),
    pendingRate: ratio(pending, total),
    rejectedRate: ratio(rejected, total),
    lastMonthTotal,
    momRate:
      lastMonthTotal === 0
        ? null
        : Math.round(((total - lastMonthTotal) / lastMonthTotal) * 1000) / 10,
  };
}

/* ───────────── 近 6 個月趨勢 ───────────── */

export interface TrendPoint {
  monthKey: string;
  label: string;
  count: number;
}

export function computeTrend(
  apps: SealApplication[],
  now: Date,
  months = 6,
): TrendPoint[] {
  return Array.from({ length: months }, (_, i) => {
    const offset = i - (months - 1);
    const key = shiftMonthKey(now, offset);
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    return {
      monthKey: key,
      label: `${d.getMonth() + 1}月`,
      count: apps.filter((a) => toMonthKey(a.appliedAt) === key).length,
    };
  });
}

/* ───────────── 審批漏斗 ───────────── */

export const FUNNEL_STAGES: Array<{ key: ApprovalNode; label: string }> = APPROVAL_NODES.map(
  (key) => ({ key, label: NODE_LABELS[key] }),
);

export interface FunnelStage {
  key: ApprovalNode;
  label: string;
  count: number;
  /** 相對上一階段轉化率（%） */
  rateFromPrev: number | null;
  /** 相對第一階段轉化率（%） */
  rateFromStart: number;
}

/** 漏斗人數：由本月單據的狀態機紀錄計算「曾經進入該節點」的單據數 */
export function computeFunnel(
  apps: SealApplication[],
  logs: ApprovalLog[],
  now: Date,
): FunnelStage[] {
  const monthlyIds = new Set(getMonthlyApplications(apps, now).map((a) => a.id));
  const reached = FUNNEL_STAGES.map(
    (stage) =>
      new Set(
        logs
          .filter((l) => monthlyIds.has(l.applicationId) && l.node === stage.key)
          .map((l) => l.applicationId),
      ),
  );
  const base = reached[0]?.size ?? 0;

  return FUNNEL_STAGES.map((stage, i) => {
    const count = reached[i].size;
    return {
      key: stage.key,
      label: stage.label,
      count,
      rateFromPrev: i === 0 ? null : ratio(count, reached[i - 1].size),
      rateFromStart: ratio(count, base),
    };
  });
}

/* ───────────── 本月日曆 ───────────── */

export type CalendarTone = "blue" | "orange" | "green" | "coral";

export const CALENDAR_TONE_LABELS: Record<CalendarTone, string> = {
  blue: "已申請（待部門審核）",
  orange: "審批中（行政審核）",
  green: "已完成（已通過）",
  coral: "已駁回",
};

export interface CalendarDay {
  day: number;
  total: number;
  tones: Record<CalendarTone, number>;
}

export interface CalendarData {
  year: number;
  month: number;
  daysInMonth: number;
  /** 0 = 週日 */
  firstWeekday: number;
  days: CalendarDay[];
}

function toneOf(status: SealApplication["status"], node: ApprovalNode): CalendarTone {
  if (status === "已通過") return "green";
  if (status === "已駁回") return "coral";
  return node === "admin" ? "orange" : "blue";
}

export function computeCalendar(
  apps: SealApplication[],
  logs: ApprovalLog[],
  now: Date,
): CalendarData {
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = new Date(year, month, 1).getDay();
  const logsByApp = groupLogsByApp(logs);

  const days: CalendarDay[] = Array.from({ length: daysInMonth }, (_, i) => ({
    day: i + 1,
    total: 0,
    tones: { blue: 0, orange: 0, green: 0, coral: 0 },
  }));

  for (const app of getMonthlyApplications(apps, now)) {
    const d = new Date(app.appliedAt).getDate();
    const node = resolveCurrentNode(logsByApp.get(app.id) ?? []);
    const tone = toneOf(app.status, node);
    const slot = days[d - 1];
    if (slot) {
      slot.total += 1;
      slot.tones[tone] += 1;
    }
  }

  return { year, month: month + 1, daysInMonth, firstWeekday, days };
}

/* ───────────── 分布（部門 / 印章類型） ───────────── */

export interface DistributionItem<T extends string = string> {
  name: T;
  count: number;
  ratio: number;
}

export interface Distribution<T extends string = string> {
  items: DistributionItem<T>[];
  /** 各項件數加總 */
  sum: number;
  total: number;
}

function distribute<T extends string>(
  monthly: SealApplication[],
  key: (a: SealApplication) => T,
  order: readonly T[],
): Distribution<T> {
  const counts = new Map<T, number>(order.map((n) => [n, 0]));
  for (const app of monthly) {
    const k = key(app);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const total = monthly.length;
  const items = order.map((name) => {
    const count = counts.get(name) ?? 0;
    return { name, count, ratio: ratio(count, total) };
  });
  return { items, sum: items.reduce((s, i) => s + i.count, 0), total };
}

export function computeDepartmentDistribution(
  apps: SealApplication[],
  now: Date,
): Distribution<Department> {
  return distribute(getMonthlyApplications(apps, now), (a) => a.department, DEPARTMENTS);
}

export function computeSealTypeDistribution(
  apps: SealApplication[],
  now: Date,
): Distribution<SealType> {
  return distribute(getMonthlyApplications(apps, now), (a) => a.sealType, SEAL_TYPES);
}

/* ───────────── 逾期待處理 ───────────── */

export interface OverdueItem {
  application: SealApplication;
  currentNode: ApprovalNode;
  /** 進入當前環節的時間（ISO） */
  since: string;
  /** 等待天數（小數，用於判斷與排序） */
  waitingDays: number;
}

/** 篩選「審批中」且「當前環節停留 > 3 天」，依等待天數由大至小排序 */
export function computeOverdue(
  apps: SealApplication[],
  logs: ApprovalLog[],
  now: Date,
  thresholdDays = OVERDUE_THRESHOLD_DAYS,
): OverdueItem[] {
  const logsByApp = groupLogsByApp(logs);
  const items: OverdueItem[] = [];

  for (const app of apps) {
    if (app.status !== "審批中") continue;
    const appLogs = sortLogs(logsByApp.get(app.id) ?? []);
    const last = appLogs[appLogs.length - 1];
    if (!last) continue;
    const waitingDays = (now.getTime() - new Date(last.occurredAt).getTime()) / DAY_MS;
    if (waitingDays > thresholdDays) {
      items.push({
        application: app,
        currentNode: last.node,
        since: last.occurredAt,
        waitingDays,
      });
    }
  }

  return items.sort((a, b) => b.waitingDays - a.waitingDays);
}

/* ───────────── 數據一致性校驗 ───────────── */

export interface ConsistencyCheck {
  label: string;
  expected: number;
  actual: number;
  ok: boolean;
}

export function computeConsistency(
  apps: SealApplication[],
  logs: ApprovalLog[],
  now: Date,
): { checks: ConsistencyCheck[]; allOk: boolean } {
  const kpi = computeKpis(apps, now);
  const dept = computeDepartmentDistribution(apps, now);
  const type = computeSealTypeDistribution(apps, now);
  const funnel = computeFunnel(apps, logs, now);

  const checks: ConsistencyCheck[] = [
    {
      label: "總數 = 已審批 + 審批中 + 已駁回",
      expected: kpi.total,
      actual: kpi.approved + kpi.pending + kpi.rejected,
    },
    { label: "部門分布加總 = 本月總數", expected: kpi.total, actual: dept.sum },
    { label: "印章類型分布加總 = 本月總數", expected: kpi.total, actual: type.sum },
    { label: "漏斗「提交申請」= 本月總數", expected: kpi.total, actual: funnel[0].count },
    { label: "漏斗「完成用印」= 已審批", expected: kpi.approved, actual: funnel[3].count },
  ].map((c) => ({ ...c, ok: c.expected === c.actual }));

  return { checks, allOk: checks.every((c) => c.ok) };
}

export { resolveCurrentNode };
