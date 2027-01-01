import { asc, count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { adminTodos, approvalLogs, sealApplications } from "@/db/schema";
import { buildSeedRecords, buildSeedTodos } from "@/lib/mock-seal-data";
import { SealError, sealErrorResponse, type NewApplicationInput } from "@/lib/seal-errors";
import {
  memoryApplyDecision,
  memoryCreateApplication,
  memoryCreateTodo,
  memoryEnsureSeeded,
  memoryLoadState,
  memorySetTodoDone,
} from "@/lib/seal-memory-store";
import {
  getSubmissionResult,
  getTransition,
  resolveCurrentNode,
} from "@/lib/seal-state-machine";
import {
  DEPARTMENTS,
  SEAL_TYPES,
  type ApprovalAction,
  type ApprovalLog,
  type ApprovalNode,
  type ApprovalStatus,
  type Department,
  type SealApplication,
  type SealDecision,
  type SealState,
  type SealType,
  type TodoItem,
} from "@/types/seal";

export { SealError, sealErrorResponse, type NewApplicationInput };

type Database = NonNullable<typeof db>;

/* ───────────── 資料庫容錯：連線失敗時降級至內建資料 ───────────── */

const DB_COOLDOWN_MS = 60_000;
let dbDisabledUntil = 0;

const PG_UNAVAILABLE_CODES = new Set([
  "08000", "08001", "08003", "08004", "08006", "080P0",
  "28P01", "3D000", "53300", "57P01", "57P02", "57P03",
  "42P01", "42703",
  "ECONNREFUSED", "ETIMEDOUT", "ENOTFOUND", "EAI_AGAIN", "ECONNRESET", "EPIPE",
]);

function isDbUnavailableError(error: unknown): boolean {
  if (error instanceof SealError) return false;
  const err = error as { code?: unknown; message?: unknown } | null;
  if (typeof err?.code === "string" && PG_UNAVAILABLE_CODES.has(err.code)) return true;
  const message = typeof err?.message === "string" ? err.message : String(error ?? "");
  return /timeout|connect|ECONN|getaddrinfo|password authentication failed|does not exist|terminating connection|Connection terminated|server closed the connection|ssl off|no pg_hba\.conf/i.test(
    message,
  );
}

export function isUsingMemoryFallback(): boolean {
  return !db || Date.now() < dbDisabledUntil;
}

/** 優先使用 PostgreSQL；資料庫不可用時自動切到內建容錯資料來源 */
async function withDbFallback<T>(
  dbOp: (database: Database) => Promise<T>,
  memoryOp: () => T,
): Promise<T> {
  if (!db || Date.now() < dbDisabledUntil) return memoryOp();
  try {
    return await dbOp(db);
  } catch (error) {
    if (error instanceof SealError) throw error;
    if (!isDbUnavailableError(error)) throw error;
    dbDisabledUntil = Date.now() + DB_COOLDOWN_MS;
    console.warn(
      "[seal] PostgreSQL 暫時不可用，已自動切換至內建容錯資料來源：",
      error instanceof Error ? error.message : error,
    );
    return memoryOp();
  }
}

/* ───────────── 錯誤與輸入驗證 ───────────── */

export function parseNewApplication(body: unknown): NewApplicationInput {
  const b = (body ?? {}) as Record<string, unknown>;
  const applicantName = typeof b.applicantName === "string" ? b.applicantName.trim() : "";
  const reason = typeof b.reason === "string" ? b.reason.trim() : "";
  const department = b.department as Department;
  const sealType = b.sealType as SealType;

  if (!applicantName) throw new SealError("請填寫申請人", 400);
  if (!(DEPARTMENTS as readonly string[]).includes(department)) throw new SealError("部門不正確", 400);
  if (!(SEAL_TYPES as readonly string[]).includes(sealType)) throw new SealError("印章類型不正確", 400);
  if (!reason) throw new SealError("請填寫申請事由", 400);

  return { applicantName, department, sealType, reason };
}

export function parseDecision(body: unknown): SealDecision {
  const decision = (body as { decision?: unknown } | null)?.decision;
  if (decision !== "approve" && decision !== "reject") {
    throw new SealError("審批操作不正確", 400);
  }
  return decision;
}

/* ───────────── 列映射 ───────────── */

type AppRow = typeof sealApplications.$inferSelect;
type LogRow = typeof approvalLogs.$inferSelect;
type TodoRow = typeof adminTodos.$inferSelect;

function mapApp(row: AppRow): SealApplication {
  return {
    id: row.id,
    applicantName: row.applicantName,
    department: row.department as Department,
    sealType: row.sealType as SealType,
    reason: row.reason,
    status: row.status as ApprovalStatus,
    appliedAt: row.appliedAt.toISOString(),
  };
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

function mapTodo(row: TodoRow): TodoItem {
  return { id: row.id, title: row.title, done: row.done, dueDate: row.dueDate };
}

/* ───────────── 讀取 ───────────── */

async function loadStateFromDb(database: Database): Promise<SealState> {
  const [apps, logs, todos] = await Promise.all([
    database
      .select()
      .from(sealApplications)
      .orderBy(desc(sealApplications.appliedAt), desc(sealApplications.id)),
    database
      .select()
      .from(approvalLogs)
      .orderBy(asc(approvalLogs.occurredAt), asc(approvalLogs.id)),
    database
      .select()
      .from(adminTodos)
      .orderBy(asc(adminTodos.done), asc(adminTodos.dueDate), asc(adminTodos.id)),
  ]);

  return {
    applications: apps.map(mapApp),
    logs: logs.map(mapLog),
    todos: todos.map(mapTodo),
  };
}

/** 若資料表為空則寫入 28 筆種子數據（以 advisory lock 避免並發重複寫入） */
export async function ensureSeeded(): Promise<void> {
  await withDbFallback(
    async (database) => {
      await database.transaction(async (tx) => {
        await tx.execute(sql`select pg_advisory_xact_lock(424242)`);
        const [{ value }] = await tx.select({ value: count() }).from(sealApplications);
        if (Number(value) > 0) return;

        const now = new Date();
        for (const rec of buildSeedRecords(now)) {
          const [app] = await tx
            .insert(sealApplications)
            .values({
              applicantName: rec.applicantName,
              department: rec.department,
              sealType: rec.sealType,
              reason: rec.reason,
              status: rec.status,
              appliedAt: rec.appliedAt,
            })
            .returning({ id: sealApplications.id });

          await tx.insert(approvalLogs).values(
            rec.logs.map((l) => ({
              applicationId: app.id,
              node: l.node,
              action: l.action,
              actor: l.actor,
              comment: l.comment,
              occurredAt: l.occurredAt,
            })),
          );
        }

        await tx.insert(adminTodos).values(buildSeedTodos(now));
      });
    },
    () => {
      memoryEnsureSeeded();
    },
  );
}

export async function loadState(): Promise<SealState> {
  return withDbFallback(loadStateFromDb, memoryLoadState);
}

/* ───────────── 寫入：用印申請 ───────────── */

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

export async function createApplication(input: NewApplicationInput): Promise<SealState> {
  return withDbFallback(
    async (database) => {
      const now = Date.now();
      await database.transaction(async (tx) => {
        const [app] = await tx
          .insert(sealApplications)
          .values({
            applicantName: input.applicantName,
            department: input.department,
            sealType: input.sealType,
            reason: input.reason,
            status: "審批中",
            appliedAt: new Date(now),
          })
          .returning({ id: sealApplications.id });

        const { steps } = getSubmissionResult();
        await tx.insert(approvalLogs).values(
          steps.map((s, i) => ({
            applicationId: app.id,
            node: s.node,
            action: s.action,
            actor: actorForStep(s.action, s.node, input.applicantName),
            comment: commentForStep(s.action),
            occurredAt: new Date(now + i),
          })),
        );
      });
      return loadStateFromDb(database);
    },
    () => memoryCreateApplication(input),
  );
}

/* ───────────── 寫入：審批（通過 / 駁回） ───────────── */

export async function applyDecision(appId: number, decision: SealDecision): Promise<SealState> {
  return withDbFallback(
    async (database) => {
      await database.transaction(async (tx) => {
        const [app] = await tx
          .select()
          .from(sealApplications)
          .where(eq(sealApplications.id, appId))
          .for("update");
        if (!app) throw new SealError("找不到該用印申請", 404);
        if (app.status !== "審批中") throw new SealError("該單據已結案，無法再審批", 409);

        const logRows = await tx
          .select()
          .from(approvalLogs)
          .where(eq(approvalLogs.applicationId, appId));
        const currentNode = resolveCurrentNode(logRows.map(mapLog));

        let transition;
        try {
          transition = getTransition(currentNode, decision);
        } catch (e) {
          throw new SealError(e instanceof Error ? e.message : "審批狀態錯誤", 409);
        }

        const now = Date.now();
        await tx.insert(approvalLogs).values(
          transition.steps.map((s, i) => ({
            applicationId: appId,
            node: s.node,
            action: s.action,
            actor: actorForStep(s.action, s.node),
            comment: commentForStep(s.action),
            occurredAt: new Date(now + i),
          })),
        );

        await tx
          .update(sealApplications)
          .set({ status: transition.status })
          .where(eq(sealApplications.id, appId));
      });
      return loadStateFromDb(database);
    },
    () => memoryApplyDecision(appId, decision),
  );
}

/* ───────────── 寫入：待辦清單 ───────────── */

export async function createTodo(title: string, dueDate: string): Promise<SealState> {
  return withDbFallback(
    async (database) => {
      await database.insert(adminTodos).values({ title, dueDate, done: false });
      return loadStateFromDb(database);
    },
    () => memoryCreateTodo(title, dueDate),
  );
}

export async function setTodoDone(id: number, done: boolean): Promise<SealState> {
  return withDbFallback(
    async (database) => {
      const rows = await database
        .update(adminTodos)
        .set({ done })
        .where(eq(adminTodos.id, id))
        .returning({ id: adminTodos.id });
      if (rows.length === 0) throw new SealError("找不到該待辦事項", 404);
      return loadStateFromDb(database);
    },
    () => memorySetTodoDone(id, done),
  );
}

/** 供 UI 使用的紀錄推導（避免前端重複實作） */
export { resolveCurrentNode };
