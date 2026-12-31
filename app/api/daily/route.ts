import { matches } from "@/lib/auth";
import { db, hasDatabase } from "@/lib/store";
import { contexts, malaysia, stylists } from "@/lib/daily";
import { getItem, pieceIds, SLOTS } from "@/lib/closet";
import { parsePieces } from "@/lib/validate";

export const dynamic = "force-dynamic";
export async function GET() {
  if (!hasDatabase) return Response.json([], { status: 503 });
  const pool = await db();
  const result = await pool.query("select look from daily order by day desc, stylist desc");
  return Response.json(result.rows.map((r) => r.look));
}

const allowed = {
  top: ["top", "tshirt"],
  bottom: ["pants"],
  under: ["top", "tshirt"],
  over: ["layer", "top"],
  beside: ["layer", "top"],
  accessory: ["accessory"],
  shoes: ["shoes"],
};
export async function POST(req: Request) {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ") || !matches(auth.slice(7), "publisher"))
    return new Response(null, { status: 403 });
  const { day, stylist, pieces: raw, why, tip, context, weather } = (await req.json().catch(() => null)) ?? {};
  const pieces = parsePieces(raw);
  if (
    !hasDatabase ||
    day !== malaysia() ||
    !stylists.includes(stylist) ||
    !pieces ||
    SLOTS.some((s) => pieces[s] && !allowed[s].includes(getItem(pieces[s])?.type ?? "")) ||
    new Set(pieceIds(pieces)).size !== pieceIds(pieces).length ||
    !Array.isArray(context) ||
    context.length > 4 ||
    !context.every((x) => contexts.includes(x)) ||
    typeof weather !== "string" ||
    !/^(Weather unavailable|-?\d{1,2}–-?\d{1,2}°C · \d{1,3}% rain)$/.test(weather) ||
    ![why, tip].every((x) => typeof x === "string" && x.trim() && x.length <= 240 && !/@|https?:|\d{2}:\d{2}/i.test(x))
  )
    return new Response(null, { status: 400 });
  const look = { id: "daily-" + day + "-" + stylist, day, stylist, pieces, why, tip, context, weather };
  const pool = await db();
  const result = await pool.query("insert into daily(day,stylist,look,pairing) values ($1,$2,$3,$4) on conflict do nothing", [
    day,
    stylist,
    JSON.stringify(look),
    pieces.top + "-" + pieces.bottom,
  ]);
  return Response.json({ added: !!result.rowCount }, { status: result.rowCount ? 201 : 409 });
}
