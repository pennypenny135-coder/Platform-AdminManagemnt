import { ensureSeeded, isUsingMemoryFallback, loadState } from "@/lib/seal-repository";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSeeded();
    const state = await loadState();
    return Response.json({
      ok: true,
      mode: isUsingMemoryFallback() ? "memory-fallback" : "postgres",
      applications: state.applications.length,
      todos: state.todos.length,
    });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
