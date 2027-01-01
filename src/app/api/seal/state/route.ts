import { ensureSeeded, loadState, sealErrorResponse } from "@/lib/seal-repository";

export const dynamic = "force-dynamic";

/** GET：取得用印管理全部狀態（首次呼叫會寫入種子數據） */
export async function GET() {
  try {
    await ensureSeeded();
    return Response.json(await loadState());
  } catch (error) {
    return sealErrorResponse(error);
  }
}
