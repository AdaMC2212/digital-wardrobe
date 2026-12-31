import type { Pieces } from "./closet";
export const stylists = ["Codex", "Claude"] as const;
export const contexts = [
  "Office",
  "Formal",
  "Outdoor",
  "Travel",
  "Evening plans",
  "Casual",
  "Calendar unavailable",
  "Work from home",
];
export type Look = {
  id: string;
  day: string;
  stylist: (typeof stylists)[number];
  pieces: Pieces;
  why: string;
  tip: string;
  context: string[];
  weather: string;
};
export const malaysia = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kuala_Lumpur" });
