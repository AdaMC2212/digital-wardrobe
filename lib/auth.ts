import { cookies } from "next/headers";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "./store";

const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export function matches(input: unknown, role: "owner" | "publisher") {
  if (typeof input !== "string" || input.length < 32) return false;
  const key = role === "owner" ? process.env.OWNER_KEY : process.env.PUBLISH_KEY;
  const expected = key && key.length >= 32 ? digest(key) : process.env.WARDROBE_VERIFIERS?.split(":")[role === "owner" ? 0 : 1];
  return !!expected && /^[0-9a-f]{64}$/.test(expected) && timingSafeEqual(Buffer.from(digest(input)), Buffer.from(expected));
}

export async function setOwner(login: boolean) {
  const jar = await cookies();
  const pool = await db();
  const old = jar.get("wardrobe")?.value;
  await pool.query("delete from wardrobe_sessions where expires <= now() or token_hash=$1", [digest(old ?? "")]);
  if (!login) return jar.delete("wardrobe");
  const token = randomBytes(32).toString("hex");
  await pool.query("insert into wardrobe_sessions values ($1, now()+interval '30 days')", [digest(token)]);
  jar.set("wardrobe", token, {
    httpOnly: true, sameSite: "strict", secure: !!process.env.VERCEL, maxAge: 30 * 86400, path: "/",
  });
}

export async function owner() {
  const token = (await cookies()).get("wardrobe")?.value;
  if (!token) return false;
  const pool = await db();
  return (await pool.query("select 1 from wardrobe_sessions where token_hash=$1 and expires>now()", [digest(token)])).rowCount === 1;
}
