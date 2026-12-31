import itemData from "@/closet/items.json";
import outfitData from "@/closet/outfits.json";
import gapData from "@/closet/gaps.json";
import generatedData from "@/closet/generated.json";

export type ItemType = "tshirt" | "top" | "layer" | "pants" | "shoes" | "accessory";
export type StyleId = "streetwear" | "clean-fit" | "sporty" | "old-money" | "academia";
export type Occasion = "everyday" | "office" | "dinner" | "travel";
export type Weather = "hot" | "cool";

export type Item = {
  id: string;
  type: ItemType;
  name: string;
  colour: string;
  cut: string;
  size?: string;
  fabric?: string;
  details?: string;
  lengthCm: number;
  lengthBasis: string;
  warm?: boolean;
  /** Full sleeves on an outer top, such as a hoodie or button-up. */
  longSleeve?: boolean;
  /** Long enough in the sleeve to show under a T-shirt. */
  wearUnder?: boolean;
  image: string;
  /** Width divided by height of the trimmed cutout. */
  ratio: number;
  hex: string;
  /** Left and right sleeve openings, relative to the trimmed cutout. */
  cuffs?: { x: number; y: number }[];
  /** Positions measured in percent from the outer edge, angle below horizontal. */
  forearms?: { elbow: number; angle: number; upper: number; inner: number; wrist: number }[];
};

/** The pieces of an Outfit. Each value is an Item ID or a Gap ID. */
export type Pieces = {
  top: string;
  bottom: string;
  under?: string;
  over?: string;
  beside?: string;
  accessory?: string;
  shoes?: string;
  tucked?: boolean;
};

export type Outfit = Pieces & {
  id: string;
  title: string;
  style: StyleId;
  occasions: Occasion[];
  weather: Weather[];
  why: string;
  tip: string;
};

export type GapKind = "sneaker" | "trainer" | "loafer" | "shirt" | "vest" | "blazer" | "belt" | "shorts";

export type Gap = {
  id: string;
  kind: GapKind;
  type: ItemType;
  name: string;
  colour: string;
  styles: StyleId[];
  why: string;
  look: string;
  pairs: Pieces[];
};

type Measurements = Pick<Item, "ratio" | "hex" | "cuffs" | "forearms">;
const generated: Record<string, Measurements> = generatedData;

export const items: Item[] = (itemData as Omit<Item, keyof Measurements>[]).map((item) => ({ ...item, ...generated[item.id] }));
export const gaps = gapData as Gap[];
export const outfits = interleave(outfitData as Outfit[]);

const itemById = new Map(items.map((item) => [item.id, item]));
const gapById = new Map(gaps.map((gap) => [gap.id, gap]));

export const getItem = (id?: string) => (id ? itemById.get(id) : undefined);
export const getGap = (id?: string) => (id ? gapById.get(id) : undefined);
export const imageUrl = (id: string, size: "sm" | "lg" = "lg") => `/items/${id}-${size}.webp`;

export const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export const SLOTS = ["over", "top", "under", "beside", "bottom", "accessory", "shoes"] as const;
export const pieceIds = (pieces: Pieces) => SLOTS.map((slot) => pieces[slot]).filter((id): id is string => Boolean(id));

export const STYLES: Record<StyleId, { name: string; words: [string, string] }> = {
  streetwear: { name: "Streetwear", words: ["Street", "wear"] },
  "clean-fit": { name: "Clean Fit", words: ["Clean", "fit"] },
  sporty: { name: "Sporty", words: ["Spor", "ty"] },
  "old-money": { name: "Old Money", words: ["Old", "money"] },
  academia: { name: "Academia", words: ["Acad", "emia"] },
};
export const STYLE_IDS = Object.keys(STYLES) as StyleId[];

export const OCCASIONS: Record<Occasion, string> = {
  everyday: "Everyday",
  office: "Office",
  dinner: "Dinner or date",
  travel: "Travel",
};
export const WEATHER: Record<Weather, string> = { hot: "Hot outside", cool: "Strong air-con" };

export const TYPES: Record<ItemType, string> = {
  tshirt: "T-shirts",
  top: "Tops",
  layer: "Layers",
  pants: "Pants",
  shoes: "Shoes",
  accessory: "Extras",
};
export const TYPE_IDS = Object.keys(TYPES) as ItemType[];

/** Deals Styles out like cards so neighbours in the feed look different. */
function interleave(list: Outfit[]) {
  const piles = new Map<StyleId, Outfit[]>();
  for (const outfit of list) piles.set(outfit.style, [...(piles.get(outfit.style) ?? []), outfit]);
  const total = list.length;
  return [...piles.values()]
    .flatMap((pile, p) => pile.map((outfit, i) => ({ outfit, at: ((i + 0.5) / pile.length) * total + p * 0.01 })))
    .sort((a, b) => a.at - b.at)
    .map(({ outfit }) => outfit);
}

/** White to black first, then around the colour wheel. */
export function byColour(a: Item, b: Item) {
  const [ga, va] = colourKey(a.hex);
  const [gb, vb] = colourKey(b.hex);
  return ga - gb || va - vb;
}

function colourKey(hex: string): [number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const spread = max - min;
  if (spread < 0.06) return [0, -max];
  const hue = max === r ? ((g - b) / spread + 6) % 6 : max === g ? (b - r) / spread + 2 : (r - g) / spread + 4;
  return [1, hue];
}

/** Outfits a Gap would unlock, counting each combination once. */
export function unlockedBy(gap: Gap): Pieces[] {
  const seen = new Set<string>();
  return [...outfits.filter((outfit) => pieceIds(outfit).includes(gap.id)), ...gap.pairs].filter((pieces) => {
    const key = pieceIds({ ...pieces, shoes: gap.type === "shoes" ? pieces.shoes : undefined }).join("+");
    return seen.has(key) ? false : Boolean(seen.add(key));
  });
}
