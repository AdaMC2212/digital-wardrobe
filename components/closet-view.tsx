"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { byColour, getItem, imageUrl, isNew, items, outfits, pieceIds, SHELF_IDS, shelfOf, SHELVES, type Shelf } from "@/lib/closet";
import { useFeedback } from "./feedback";
import { Select } from "./feed";
import { Rail } from "./rail";
import { Stage } from "./stage";
import { useSize } from "./use-size";

type Sort = "colour" | "newest" | "worn";
type Tab = Shelf | "new" | "";
const on = (tab: Tab) => items.filter((item) => !tab || (tab === "new" ? isNew(item) : shelfOf(item) === tab));
const tabs = ([["", "All"], ["new", "New"], ...SHELF_IDS.map((id) => [id, SHELVES[id]])] as [Tab, string][])
  .map(([id, name]) => ({ id, name, count: on(id).length }))
  .filter((tab) => tab.count);

export function ClosetView({ start, fresh = false }: { start?: string; fresh?: boolean }) {
  const { feedback } = useFeedback();
  const [type, setType] = useState<Tab>(fresh ? "new" : "");
  const [sort, setSort] = useState<Sort>("colour");
  const [grid, setGrid] = useState(false);
  const [chosen, setChosen] = useState(getItem(start)?.id ?? "T08");
  const [room, size] = useSize<HTMLDivElement>();

  const wears = useMemo(() => {
    const pieces = new Map([...outfits.map((o) => [o.id, pieceIds(o)] as const), ...feedback.saved.map((o) => [o.id, pieceIds(o.pieces)] as const)]);
    const count: Record<string, number> = {};
    for (const wear of feedback.wears) for (const id of pieces.get(wear.outfitId) ?? []) count[id] = (count[id] ?? 0) + 1;
    return count;
  }, [feedback]);

  const list = useMemo(() => {
    const shown = on(type);
    if (sort === "newest") return shown.reverse();
    const sorted = shown.sort(byColour);
    return sort === "worn" ? sorted.sort((a, b) => (wears[a.id] ?? 0) - (wears[b.id] ?? 0)) : sorted;
  }, [type, sort, wears]);

  const ids = list.map((item) => item.id);
  const current = ids.includes(chosen) ? chosen : ids[Math.floor(ids.length / 2)];
  const item = getItem(current)!;
  const buildSlot = item.type === "pants" ? "bottom" : item.type === "shoes" ? "shoes" : "top";
  const usedIn = outfits.filter((outfit) => pieceIds(outfit).includes(current));
  const tallest = Math.max(...list.map((each) => each.lengthCm));
  const shoesOnly = type === "shoes";
  const unit = shoesOnly
    ? Math.min((size.height * 0.64) / tallest, (size.width * 0.54) / Math.max(...list.map((each) => each.lengthCm * each.ratio)))
    : type === "shorts"
      ? Math.min((size.height - 58) / (tallest * 1.06), (size.width * 0.74) / 64)
      : Math.min((size.height - 58) / Math.max(tallest * 1.06, 78), (size.width * 0.74) / 84);
  const offset = shoesOnly ? (size.height - tallest * unit) / 2 : 14;

  return (
    <div className="closet-page">
      <h1 className="sr">Closet</h1>
      <div className="closet-tools">
        <div className="type-tabs" role="group" aria-label="Type">
          {tabs.map(({ id, name, count }) => (
            <button key={id} aria-pressed={type === id} onClick={() => setType(id)}>
              {name} <small>{count}</small>
            </button>
          ))}
        </div>
        <div className="filters">
          <Select label="Sort" value={sort} onChange={setSort} options={{ colour: "By colour", newest: "Newest first", worn: "Least worn" }} />
          <button className="pick" aria-pressed={grid} onClick={() => setGrid(!grid)}>{grid ? "Back to rail" : "See all"}</button>
        </div>
      </div>

      {grid ? (
        <ul className="grid">
          {list.map((each) => (
            <li key={each.id}>
              <button onClick={() => { setChosen(each.id); setGrid(false); }}>
                <img src={imageUrl(each.id, "sm")} alt="" loading="lazy" decoding="async" />
                <span>{each.name}</span>
                <small>{each.colour}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="closet-body" data-shelf={shoesOnly || undefined}>
          <div className="room" ref={room}>
            <div className="bar" style={shoesOnly ? { top: offset + tallest * unit - 1 } : undefined} />
            {unit > 0 && <Rail ids={ids} value={current} onChange={setChosen} label="Your clothes" unit={unit} hooks={!shoesOnly} offset={offset} floor={tallest} className="hanging" />}
          </div>
          <article className="tag" aria-live="polite">
            <h2>{item.name}</h2>
            <p className="tag-id">{isNew(item) && <b>New</b>} {item.id}</p>
            <dl>
              <div><dt>Colour</dt><dd>{item.colour}</dd></div>
              <div><dt>Cut</dt><dd>{item.cut}</dd></div>
              {item.size && <div><dt>Size</dt><dd>{item.size}</dd></div>}
              {item.flatWidthCm && (
                <div>
                  <dt>Flat {item.type === "pants" ? "waist" : "chest"} × length (est.)</dt>
                  <dd>{item.flatWidthCm} × {item.lengthCm} cm</dd>
                </div>
              )}
              {item.fabric && <div><dt>Fabric</dt><dd>{item.fabric}</dd></div>}
              <div><dt>Worn</dt><dd>{wears[current] ? `${wears[current]}×` : "Not yet"}</dd></div>
              <div><dt>Outfits</dt><dd>{usedIn.length || "None yet"}</dd></div>
            </dl>
            {item.details && <p>{item.details}</p>}
            <div className="tag-foot">
              <div className="tag-looks">
              {usedIn.map((outfit) => (
                <Link key={outfit.id} href={`/outfits?outfit=${outfit.id}`} className={`s-${outfit.style}`} aria-label={outfit.title} title={outfit.title}>
                  <Stage pieces={outfit} size="sm" />
                </Link>
              ))}
              </div>
              {item.type !== "layer" && <Link className="button" href={`/build?${buildSlot}=${current}`}>Build with this</Link>}
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
