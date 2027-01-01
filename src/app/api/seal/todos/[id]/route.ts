import { SealError, sealErrorResponse, setTodoDone } from "@/lib/seal-repository";

export const dynamic = "force-dynamic";

/** PATCH：切換待辦完成狀態 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const todoId = Number(id);
    if (!Number.isInteger(todoId) || todoId <= 0) {
      throw new SealError("待辦編號不正確", 400);
    }
    const body = (await request.json().catch(() => null)) as { done?: unknown } | null;
    if (typeof body?.done !== "boolean") throw new SealError("done 必須為布林值", 400);
    return Response.json(await setTodoDone(todoId, body.done));
  } catch (error) {
    return sealErrorResponse(error);
  }
}
