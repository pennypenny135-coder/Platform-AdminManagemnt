import {
  NODE_LABELS,
  type ApprovalAction,
  type ApprovalNode,
  type ApprovalStatus,
} from "@/types/seal";

/**
 * 用印審批狀態機（純函式，前後端共用）
 *
 * 流程：提交申請 → 部門審核 → 行政審核 → 完成用印
 * - 部門審核 通過 → 推入行政審核；駁回 → 已駁回
 * - 行政審核 通過 → 完成用印（已通過）；駁回 → 已駁回
 */

export type Decision = "approve" | "reject";

export interface TransitionStep {
  node: ApprovalNode;
  action: ApprovalAction;
}

export interface TransitionResult {
  status: ApprovalStatus;
  steps: TransitionStep[];
}

/** 新單據提交後的初始步驟 */
export function getSubmissionResult(): TransitionResult {
  return {
    status: "審批中",
    steps: [
      { node: "submit", action: "submit" },
      { node: "dept", action: "enter" },
    ],
  };
}

/** 依目前節點與審批決策計算下一步（不可審批的節點會拋出錯誤） */
export function getTransition(
  current: ApprovalNode,
  decision: Decision,
): TransitionResult {
  if (current === "dept") {
    return decision === "approve"
      ? {
          status: "審批中",
          steps: [
            { node: "dept", action: "approve" },
            { node: "admin", action: "enter" },
          ],
        }
      : { status: "已駁回", steps: [{ node: "dept", action: "reject" }] };
  }
  if (current === "admin") {
    return decision === "approve"
      ? {
          status: "已通過",
          steps: [
            { node: "admin", action: "approve" },
            { node: "seal", action: "complete" },
          ],
        }
      : { status: "已駁回", steps: [{ node: "admin", action: "reject" }] };
  }
  throw new Error(`「${NODE_LABELS[current]}」節點不接受審批操作`);
}

/** 依時間與 id 排序紀錄（id 為同時間事件的次序依據） */
export function sortLogs<T extends { id: number; occurredAt: string }>(
  logs: T[],
): T[] {
  return logs
    .slice()
    .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt) || a.id - b.id);
}

/** 由單據的狀態機紀錄推導目前所在節點 */
export function resolveCurrentNode(
  logs: Array<{ id: number; node: ApprovalNode; occurredAt: string }>,
): ApprovalNode {
  if (logs.length === 0) return "submit";
  const sorted = sortLogs(logs);
  return sorted[sorted.length - 1].node;
}

/** 是否可執行審批（通過 / 駁回） */
export function canDecide(status: ApprovalStatus, node: ApprovalNode): boolean {
  return status === "審批中" && (node === "dept" || node === "admin");
}
