import { createTodo, SealError, sealErrorResponse } from "@/lib/seal-repository";

export const dynamic = "force-dynamic";

/** POST：新增待辦事項 */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      title?: unknown;
      dueDate?: unknown;
    } | null;
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const dueDate = typeof body?.dueDate === "string" ? body.dueDate : "";

    if (!title) throw new SealError("請輸入待辦內容", 400);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) throw new SealError("到期日格式不正確", 400);

    return Response.json(await createTodo(title, dueDate), { status: 201 });
  } catch (error) {
    return sealErrorResponse(error);
  }
}
