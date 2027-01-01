import {
  applyDecision,
  parseDecision,
  SealError,
  sealErrorResponse,
} from "@/lib/seal-repository";

export const dynamic = "force-dynamic";

/** POST：審批操作（decision: "approve" 推入下一關 / "reject" 駁回） */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const appId = Number(id);
    if (!Number.isInteger(appId) || appId <= 0) {
      throw new SealError("申請編號不正確", 400);
    }
    const decision = parseDecision(await request.json().catch(() => null));
    return Response.json(await applyDecision(appId, decision));
  } catch (error) {
    return sealErrorResponse(error);
  }
}
