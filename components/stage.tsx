import { getGap, getItem, imageUrl, isShorts, lowerFirst, pieceIds, type Pieces } from "@/lib/closet";
import { layout, STAGE, type Placed } from "@/lib/layout";
import { Drawing } from "./drawing";

export function describe(pieces: Pieces) {
  return pieceIds(pieces)
    .map((id) => {
      const item = getItem(id);
      if (item) return `${item.colour.toLowerCase()} ${lowerFirst(item.name)}`;
      return `${lowerFirst(getGap(id)!.name)} (not owned)`;
    })
    .join(", ");
}

/** Clip before casting shadows so the hidden torso never leaves a hard edge. */
export function Sleeves({ pair, size = "lg", eager }: { pair: Placed["sleeves"]; size?: "sm" | "lg"; eager: boolean }) {
  return pair?.map((sleeve, i) => (
    <span key={i} className="sleeve" style={sleeve.style}>
      <img src={imageUrl(sleeve.id, size)} alt="" loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} style={{ clipPath: sleeve.clip }} />
    </span>
  ));
}

/** Lays an Outfit out like a flat lay, at true relative size. */
export function Stage({ pieces, size = "lg", eager = false }: { pieces: Pieces; size?: "sm" | "lg"; eager?: boolean }) {
  const placed = layout(pieces);
  // Leave room for a raised hood or a wide jacket lying at an angle beside the top.
  // Shorts end sooner, so those outfits are shown closer up.
  const end = Math.max(...placed.map((piece) => piece.top + piece.height));
  const height = Math.max(isShorts(pieces.bottom) ? 138 : STAGE.height, end);
  const jacket = placed.find((piece) => piece.slot === "beside");
  const right = jacket ? jacket.left + jacket.width + jacket.height * Math.sin(Math.abs(jacket.rotate) * Math.PI / 180) / 2 : 0;
  const scale = Math.max(height / STAGE.height, right / STAGE.width);
  const width = STAGE.width * scale;
  const inset = (width - Math.max(STAGE.width, right)) / 2;
  const drop = (STAGE.height * scale - end) / 2;
  const percent = (value: number, of: number) => `${((value / of) * 100).toFixed(2)}%`;
  return (
    <div className="stage" role="img" aria-label={`Outfit with ${describe(pieces)}`}>
      {placed.map((piece, order) => {
        const gap = getGap(piece.id);
        return (
          <div
            key={piece.slot}
            className="piece"
            style={{
              left: percent(piece.left + inset, width),
              top: percent(piece.top + drop, STAGE.height * scale),
              width: percent(piece.width, width),
              height: percent(piece.height, STAGE.height * scale),
              zIndex: piece.z,
              rotate: piece.rotate ? `${piece.rotate}deg` : undefined,
              clipPath: piece.sleeves ? undefined : piece.clip,
              animationDelay: `${order * 70}ms`,
            }}
          >
            {piece.sleeves && <Sleeves pair={piece.sleeves} size={size} eager={eager} />}
            {gap ? <Drawing kind={gap.kind} /> : <img src={imageUrl(piece.id, size)} alt="" loading={eager ? "eager" : "lazy"} decoding="async" style={{ clipPath: piece.sleeves ? piece.clip : undefined }} />}
          </div>
        );
      })}
    </div>
  );
}

export function Thumb({ id }: { id: string }) {
  const gap = getGap(id);
  return <span className={gap ? "thumb wanted" : "thumb"}>{gap ? <Drawing kind={gap.kind} /> : <img src={imageUrl(id, "sm")} alt="" loading="lazy" decoding="async" />}</span>;
}
