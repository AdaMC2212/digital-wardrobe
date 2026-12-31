// Prints likes, passes, wears and saved outfits, for planning the next batch.
// Needs DATABASE_URL in .env.local.
import fs from "node:fs";
import pg from "pg";

const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
if (!url) {
  console.error("DATABASE_URL is missing. Copy it from Vercel into .env.local first.");
  process.exit(1);
}
const outfits = new Map(JSON.parse(fs.readFileSync(new URL("../closet/outfits.json", import.meta.url), "utf8")).map((o) => [o.id, o]));
const client = new pg.Client({ connectionString: url });
await client.connect();
const verdicts = (await client.query("select outfit_id, verdict from verdicts order by updated_at desc")).rows;
const wears = (await client.query("select outfit_id, to_char(worn_on, 'YYYY-MM-DD') as day from wears order by worn_on desc")).rows;
const saved = (await client.query("select id, name, style, pieces from saved_outfits order by created_at desc")).rows;
await client.end();

const label = (id) => {
  const outfit = outfits.get(id) ?? saved.find((s) => s.id === id);
  return outfit ? `${outfit.title ?? outfit.name} [${outfit.style ?? "no style"}] (${id})` : `${id} (no longer in outfits.json)`;
};
const section = (title, lines) => console.log(`\n${title} (${lines.length})\n${lines.map((l) => `- ${l}`).join("\n") || "- none yet"}`);
section("Liked", verdicts.filter((v) => v.verdict === "like").map((v) => label(v.outfit_id)));
section("Passed", verdicts.filter((v) => v.verdict === "pass").map((v) => label(v.outfit_id)));
section("Worn", wears.map((w) => `${w.day} ${label(w.outfit_id)}`));
section("Built in the app", saved.map((s) => `${s.name} [${s.style ?? "no style"}] ${JSON.stringify(s.pieces)}`));
