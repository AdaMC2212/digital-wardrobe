import { getGap, getItem, imageUrl, lowerFirst, pieceIds, type Pieces } from "@/lib/closet";
import { layout, STAGE } from "@/lib/layout";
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

/** Lays an Outfit out like a flat lay, at true relative size. */
export function Stage({ pieces, size = "lg", eager = false }: { pieces: Pieces; size?: "sm" | "lg"; eager?: boolean }) {
  const percent = (value: number, of: number) => `${((value / of) * 100).toFixed(2)}%`;
  return (
    <div className="stage" role="img" aria-label={`Outfit with ${describe(pieces)}`}>
      {layout(pieces).map((piece, order) => {
        const gap = getGap(piece.id);
        return (
          <div
            key={piece.slot}
            className="piece"
            style={{
              left: percent(piece.left, STAGE.width),
              top: percent(piece.top, STAGE.height),
              width: percent(piece.width, STAGE.width),
              height: percent(piece.height, STAGE.height),
              zIndex: piece.z,
              rotate: piece.rotate ? `${piece.rotate}deg` : undefined,
              clipPath: piece.clip,
              animationDelay: `${order * 70}ms`,
            }}
          >
            {gap ? <Drawing kind={gap.kind} /> : <img src={imageUrl(piece.id, size)} alt="" loading={eager ? "eager" : "lazy"} decoding="async" />}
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
