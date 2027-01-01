import {
  SEAL_TYPES,
  type ApprovalAction,
  type ApprovalNode,
  type ApprovalStatus,
  type Department,
  type SealType,
} from "@/types/seal";
import {
  getSubmissionResult,
  getTransition,
  type Decision,
  type TransitionStep,
} from "@/lib/seal-state-machine";
import { addDays } from "@/lib/seal-metrics";

/**
 * 28 筆一致的種子數據。
 * 所有單據皆透過審批狀態機（getTransition）產生流轉紀錄，
 * 因此狀態、紀錄與漏斗統計天生一致。
 *
 * 時間分布：本月 12 筆、上月 6 筆、前四個月各 2~4 筆（共 28 筆）。
 */

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

type Outcome =
  | "approved"
  | "rejected-dept"
  | "rejected-admin"
  | "pending-dept"
  | "pending-admin";

interface SeedSpec {
  applicant: string;
  department: Department;
  sealType: SealType;
  reason: string;
  /** 0 = 本月，1 = 上月 ... */
  monthsAgo: number;
  day: number;
  outcome: Outcome;
  /** 待處理單據：距離最後一次流轉已停留的天數（非本月資料使用） */
  dwellDays?: number;
}

const DECISIONS: Record<Outcome, Decision[]> = {
  approved: ["approve", "approve"],
  "rejected-dept": ["reject"],
  "rejected-admin": ["approve", "reject"],
  "pending-dept": [],
  "pending-admin": ["approve"],
};

const SEED_SPECS: SeedSpec[] = [
  // —— 本月（12 筆，日期皆落在本月內、不晚於目前時間）——
  { applicant: "王小明", department: "綜合部", sealType: "合同專用章", reason: "供應商合作框架協議用印", monthsAgo: 0, day: 1, outcome: "approved" },
  { applicant: "李雅婷", department: "市場部", sealType: "公章", reason: "春季展會參展合約用印", monthsAgo: 0, day: 1, outcome: "approved" },
  { applicant: "陳志豪", department: "產品部", sealType: "合同專用章", reason: "SaaS 服務條款補充協議", monthsAgo: 0, day: 1, outcome: "pending-dept" },
  { applicant: "林佳穎", department: "財務部", sealType: "財務專用章", reason: "三月份付款申請單用印", monthsAgo: 0, day: 1, outcome: "approved" },
  { applicant: "張博文", department: "人事部", sealType: "公章", reason: "新進員工聘用合同用印", monthsAgo: 0, day: 1, outcome: "rejected-dept" },
  { applicant: "黃怡君", department: "綜合部", sealType: "發票專用章", reason: "辦公室租賃發票蓋章", monthsAgo: 0, day: 1, outcome: "pending-admin" },
  { applicant: "吳承恩", department: "市場部", sealType: "法定代表人章", reason: "廣告代理商簽約", monthsAgo: 0, day: 1, outcome: "approved" },
  { applicant: "許婉寧", department: "產品部", sealType: "合同專用章", reason: "技術外包合同", monthsAgo: 0, day: 1, outcome: "pending-admin" },
  { applicant: "蔡明哲", department: "財務部", sealType: "財務專用章", reason: "年度預算文件", monthsAgo: 0, day: 1, outcome: "rejected-admin" },
  { applicant: "鄭之涵", department: "其他", sealType: "公章", reason: "社保開戶證明", monthsAgo: 0, day: 1, outcome: "pending-dept" },
  { applicant: "劉嘉豪", department: "綜合部", sealType: "公章", reason: "政府申報材料", monthsAgo: 0, day: 1, outcome: "approved" },
  { applicant: "周芷若", department: "市場部", sealType: "合同專用章", reason: "經銷商授權書", monthsAgo: 0, day: 1, outcome: "approved" },

  // —— 上月（6 筆）——
  { applicant: "楊其樂", department: "產品部", sealType: "合同專用章", reason: "雲端採購服務合同", monthsAgo: 1, day: 26, outcome: "approved" },
  { applicant: "趙雨桐", department: "財務部", sealType: "財務專用章", reason: "供應商對帳單用印", monthsAgo: 1, day: 18, outcome: "approved" },
  { applicant: "孫建國", department: "綜合部", sealType: "公章", reason: "設備採購驗收單", monthsAgo: 1, day: 12, outcome: "rejected-admin" },
  { applicant: "許志遠", department: "人事部", sealType: "公章", reason: "勞動合同續約", monthsAgo: 1, day: 10, outcome: "pending-admin", dwellDays: 9 },
  { applicant: "唐俊傑", department: "市場部", sealType: "法定代表人章", reason: "海外分銷協議", monthsAgo: 1, day: 15, outcome: "pending-dept", dwellDays: 5 },
  { applicant: "洪曉蕾", department: "產品部", sealType: "合同專用章", reason: "UI 設計外包合同", monthsAgo: 1, day: 22, outcome: "pending-dept", dwellDays: 4.2 },

  // —— 前幾個月（16 筆）——
  { applicant: "何俊宏", department: "綜合部", sealType: "合同專用章", reason: "辦公樓物業合同", monthsAgo: 2, day: 20, outcome: "approved" },
  { applicant: "顧佳欣", department: "財務部", sealType: "發票專用章", reason: "進項發票核銷章", monthsAgo: 2, day: 8, outcome: "approved" },
  { applicant: "丁國華", department: "人事部", sealType: "公章", reason: "培訓機構合作協議", monthsAgo: 2, day: 14, outcome: "rejected-dept" },
  { applicant: "韓立偉", department: "市場部", sealType: "公章", reason: "市場調研報告備案", monthsAgo: 2, day: 20, outcome: "pending-admin", dwellDays: 14 },
  { applicant: "方思遠", department: "產品部", sealType: "合同專用章", reason: "研發外包合同", monthsAgo: 3, day: 10, outcome: "approved" },
  { applicant: "余文慧", department: "綜合部", sealType: "財務專用章", reason: "年度稅務申報", monthsAgo: 3, day: 22, outcome: "approved" },
  { applicant: "石俊熙", department: "財務部", sealType: "財務專用章", reason: "銀行授信文件", monthsAgo: 4, day: 5, outcome: "approved" },
  { applicant: "陶麗娜", department: "市場部", sealType: "合同專用章", reason: "線上推廣合同", monthsAgo: 4, day: 17, outcome: "rejected-admin" },
  { applicant: "鍾明", department: "人事部", sealType: "公章", reason: "員工保險開戶", monthsAgo: 5, day: 3, outcome: "approved" },
  { applicant: "程曉峰", department: "其他", sealType: "發票專用章", reason: "活動場地費發票", monthsAgo: 5, day: 20, outcome: "approved" },
];

