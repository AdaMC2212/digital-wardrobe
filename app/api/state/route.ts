import { owner } from "@/lib/auth";
import { applyChange, hasDatabase, readFeedback } from "@/lib/store";
import { parseChange } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!hasDatabase) return Response.json({ database: false });
  try {
    return Response.json({ database: true, owner: await owner(), ...(await readFeedback()) });
  } catch (error) {
    console.error("Could not read feedback", error);
    return Response.json({ error: "The database didn’t respond." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!(await owner())) return Response.json({error:"Owner only"}, {status:403});
  if (!hasDatabase) return Response.json({ error: "No database is connected." }, { status: 503 });
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json({ error: "Send JSON." }, { status: 415 });
  }
  const change = parseChange(await request.json().catch(() => null));
  if (!change) return Response.json({ error: "That change isn’t valid." }, { status: 400 });
  try {
    await applyChange(change);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Could not save feedback", error);
    return Response.json({ error: "The database didn’t respond." }, { status: 503 });
  }
}
