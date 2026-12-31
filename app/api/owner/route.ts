import { matches, setOwner } from "@/lib/auth";
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 415 });
  const key = await req.json().catch(() => null);
  if (key !== "logout" && !matches(key, "owner")) return new Response(null, { status: 403 });
  await setOwner(key !== "logout");
  return Response.json({ ok: true });
}
