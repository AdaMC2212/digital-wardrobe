import { matches } from "@/lib/auth";
import { db } from "@/lib/store";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ") || !matches(auth.slice(7), "publisher"))
    return new Response(null, { status: 403 });
  // A single query gives all four tables one consistent snapshot. Sessions stay on the server.
  const pool = await db();
  const { rows } = await pool.query(`
    select 1 as version,
      coalesce((select json_agg(d order by day, stylist) from daily d),'[]') as daily,
      coalesce((select json_agg(v order by outfit_id) from verdicts v),'[]') as verdicts,
      coalesce((select json_agg(w order by outfit_id, worn_on) from wears w),'[]') as wears,
      coalesce((select json_agg(s order by id) from saved_outfits s),'[]') as saved_outfits
  `);
  return Response.json(rows[0], { headers: { "Cache-Control": "private, no-store" } });
}
