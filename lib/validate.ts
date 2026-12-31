import { getGap, getItem, outfits, SLOTS, STYLES, type Pieces, type StyleId } from "./closet";
import type { Change } from "./store";

const SAVED_ID = /^my-[a-z0-9-]{6,40}$/;
const known = new Set(outfits.map((outfit) => outfit.id));
const isOutfitId = (value: unknown): value is string => typeof value === "string" && (known.has(value) || /^daily-\d{4}-\d{2}-\d{2}-(Codex|Claude)$/.test(value) || SAVED_ID.test(value));

/** The site is public, so only well-formed changes about real clothes reach the database. */
export function parseChange(input: unknown): Change | null {
  if (!input || typeof input !== "object") return null;
  const body = input as Record<string, unknown>;
  switch (body.action) {
    case "verdict":
      if (!isOutfitId(body.outfitId)) return null;
      if (body.verdict !== "like" && body.verdict !== "pass" && body.verdict !== null) return null;
      return { action: "verdict", outfitId: body.outfitId, verdict: body.verdict };
    case "wear":
      if (!isOutfitId(body.outfitId) || typeof body.worn !== "boolean" || !isDate(body.wornOn)) return null;
      return { action: "wear", outfitId: body.outfitId, wornOn: body.wornOn, worn: body.worn };
    case "save": {
      const outfit = body.outfit as Record<string, unknown> | undefined;
      if (!outfit || typeof outfit.id !== "string" || !SAVED_ID.test(outfit.id)) return null;
      const name = typeof outfit.name === "string" ? outfit.name.trim().slice(0, 60) : "";
      const style = outfit.style === null || (typeof outfit.style === "string" && outfit.style in STYLES) ? (outfit.style as StyleId | null) : undefined;
      const pieces = parsePieces(outfit.pieces);
      if (!name || style === undefined || !pieces) return null;
      return { action: "save", outfit: { id: outfit.id, name, style, pieces } };
    }
    case "remove":
      if (typeof body.outfitId !== "string" || !SAVED_ID.test(body.outfitId)) return null;
      return { action: "remove", outfitId: body.outfitId };
    default:
      return null;
  }
}

export function parsePieces(input: unknown): Pieces | null {
  if (!input || typeof input !== "object") return null;
  const source = input as Record<string, unknown>;
  const pieces: Partial<Pieces> = {};
  for (const slot of SLOTS) {
    const id = source[slot];
    if (id === undefined || id === null) continue;
    if (typeof id !== "string" || !(getItem(id) ?? getGap(id))) return null;
    pieces[slot] = id;
  }
  if (!pieces.top || !pieces.bottom) return null;
  return { ...(pieces as Pieces), tucked: source.tucked === true };
}

function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T12:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value) && time >= Date.UTC(2000,0,1) && time < Date.now() + 86_400_000;
}
