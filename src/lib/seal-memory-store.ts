import { buildSeedRecords, buildSeedTodos } from "@/lib/mock-seal-data";
import { SealError, type NewApplicationInput } from "@/lib/seal-errors";
import {
  getSubmissionResult,
  getTransition,
  resolveCurrentNode,
} from "@/lib/seal-state-machine";
import type {
  ApprovalAction,
  ApprovalLog,
  ApprovalNode,
  Department,
  SealDecision,
  SealState,
  SealType,
  TodoItem,
} from "@/types/seal";

/**
 * 資料庫暫時不可用時的內建容錯資料來源。
 * 與 PostgreSQL 版共用同一份種子數據與審批狀態機，
 * 因此稿件、 funnel、逾期與一致性校驗結果完全一致。
 * 注意：此模式資料只保存在目前伺服器實例的記憶體中，重啟或冷啟動後會重置。
 */

type AppRow = {
  id: number;
  applicantName: string;
  department: string;
  sealType: string;
  reason: string;
  status: string;
  appliedAt: Date;
};

type LogRow = {
  id: number;
  applicationId: number;
  node: string;
  action: string;
  actor: string;
  comment: string | null;
  occurredAt: Date;
};

type TodoRow = {
  id: number;
  title: string;
  done: boolean;
  dueDate: string;
  createdAt: Date;
};

interface MemoryStore {
  apps: AppRow[];
  logs: LogRow[];
  todos: TodoRow[];
  nextAppId: number;
  nextLogId: number;
  nextTodoId: number;
}

const globalForMemory = globalThis as typeof globalThis & {
  __sealMemoryStore?: MemoryStore;
};

function store(): MemoryStore {
  if (!globalForMemory.__sealMemoryStore) {
    globalForMemory.__sealMemoryStore = {
      apps: [],
      logs: [],
      todos: [],
      nextAppId: 1,
      nextLogId: 1,
      nextTodoId: 1,
    };
  }
  return globalForMemory.__sealMemoryStore;
}

function mapLog(row: LogRow): ApprovalLog {
  return {
    id: row.id,
    applicationId: row.applicationId,
    node: row.node as ApprovalNode,
    action: row.action as ApprovalAction,
    actor: row.actor,
    comment: row.comment,
    occurredAt: row.occurredAt.toISOString(),
  };
}

function actorForStep(action: ApprovalAction, node: ApprovalNode, applicant?: string): string {
  if (action === "enter") return "系統流轉";
  if (action === "submit") return applicant ?? "申請人";
  switch (node) {
    case "dept":
      return "部門主管（示範）";
    case "admin":
      return "行政主管（示範）";
    case "seal":
      return "用印管理員（示範）";
    default:
      return "系統";
  }
}

function commentForStep(action: ApprovalAction): string | null {
  switch (action) {
    case "approve":
      return "審核通過，推入下一關";
    case "reject":
      return "駁回申請，請補件後重新提交";
    case "complete":
      return "已完成用印並歸檔";
    default:
      return null;
  }
}

export function memoryEnsureSeeded(): void {
  const s = store();
  if (s.apps.length > 0) return;

  const now = new Date();
  for (const rec of buildSeedRecords(now)) {
    const id = s.nextAppId++;
    s.apps.push({
      id,
      applicantName: rec.applicantName,
      department: rec.department,
      sealType: rec.sealType,
      reason: rec.reason,
      status: rec.status,
      appliedAt: rec.appliedAt,
    });
    for (const l of rec.logs) {
      s.logs.push({
        id: s.nextLogId++,
        applicationId: id,
        node: l.node,
        action: l.action,
        actor: l.actor,
        comment: l.comment,
        occurredAt: l.occurredAt,
      });
    }
  }
  for (const t of buildSeedTodos(now)) {
    s.todos.push({
      id: s.nextTodoId++,
      title: t.title,
      done: t.done,
      dueDate: t.dueDate,
      createdAt: now,
    });
  }
}

export function memoryLoadState(): SealState {
  memoryEnsureSeeded();
  const s = store();
  return {
    applications: [...s.apps]
      .sort((a, b) => b.appliedAt.getTime() - a.appliedAt.getTime() || b.id - a.id)
      .map((a) => ({
        id: a.id,
        applicantName: a.applicantName,
        department: a.department as Department,
        sealType: a.sealType as SealType,
        reason: a.reason,
        status: a.status as SealState["applications"][number]["status"],
        appliedAt: a.appliedAt.toISOString(),
      })),
    logs: [...s.logs]
      .sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime() || a.id - b.id)
      .map(mapLog),
    todos: [...s.todos]
      .sort((a, b) => Number(a.done) - Number(b.done) || a.dueDate.localeCompare(b.dueDate) || a.id - b.id)
      .map((t): TodoItem => ({ id: t.id, title: t.title, done: t.done, dueDate: t.dueDate })),
  };
}

export function memoryCreateApplication(input: NewApplicationInput): SealState {
  memoryEnsureSeeded();
  const s = store();
  const now = Date.now();
  const app: AppRow = {
    id: s.nextAppId++,
    applicantName: input.applicantName,
    department: input.department,
    sealType: input.sealType,
    reason: input.reason,
    status: "審批中",
    appliedAt: new Date(now),
  };
  s.apps.push(app);
  const { steps } = getSubmissionResult();
  steps.forEach((step, i) => {
    s.logs.push({
      id: s.nextLogId++,
      applicationId: app.id,
      node: step.node,
      action: step.action,
      actor: actorForStep(step.action, step.node, input.applicantName),
      comment: commentForStep(step.action),
      occurredAt: new Date(now + i),
    });
  });
  return memoryLoadState();
}

export function memoryApplyDecision(appId: number, decision: SealDecision): SealState {
  memoryEnsureSeeded();
  const s = store();
  const app = s.apps.find((a) => a.id === appId);
  if (!app) throw new SealError("找不到該用印申請", 404);
  if (app.status !== "審批中") throw new SealError("該單據已結案，無法再審批", 409);

  const logRows = s.logs.filter((l) => l.applicationId === appId);
  const currentNode = resolveCurrentNode(logRows.map(mapLog));
  let transition;
  try {
    transition = getTransition(currentNode, decision);
  } catch (e) {
    throw new SealError(e instanceof Error ? e.message : "審批狀態錯誤", 409);
  }

  const now = Date.now();
  transition.steps.forEach((step, i) => {
    s.logs.push({
      id: s.nextLogId++,
      applicationId: appId,
      node: step.node,
      action: step.action,
      actor: actorForStep(step.action, step.node),
      comment: commentForStep(step.action),
      occurredAt: new Date(now + i),
    });
  });
  app.status = transition.status;
  return memoryLoadState();
}

export function memoryCreateTodo(title: string, dueDate: string): SealState {
  memoryEnsureSeeded();
  const s = store();
  s.todos.push({
    id: s.nextTodoId++,
    title,
    done: false,
    dueDate,
    createdAt: new Date(),
  });
  return memoryLoadState();
}

export function memorySetTodoDone(id: number, done: boolean): SealState {
  memoryEnsureSeeded();
  const s = store();
  const todo = s.todos.find((t) => t.id === id);
  if (!todo) throw new SealError("找不到該待辦事項", 404);
  todo.done = done;
  return memoryLoadState();
}
