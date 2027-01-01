import { getGap, getItem, isShorts, type GapKind, type Pieces } from "./closet";

/** Everything is placed in centimetres, so clothes keep their real proportions. */
export const STAGE = { width: 140, height: 170 };

/** Width / height and real length of the drawings used for things you don't own. */
export const DRAWINGS: Record<GapKind, { ratio: number; lengthCm: number }> = {
  sneaker: { ratio: 40 / 24, lengthCm: 23 },
  trainer: { ratio: 40 / 24, lengthCm: 23 },
  loafer: { ratio: 40 / 24, lengthCm: 22 },
  shirt: { ratio: 90 / 78, lengthCm: 76 },
  vest: { ratio: 54 / 62, lengthCm: 62 },
  blazer: { ratio: 88 / 80, lengthCm: 78 },
  belt: { ratio: 1, lengthCm: 17 },
  shorts: { ratio: 60 / 52, lengthCm: 50 },
};

export type Placed = {
  id: string;
  slot: string;
  left: number;
  top: number;
  width: number;
  height: number;
  rotate: number;
  z: number;
  sleeves?: ReturnType<typeof layeredSleeves>;
  /** Clip that tapers a tucked garment into the waistband. */
  clip?: string;
};

const TUCK = "polygon(-5% -5%, 105% -5%, 105% 72%, 80% 76%, 71% 87%, 29% 87%, 20% 76%, -5% 72%)";
const TUCK_LONG = "polygon(-5% -5%, 105% -5%, 105% 105%, 82% 105%, 79% 76%, 71% 87%, 29% 87%, 21% 76%, 18% 105%, -5% 105%)";

/** Long sleeves reach past the waist, so they stay visible when the body is tucked. */
export function tuckClip(id: string) {
  const item = getItem(id);
  return item?.longSleeve || item?.wearUnder || getGap(id)?.kind === "shirt" ? TUCK_LONG : TUCK;
}

export function measure(id: string) {
  const item = getItem(id);
  if (item) return { height: item.lengthCm, width: item.lengthCm * item.ratio };
  const gap = getGap(id);
  if (!gap) throw new Error(`Unknown item ${id}`);
  const drawing = DRAWINGS[gap.kind];
  return { height: drawing.lengthCm, width: drawing.lengthCm * drawing.ratio };
}

// Both forearms travel with the outer shirt, including while swiping the rail.
// Each one pivots at the centre of its own short sleeve opening.
const SLEEVE_ANGLE = 45;
export function layeredSleeves(topId: string, underId?: string) {
  const under = getItem(underId);
  if (!under?.wearUnder || under.forearms?.length !== 2) return;
  const cuffs = getItem(topId)?.cuffs;
  if (cuffs?.length !== 2) return;
  const shirt = measure(topId);
  const base = measure(under.id);
  return under.forearms.map((arm, i) => {
    const x = (inset: number) => i === 0 ? inset : 100 - inset;
    const pivot = x(arm.elbow);
    return {
      id: under.id,
      style: {
        left: `${100 * cuffs[i].x}%`,
        top: `${100 * cuffs[i].y}%`,
        width: `${100 * base.width / shirt.width}%`,
        height: `${100 * base.height / shirt.height}%`,
        transformOrigin: `${pivot}% 55%`,
        transform: `translate(-${pivot}%, -55%) rotate(${(i === 0 ? 1 : -1) * (arm.angle - SLEEVE_ANGLE)}deg)`,
      },
      clip: `polygon(${x(0)}% 48%, ${x(arm.upper)}% 48%, ${x(arm.inner)}% 72%, ${x(arm.wrist)}% 100%, ${x(0)}% 100%)`,
    };
  });
}

export function layout(pieces: Pieces): Placed[] {
  const placed: Placed[] = [];
  const sleeves = layeredSleeves(pieces.top, pieces.under);
  const add = (id: string, slot: string, centre: number, top: number, z: number, rotate = 0) => {
    const { width, height } = measure(id);
    placed.push({
      id, slot, left: centre - width / 2, top, width, height, rotate, z,
      sleeves: slot === "top" ? sleeves : undefined,
      clip: pieces.tucked && (slot === "top" || slot === "under") ? tuckClip(id) : undefined,
    });
  };

  // With a jacket beside them the widest layered tops still need 64 cm on the left.
  const shorts = isShorts(pieces.bottom);
  const centre = pieces.beside && !sleeves ? 52 : STAGE.width / 2 - ((pieces.shoes && !shorts) || pieces.beside ? 6 : 0);
  const top = measure(pieces.top);
  const bottom = measure(pieces.bottom);
  const waist = top.height - (pieces.tucked ? 17 : 10);
  const hem = waist + bottom.height;

  if (pieces.beside) add(pieces.beside, "beside", 106, 9, 1, 5);
  if (pieces.under && !sleeves) add(pieces.under, "under", centre, 1, 2);
  add(pieces.bottom, "bottom", centre, waist, pieces.tucked ? 4 : 3);
  add(pieces.top, "top", centre, 0, pieces.tucked ? 3 : 4);
  if (pieces.over) add(pieces.over, "over", centre, 5, 5);
  if (pieces.accessory) add(pieces.accessory, "accessory", centre - bottom.width / 2 - 13, waist + 30, 2, -8);
  if (pieces.shoes) {
    const { width, height } = measure(pieces.shoes);
    // Bare legs leave room for shoes to stand below the hem instead of beside it.
    if (shorts) {
      add(pieces.shoes, "shoes", centre, hem + 7, 2);
      return placed;
    }
    const x = Math.min(centre + bottom.width / 2 + width / 2 - 3, STAGE.width - width / 2 - 1);
    add(pieces.shoes, "shoes", x, hem - height + 3, 6, -4);
  }
  return placed;
}