/** 種子單據總數（應為 28） */
export const SEED_APPLICATION_COUNT = SEED_SPECS.length;

function resolveSubmitMs(spec: SeedSpec, idx: number, now: Date): number {
  if (spec.monthsAgo === 0) {
    // 本月資料：從月初開始依序排列，且不晚於目前時間
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0).getTime();
    return Math.min(monthStart + idx * 20 * MINUTE_MS, now.getTime());
  }
  return new Date(
    now.getFullYear(),
    now.getMonth() - spec.monthsAgo,
    spec.day,
    9,
    30,
  ).getTime();
}

function actorOf(step: TransitionStep, spec: SeedSpec): string {
  if (step.action === "enter") return "系統流轉";
  switch (step.node) {
    case "submit":
      return spec.applicant;
    case "dept":
      return `${spec.department}主管`;
    case "admin":
      return "行政主管 周文";
    case "seal":
      return "用印管理員 陳佩珊";
  }
}

function commentOf(action: ApprovalAction): string | null {
  switch (action) {
    case "approve":
      return "審核通過，推入下一關";
    case "reject":
      return "資料不齊全，請補件後重新申請";
    case "complete":
      return "已完成用印並歸檔";
    default:
      return null;
  }
}

export interface SeedLog {
  node: ApprovalNode;
  action: ApprovalAction;
  actor: string;
  comment: string | null;
  occurredAt: Date;
}

export interface SeedRecord {
  applicantName: string;
  department: Department;
  sealType: SealType;
  reason: string;
  status: ApprovalStatus;
  appliedAt: Date;
  logs: SeedLog[];
}

/** 依規格產生 28 筆單據與其狀態機紀錄 */
export function buildSeedRecords(now: Date = new Date()): SeedRecord[] {
  const nowMs = now.getTime();

  return SEED_SPECS.map((spec, idx) => {
    const submitMs = resolveSubmitMs(spec, idx, now);
    const stepMs = spec.monthsAgo === 0 ? 30 * MINUTE_MS : 12 * HOUR_MS;

    const steps: TransitionStep[] = [...getSubmissionResult().steps];
    let status: ApprovalStatus = "審批中";
    let node: ApprovalNode = steps[steps.length - 1].node;

    for (const decision of DECISIONS[spec.outcome]) {
      const transition = getTransition(node, decision);
      steps.push(...transition.steps);
      status = transition.status;
      node = transition.steps[transition.steps.length - 1].node;
    }

    const times = steps.map((_, i) => Math.min(submitMs + i * stepMs, nowMs));

    // 待處理單據：最後一次流轉時間 = 現在 - 停留天數（用於逾期判斷）
    if (spec.dwellDays !== undefined && status === "審批中") {
      const last = steps.length - 1;
      const prev = times[last - 1];
      times[last] = Math.max(
        prev + MINUTE_MS,
        Math.min(nowMs - spec.dwellDays * DAY_MS, nowMs),
      );
    }

    return {
      applicantName: spec.applicant,
      department: spec.department,
      sealType: spec.sealType,
      reason: spec.reason,
      status,
      appliedAt: new Date(submitMs),
      logs: steps.map((step, i) => ({
        node: step.node,
        action: step.action,
        actor: actorOf(step, spec),
        comment: commentOf(step.action),
        occurredAt: new Date(times[i]),
      })),
    };
  });
}

const TODO_SEEDS: Array<{ title: string; done: boolean; offsetDays: number }> = [
  { title: "核對本月已通過的合同用印歸檔清單", done: false, offsetDays: 0 },
  { title: "催辦許志遠的勞動合同續約用印（行政審核逾期）", done: false, offsetDays: 0 },
  { title: "更新財務專用章領用登記簿", done: false, offsetDays: 2 },
  { title: "盤點公章保管人員與授權名單", done: false, offsetDays: 6 },
  { title: "提交上月印章使用統計匯報", done: true, offsetDays: -1 },
];

export function buildSeedTodos(now: Date = new Date()) {
  return TODO_SEEDS.map((t) => ({
    title: t.title,
    done: t.done,
    dueDate: addDays(now, t.offsetDays),
  }));
}

/** 供 UI 篩選使用的印章類型（與 SEAL_TYPES 同步） */
export const SEAL_TYPE_OPTIONS: readonly SealType[] = SEAL_TYPES;
