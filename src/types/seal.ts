/** 用印管理 — 共用型別與常數（前端與後端共用） */

export const SEAL_TYPES = [
  "合同專用章",
  "公章",
  "財務專用章",
  "發票專用章",
  "法定代表人章",
] as const;
export type SealType = (typeof SEAL_TYPES)[number];

export const DEPARTMENTS = [
  "綜合部",
  "市場部",
  "產品部",
  "財務部",
  "人事部",
  "其他",
] as const;
export type Department = (typeof DEPARTMENTS)[number];

/** 單據對外顯示的審批狀態 */
export const APPROVAL_STATUSES = ["審批中", "已通過", "已駁回"] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

/** 審批流程節點（狀態機的節點，對應漏斗四個階段） */
export const APPROVAL_NODES = ["submit", "dept", "admin", "seal"] as const;
export type ApprovalNode = (typeof APPROVAL_NODES)[number];

export const NODE_LABELS: Record<ApprovalNode, string> = {
  submit: "提交申請",
  dept: "部門審核",
  admin: "行政審核",
  seal: "完成用印",
};

/** 狀態機事件類型 */
export const APPROVAL_ACTIONS = [
  "submit",
  "enter",
  "approve",
  "reject",
  "complete",
] as const;
export type ApprovalAction = (typeof APPROVAL_ACTIONS)[number];

export const ACTION_LABELS: Record<ApprovalAction, string> = {
  submit: "提交申請",
  enter: "進入環節",
  approve: "通過",
  reject: "駁回",
  complete: "完成用印",
};

export interface SealApplication {
  id: number;
  applicantName: string;
  department: Department;
  sealType: SealType;
  reason: string;
  status: ApprovalStatus;
  /** ISO 8601 時間字串 */
  appliedAt: string;
}

/** 審批狀態機紀錄（漏斗與逾期判斷的唯一資料來源） */
export interface ApprovalLog {
  id: number;
  applicationId: number;
  node: ApprovalNode;
  action: ApprovalAction;
  actor: string;
  comment: string | null;
  /** ISO 8601 時間字串 */
  occurredAt: string;
}

export interface TodoItem {
  id: number;
  title: string;
  done: boolean;
  /** YYYY-MM-DD */
  dueDate: string;
}

export interface SealState {
  applications: SealApplication[];
  logs: ApprovalLog[];
  todos: TodoItem[];
}

/** 審批操作（由詳情抽屜觸發） */
export type SealDecision = "approve" | "reject";
