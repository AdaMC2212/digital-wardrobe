"use client";

import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";
import { byColour, gaps, getGap, getItem, imageUrl, items, lowerFirst, STYLE_IDS, STYLES, type Pieces, type StyleId } from "@/lib/closet";
import { layout, measure, STAGE } from "@/lib/layout";
import { Drawing } from "./drawing";
import { useFeedback } from "./feedback";
import { Select } from "./feed";
import { Rail } from "./rail";
import { useSize } from "./use-size";

const tops = items.filter((item) => item.type === "tshirt" || item.type === "top").sort(byColour).map((item) => item.id);
const bottoms = items.filter((item) => item.type === "pants").sort(byColour).map((item) => item.id);
const under = items.filter((item) => item.wearUnder);
const layers = items.filter((item) => item.type === "layer");
const shoes = [...items.filter((item) => item.type === "shoes"), ...gaps.filter((gap) => gap.type === "shoes")];

const pickOther = (ids: string[], current: string) => {
  const rest = ids.filter((id) => id !== current);
  return rest[Math.floor(Math.random() * rest.length)] ?? current;
};
const names = (list: { id: string; name: string }[]) => Object.fromEntries(list.map(({ id, name }) => [id, getGap(id) ? `${name} (not owned)` : name]));

export function Builder({ start }: { start: Record<string, string | undefined> }) {
  const { change, say, status } = useFeedback();
  const valid = (id: string | undefined, list: string[], fallback: string) => (id && list.includes(id) ? id : fallback);
  const [top, setTop] = useState(valid(start.top, tops, "T19"));
  const [bottom, setBottom] = useState(valid(start.bottom, bottoms, "P07"));
  const [locked, setLocked] = useState<"top" | "bottom" | null>(null);
  const [tucked, setTucked] = useState(start.tucked === "1");
  const [base, setBase] = useState(valid(start.under, under.map((item) => item.id), ""));
  const [layer, setLayer] = useState(valid(start.beside, layers.map((item) => item.id), ""));
  const [shoe, setShoe] = useState(valid(start.shoes, shoes.map((item) => item.id), ""));
  const [style, setStyle] = useState<StyleId | "">("");
  const [name, setName] = useState("");
  const [room, size] = useSize<HTMLDivElement>();

  const unit = size.height ? Math.min(size.height / (STAGE.height + 6), size.width / (layer ? 150 : shoe ? 136 : 118)) : 0;
  const pieces: Pieces = useMemo(
    () => ({ top, bottom, tucked, ...(base && base !== top && { under: base }), ...(layer && { beside: layer }), ...(shoe && { shoes: shoe }) }),
    [top, bottom, tucked, base, layer, shoe],
  );
  const waist = measure(top).height - (tucked ? 17 : 10);
  const placed = layout(pieces);
  const centre = placed.find((piece) => piece.slot === "bottom")!;
  const middle = centre.left + centre.width / 2;
  const suggested = `${getItem(top)!.name} and ${lowerFirst(getItem(bottom)!.name)}`;

  const shuffle = () => {
    if (locked !== "top") setTop(pickOther(tops, top));
    if (locked !== "bottom") setBottom(pickOther(bottoms, bottom));
  };
  const save = async () => {
    const id = `my-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    if (await change({ action: "save", outfit: { id, name: name.trim() || suggested, style: style || null, pieces } })) {
      setName("");
      say("Saved to Builds");
    }
  };
  const lock = (which: "top" | "bottom") => (
    <button className={`lock ${which}`} aria-pressed={locked === which} onClick={() => setLocked(locked === which ? null : which)}>
      {locked === which ? "Kept" : "Keep"}<span className="sr"> this {which === "top" ? "top" : "pair of pants"} when shuffling</span>
    </button>
  );

  return (
    <div className={`build-page ${style ? `s-${style}` : "s-none"}`}>
      <h1 className="sr">Build an outfit</h1>
      <div className={layer || shoe ? "build-room busy" : "build-room"} ref={room} style={{ "--middle": layer ? "36%" : shoe ? "46%" : "50%" } as CSSProperties}>
        {unit > 0 && (
          <>
            {placed.filter((piece) => ["under", "beside", "shoes"].includes(piece.slot)).map((piece) => {
              const gap = getGap(piece.id);
              return (
                <div
                  key={piece.slot}
                  className="extra"
                  style={{
                    left: `calc(var(--middle) + ${(piece.left - middle) * unit}px)`,
                    top: piece.top * unit,
                    width: piece.width * unit,
                    height: piece.height * unit,
                    rotate: `${piece.rotate}deg`,
                    zIndex: piece.slot === "shoes" ? 5 : piece.slot === "under" ? 2 : 1,
                    clipPath: piece.clip,
                  }}
                >
                  {gap ? <Drawing kind={gap.kind} /> : <img src={imageUrl(piece.id)} alt="" />}
                </div>
              );
            })}
            <Rail ids={tops} value={top} onChange={setTop} label="Tops" unit={unit} z={tucked ? 3 : 4} tucked={tucked} className="tops" />
            <Rail ids={bottoms} value={bottom} onChange={setBottom} label="Pants" unit={unit} z={tucked ? 4 : 3} offset={waist * unit} className="bottoms" />
          </>
        )}
        {lock("top")}
        {lock("bottom")}
      </div>

      <div className="build-tools">
        <p className="now" aria-live="polite">{suggested}</p>
        {getItem(bottom)!.warm && <p className="note">These pants are fleece-lined. Save them for cold rooms and flights.</p>}
        <div className="filters">
          <button aria-pressed={tucked} onClick={() => setTucked(!tucked)}>{tucked ? "Tucked in" : "Tuck in"}</button>
          {under.length > 0 && <Select label="Underneath" value={base} onChange={setBase} options={{ "": "Nothing under", ...names(under) }} />}
          <Select label="Layer" value={layer} onChange={setLayer} options={{ "": "No layer", ...names(layers) }} />
          <Select label="Shoes" value={shoe} onChange={setShoe} options={{ "": "No shoes", ...names(shoes) }} />
        </div>
        <form onSubmit={(event) => { event.preventDefault(); save(); }}>
          <label className="name"><span className="sr">Outfit name</span><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Name (optional)" maxLength={60} /></label>
          <Select label="Style" value={style} onChange={setStyle} options={{ "": "No Style", ...Object.fromEntries(STYLE_IDS.map((id) => [id, STYLES[id].name])) }} />
          <button type="button" className="button" onClick={shuffle}>Shuffle</button>
          <button className="button solid" disabled={status === "loading"}>Save</button>
        </form>
        <Link className="quiet" href="/?show=saved">See builds</Link>
      </div>
    </div>
  );
}
