import type { Department, SealDecision, SealState, SealType } from "@/types/seal";

/** 前端呼叫 API 的封裝；所有寫入操作皆回傳最新完整狀態 */
async function request(url: string, init?: RequestInit): Promise<SealState> {
  const res = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
  });
  const data = (await res.json().catch(() => ({}))) as SealState & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "請求失敗，請稍後再試");
  return data;
}

export const fetchSealState = () => request("/api/seal/state");

export const createSealApplication = (input: {
  applicantName: string;
  department: Department;
  sealType: SealType;
  reason: string;
}) => request("/api/seal/applications", { method: "POST", body: JSON.stringify(input) });

export const decideSealApplication = (id: number, decision: SealDecision) =>
  request(`/api/seal/applications/${id}/decision`, {
    method: "POST",
    body: JSON.stringify({ decision }),
  });

export const createTodoItem = (title: string, dueDate: string) =>
  request("/api/seal/todos", { method: "POST", body: JSON.stringify({ title, dueDate }) });

export const setTodoItemDone = (id: number, done: boolean) =>
  request(`/api/seal/todos/${id}`, { method: "PATCH", body: JSON.stringify({ done }) });
