import {
  createApplication,
  parseNewApplication,
  sealErrorResponse,
} from "@/lib/seal-repository";

export const dynamic = "force-dynamic";

/** POST：新建用印申請（建立後自動進入部門審核） */
export async function POST(request: Request) {
  try {
    const input = parseNewApplication(await request.json().catch(() => null));
    return Response.json(await createApplication(input), { status: 201 });
  } catch (error) {
    return sealErrorResponse(error);
  }
}
