import { Pool } from "pg";
import type { Pieces, StyleId } from "./closet";

export type Verdict = "like" | "pass";
export type Wear = { outfitId: string; wornOn: string };
export type SavedOutfit = { id: string; name: string; style: StyleId | null; pieces: Pieces };
export type Feedback = { verdicts: Record<string, Verdict>; wears: Wear[]; saved: SavedOutfit[] };

export type Change =
  | { action: "verdict"; outfitId: string; verdict: Verdict | null }
  | { action: "wear"; outfitId: string; wornOn: string; worn: boolean }
  | { action: "save"; outfit: SavedOutfit }
  | { action: "remove"; outfitId: string };

export const MAX_SAVED = 300;

const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
export const hasDatabase = Boolean(url);

const globals = globalThis as { closetPool?: Pool; closetReady?: Promise<unknown> };

export async function db() {
  const pool = (globals.closetPool ??= new Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000 }));
  globals.closetReady ??= pool
    .query(`
      create table if not exists wardrobe_sessions (token_hash text primary key, expires timestamptz not null);
      create table if not exists daily (day date not null, stylist text not null, look jsonb not null, primary key(day, stylist), pairing text not null, unique(day, pairing));
      create table if not exists verdicts (outfit_id text primary key, verdict text not null, updated_at timestamptz not null default now());
      create table if not exists wears (outfit_id text not null, worn_on date not null, primary key (outfit_id, worn_on));
      create table if not exists saved_outfits (id text primary key, name text not null, style text, pieces jsonb not null, created_at timestamptz not null default now());
    `)
    .catch((error) => {
      globals.closetReady = undefined;
      throw error;
    });
  await globals.closetReady;
  return pool;
}

export async function readFeedback(): Promise<Feedback> {
  const pool = await db();
  const [verdicts, wears, saved] = await Promise.all([
    pool.query("select outfit_id, verdict from verdicts"),
    pool.query("select outfit_id, to_char(worn_on, 'YYYY-MM-DD') as worn_on from wears order by worn_on desc"),
    pool.query("select id, name, style, pieces from saved_outfits order by created_at desc"),
  ]);
  return {
    verdicts: Object.fromEntries(verdicts.rows.map((row) => [row.outfit_id, row.verdict])),
    wears: wears.rows.map((row) => ({ outfitId: row.outfit_id, wornOn: row.worn_on })),
    saved: saved.rows,
  };
}

export async function applyChange(change: Change) {
  const pool = await db();
  switch (change.action) {
    case "verdict":
      if (change.verdict === null) return pool.query("delete from verdicts where outfit_id = $1", [change.outfitId]);
      return pool.query(
        "insert into verdicts (outfit_id, verdict) values ($1, $2) on conflict (outfit_id) do update set verdict = excluded.verdict, updated_at = now()",
        [change.outfitId, change.verdict],
      );
    case "wear":
      if (!change.worn) return pool.query("delete from wears where outfit_id = $1 and worn_on = $2", [change.outfitId, change.wornOn]);
      return pool.query("insert into wears (outfit_id, worn_on) values ($1, $2) on conflict do nothing", [change.outfitId, change.wornOn]);
    case "save": {
      const { id, name, style, pieces } = change.outfit;
      return pool.query(
        `insert into saved_outfits (id, name, style, pieces)
         select $1, $2, $3, $4 where (select count(*) from saved_outfits) < $5 on conflict (id) do nothing`,
        [id, name, style, JSON.stringify(pieces), MAX_SAVED],
      );
    }
    case "remove":
      await pool.query("delete from verdicts where outfit_id = $1", [change.outfitId]);
      await pool.query("delete from wears where outfit_id = $1", [change.outfitId]);
      return pool.query("delete from saved_outfits where id = $1", [change.outfitId]);
  }
}
