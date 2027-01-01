"use client";

/**
 * 行政管理工作台 — 統一資料層（單一來源 + 本機持久化）
 * ------------------------------------------------------------
 * 用印狀態機資料、其餘七個模組明細與帳戶清單集中於此，
 * 由 localStorage 持久化；支援 JSON 匯出／匯入／一鍵清除／恢復示範資料。
 * 所有統計仍由 src/lib/seal-metrics.ts 與各面板即時計算，維持口徑一致。
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { buildSeedRecords, buildSeedTodos } from "@/lib/mock-seal-data";
import {
  buildDemoAdminTasks,
  buildDemoAssets,
  buildDemoExpenses,
  buildDemoMeetings,
  buildDemoProcurements,
  buildDemoReports,
  type AdminTaskRow,
  type AssetRow,
  type ExpenseRow,
  type MeetingRow,
  type ProcurementRow,
  type ReportRow,
} from "@/lib/admin-module-data";
import { getSubmissionResult, getTransition, resolveCurrentNode } from "@/lib/seal-state-machine";
import type { ApprovalAction, ApprovalLog, ApprovalNode, Department, SealApplication, SealDecision, SealState, SealType, TodoItem } from "@/types/seal";

export const STORAGE_KEY = "admin-workbench-v1";

export interface UserProfile {
  id: string;
  name: string;
  role: string;
  email: string;
  avatar: string;
}

export interface WorkspaceData extends SealState {
  version: 1;
  profile: UserProfile;
  accounts: UserProfile[];
  signedIn: boolean;
  meetings: MeetingRow[];
  adminTasks: AdminTaskRow[];
  assets: AssetRow[];
  procurements: ProcurementRow[];
  expenses: ExpenseRow[];
  reports: ReportRow[];
}

export type CollectionKey = Exclude<
  keyof WorkspaceData,
  "version" | "profile" | "accounts" | "signedIn" | "applications" | "logs" | "todos"
>;
export type RowOf<K extends CollectionKey> = WorkspaceData[K][number];

export const COLLECTION_LABELS: Record<CollectionKey, string> = {
  meetings: "會議安排",
  adminTasks: "行政任務",
  assets: "資產台賬",
  procurements: "採購申請",
  expenses: "費用報銷",
  reports: "報表庫",
};

export const FULL_COLLECTION_LABELS: Record<keyof Omit<WorkspaceData, "version" | "profile" | "accounts" | "signedIn">, string> = {
  ...COLLECTION_LABELS,
  applications: "用印申請",
  logs: "審批紀錄",
  todos: "用印待辦",
};

const DEFAULT_PROFILE: UserProfile = {
  id: "acc-lin",
  name: "林運營",
  role: "行政運營主管",
  email: "lin.admin@admin-hk.example",
  avatar: "林",
};

export const ACCOUNT_PRESETS: UserProfile[] = [
  DEFAULT_PROFILE,
  { id: "acc-chan", name: "陳美玲", role: "活動與採購負責人", email: "chan.proc@admin-hk.example", avatar: "陳" },
  { id: "acc-wong", name: "王曉彤", role: "財務與數據分析師", email: "wong.fin@admin-hk.example", avatar: "王" },
];

export function makeProfile(input: Partial<UserProfile>, fallbackId = ""): UserProfile {
  const name = typeof input.name === "string" && input.name.trim() ? input.name.trim() : "未命名帳戶";
  const id = typeof input.id === "string" && input.id.trim() ? input.id.trim() : fallbackId || `acc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    id,
    name,
    role: typeof input.role === "string" ? input.role.trim() : "",
    email: typeof input.email === "string" ? input.email.trim() : "",
    avatar: typeof input.avatar === "string" && input.avatar.trim() ? input.avatar.trim().slice(0, 2) : name.slice(0, 1),
  };
}

const ROW_KEY: Record<CollectionKey, (row: never) => string> = {
  meetings: (r: MeetingRow) => r.id,
  adminTasks: (r: AdminTaskRow) => r.id,
  assets: (r: AssetRow) => r.id,
  procurements: (r: ProcurementRow) => r.id,
  expenses: (r: ExpenseRow) => r.id,
  reports: (r: ReportRow) => r.id,
};

export function rowKeyOf<K extends CollectionKey>(key: K, row: RowOf<K>): string {
  return (ROW_KEY[key] as (r: RowOf<K>) => string)(row);
}

const COLLECTION_KEYS = Object.keys(COLLECTION_LABELS) as CollectionKey[];

function createDefaultWorkspace(now: Date = new Date()): WorkspaceData {
  const seeds = buildSeedRecords(now);
  const applications: SealApplication[] = [];
  const logs: ApprovalLog[] = [];
  let appId = 1;
  let logId = 1;
  for (const rec of seeds) {
    const id = appId++;
    applications.push({
      id,
      applicantName: rec.applicantName,
      department: rec.department,
      sealType: rec.sealType,
      reason: rec.reason,
      status: rec.status,
      appliedAt: rec.appliedAt.toISOString(),
    });
    for (const l of rec.logs) {
      logs.push({
        id: logId++,
        applicationId: id,
        node: l.node,
        action: l.action,
        actor: l.actor,
        comment: l.comment,
        occurredAt: l.occurredAt.toISOString(),
      });
    }
  }
  const todos: TodoItem[] = buildSeedTodos(now).map((t, i) => ({ id: i + 1, ...t }));
  return {
    version: 1,
    profile: { ...DEFAULT_PROFILE },
    accounts: ACCOUNT_PRESETS.map((a) => ({ ...a })),
    signedIn: true,
    applications,
    logs,
    todos,
    meetings: buildDemoMeetings(now),
    adminTasks: buildDemoAdminTasks(now),
    assets: buildDemoAssets(now),
    procurements: buildDemoProcurements(now),
    expenses: buildDemoExpenses(now),
    reports: buildDemoReports(now),
  };
}

function createEmptyWorkspace(): WorkspaceData {
  return {
    version: 1,
    profile: { ...DEFAULT_PROFILE },
    accounts: [],
    signedIn: false,
    applications: [],
    logs: [],
    todos: [],
    meetings: [],
    adminTasks: [],
    assets: [],
    procurements: [],
    expenses: [],
    reports: [],
  };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function normalizeWorkspace(input: unknown): WorkspaceData | null {
  if (!isRecord(input)) return null;
  if (input.version !== undefined && input.version !== 1) return null;
  const fallback = createDefaultWorkspace();
  const next: WorkspaceData = { ...fallback };

  const rawAccounts = Array.isArray(input.accounts) ? input.accounts.filter(isRecord) : null;
  const accounts = (rawAccounts ?? ACCOUNT_PRESETS).map((a, index) => makeProfile(a, ACCOUNT_PRESETS[index]?.id ?? ""));
  const seen = new Set<string>();
  next.accounts = accounts.map((a) => {
    if (seen.has(a.id)) a = { ...a, id: `${a.id}-${seen.size}` };
    seen.add(a.id);
    return a;
  });
  const p = isRecord(input.profile) ? input.profile : {};
  next.profile = makeProfile(p, next.accounts.find((a) => a.name === p.name)?.id ?? DEFAULT_PROFILE.id);
  next.signedIn = typeof input.signedIn === "boolean" ? input.signedIn : true;
  if (next.signedIn && !next.accounts.some((a) => a.id === next.profile.id)) next.signedIn = false;

  const listKeys = [...COLLECTION_KEYS, "applications", "logs", "todos"] as const;
  for (const key of listKeys) {
    const value = input[key];
    if (value === undefined) continue;
    if (!Array.isArray(value)) return null;
    (next as unknown as Record<string, unknown>)[key] = value.filter(isRecord);
  }
  return next;
}

export function countRows(data: WorkspaceData): number {
  const keys = [...COLLECTION_KEYS, "applications", "logs", "todos"] as const;
  return keys.reduce((sum, key) => sum + data[key].length, 0);
}

function actorForStep(action: ApprovalAction, node: ApprovalNode, applicant?: string): string {
  if (action === "enter") return "系統流轉";
  if (action === "submit") return applicant ?? "申請人";
  switch (node) {
    case "dept": return "部門主管（示範）";
    case "admin": return "行政主管（示範）";
    case "seal": return "用印管理員（示範）";
    default: return "系統";
  }
}

function commentForStep(action: ApprovalAction): string | null {
  switch (action) {
    case "approve": return "審核通過，推入下一關";
    case "reject": return "駁回申請，請補件後重新提交";
    case "complete": return "已完成用印並歸檔";
    default: return null;
  }
}

interface WorkspaceContextValue {
  data: WorkspaceData;
  ready: boolean;
  savedAt: string | null;
  upsert: <K extends CollectionKey>(key: K, row: RowOf<K>) => void;
  remove: <K extends CollectionKey>(key: K, rowKey: string) => void;
  createApplication: (input: { applicantName: string; department: Department; sealType: SealType; reason: string }) => void;
  updateApplication: (app: SealApplication) => void;
  removeApplication: (id: number) => void;
  applyDecision: (id: number, decision: SealDecision) => { ok: boolean; message: string };
  addTodo: (title: string, dueDate: string) => void;
  toggleTodo: (id: number, done: boolean) => void;
  removeTodo: (id: number) => void;
  setProfile: (patch: Partial<UserProfile>) => void;
  selectAccount: (id: string) => void;
  signOut: () => void;
  upsertAccount: (account: UserProfile) => void;
  removeAccount: (id: string) => void;
  replaceAll: (next: WorkspaceData) => void;
  clearAll: () => void;
  resetDemo: () => void;
  exportJson: () => void;
  importJson: (text: string) => { ok: boolean; message: string };
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function nextId<T extends { id: number }>(rows: T[]): number {
  return rows.reduce((max, r) => Math.max(max, r.id), 0) + 1;
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<WorkspaceData>(() => createEmptyWorkspace());
  const [ready, setReady] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = normalizeWorkspace(JSON.parse(raw));
        if (parsed) setData(parsed);
        else setData(createDefaultWorkspace());
      } else {
        setData(createDefaultWorkspace());
      }
    } catch {
      setData(createDefaultWorkspace());
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      setSavedAt(new Date().toISOString());
    } catch {
      setSavedAt(null);
    }
  }, [data, ready]);

  const upsert = useCallback(<K extends CollectionKey>(key: K, row: RowOf<K>) => {
    const id = rowKeyOf(key, row);
    setData((prev) => {
      const list = prev[key] as RowOf<K>[];
      const idx = list.findIndex((item) => rowKeyOf(key, item) === id);
      return { ...prev, [key]: idx >= 0 ? list.map((item, i) => (i === idx ? row : item)) : [row, ...list] };
    });
  }, []);

  const remove = useCallback(<K extends CollectionKey>(key: K, rowKey: string) => {
    setData((prev) => {
      const list = prev[key] as RowOf<K>[];
      return { ...prev, [key]: list.filter((item) => rowKeyOf(key, item) !== rowKey) };
    });
  }, []);

  const createApplication = useCallback((input: { applicantName: string; department: Department; sealType: SealType; reason: string }) => {
    setData((prev) => {
      const now = Date.now();
      const id = nextId(prev.applications);
      const app: SealApplication = { id, ...input, status: "審批中", appliedAt: new Date(now).toISOString() };
      const { steps } = getSubmissionResult();
      const newLogs: ApprovalLog[] = steps.map((step, i) => ({
        id: nextId(prev.logs) + i,
        applicationId: id,
        node: step.node,
        action: step.action,
        actor: actorForStep(step.action, step.node, input.applicantName),
        comment: commentForStep(step.action),
        occurredAt: new Date(now + i).toISOString(),
      }));
      return { ...prev, applications: [app, ...prev.applications], logs: [...prev.logs, ...newLogs] };
    });
  }, []);

  const updateApplication = useCallback((app: SealApplication) => {
    setData((prev) => ({
      ...prev,
      applications: prev.applications.map((a) => (a.id === app.id ? app : a)),
    }));
  }, []);

  const removeApplication = useCallback((id: number) => {
    setData((prev) => ({
      ...prev,
      applications: prev.applications.filter((a) => a.id !== id),
      logs: prev.logs.filter((l) => l.applicationId !== id),
    }));
  }, []);

  const applyDecision = useCallback((id: number, decision: SealDecision): { ok: boolean; message: string } => {
    const app = data.applications.find((a) => a.id === id);
    if (!app) return { ok: false, message: "找不到該用印申請" };
    if (app.status !== "審批中") return { ok: false, message: "該單據已結案，無法再審批" };
    const currentNode = resolveCurrentNode(data.logs.filter((l) => l.applicationId === id));
    let transition;
    try {
      transition = getTransition(currentNode, decision);
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : "審批狀態錯誤" };
    }
    const now = Date.now();
    let logId = nextId(data.logs);
    const newLogs: ApprovalLog[] = transition.steps.map((step) => ({
      id: logId++,
      applicationId: id,
      node: step.node,
      action: step.action,
      actor: actorForStep(step.action, step.node),
      comment: commentForStep(step.action),
      occurredAt: new Date(now).toISOString(),
    }));
    setData((prev) => ({
      ...prev,
      applications: prev.applications.map((a) => (a.id === id ? { ...a, status: transition.status } : a)),
      logs: [...prev.logs, ...newLogs],
    }));
    return { ok: true, message: decision === "approve" ? "審批已通過，單據已推入下一關" : "已駁回該申請" };
  }, [data]);

  const addTodo = useCallback((title: string, dueDate: string) => {
    setData((prev) => ({
      ...prev,
      todos: [...prev.todos, { id: nextId(prev.todos), title, done: false, dueDate }],
    }));
  }, []);

  const toggleTodo = useCallback((id: number, done: boolean) => {
    setData((prev) => ({ ...prev, todos: prev.todos.map((t) => (t.id === id ? { ...t, done } : t)) }));
  }, []);

  const removeTodo = useCallback((id: number) => {
    setData((prev) => ({ ...prev, todos: prev.todos.filter((t) => t.id !== id) }));
  }, []);

  const setProfile = useCallback((patch: Partial<UserProfile>) => {
    setData((prev) => {
      const profile = makeProfile({ ...prev.profile, ...patch }, prev.profile.id);
      return { ...prev, profile, accounts: prev.accounts.map((a) => (a.id === profile.id ? profile : a)) };
    });
  }, []);

  const selectAccount = useCallback((id: string) => {
    setData((prev) => {
      const found = prev.accounts.find((a) => a.id === id);
      return found ? { ...prev, profile: { ...found }, signedIn: true } : prev;
    });
  }, []);

  const signOut = useCallback(() => setData((prev) => ({ ...prev, signedIn: false })), []);

  const upsertAccount = useCallback((account: UserProfile) => {
    const normalized = makeProfile(account, account.id);
    setData((prev) => {
      const idx = prev.accounts.findIndex((a) => a.id === normalized.id);
      const accounts = idx >= 0 ? prev.accounts.map((a, i) => (i === idx ? normalized : a)) : [normalized, ...prev.accounts];
      const profile = prev.signedIn && prev.profile.id === normalized.id ? { ...normalized } : prev.profile;
      return { ...prev, accounts, profile };
    });
  }, []);

  const removeAccount = useCallback((id: string) => {
    setData((prev) => {
      const accounts = prev.accounts.filter((a) => a.id !== id);
      const isCurrent = prev.profile.id === id;
      return { ...prev, accounts, profile: isCurrent ? { ...DEFAULT_PROFILE } : prev.profile, signedIn: isCurrent ? false : prev.signedIn };
    });
  }, []);

  const replaceAll = useCallback((next: WorkspaceData) => setData(next), []);
  const clearAll = useCallback(() => setData(createEmptyWorkspace()), []);
  const resetDemo = useCallback(() => setData(createDefaultWorkspace()), []);

  const exportJson = useCallback(() => {
    const payload = { ...data, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `admin-workbench-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [data]);

  const importJson = useCallback((text: string): { ok: boolean; message: string } => {
    try {
      const parsed = normalizeWorkspace(JSON.parse(text));
      if (!parsed) return { ok: false, message: "檔案格式不符：需為本工作台匯出的 JSON 資料" };
      setData(parsed);
      return { ok: true, message: `已匯入 ${countRows(parsed)} 筆資料，所有模組已同步更新` };
    } catch {
      return { ok: false, message: "無法解析 JSON 檔案，請確認內容完整" };
    }
  }, []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      data, ready, savedAt, upsert, remove, createApplication, updateApplication, removeApplication,
      applyDecision, addTodo, toggleTodo, removeTodo, setProfile, selectAccount, signOut,
      upsertAccount, removeAccount, replaceAll, clearAll, resetDemo, exportJson, importJson,
    }),
    [
      data, ready, savedAt, upsert, remove, createApplication, updateApplication, removeApplication,
      applyDecision, addTodo, toggleTodo, removeTodo, setProfile, selectAccount, signOut,
      upsertAccount, removeAccount, replaceAll, clearAll, resetDemo, exportJson, importJson,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}
