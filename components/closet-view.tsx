"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { byColour, getItem, imageUrl, items, outfits, pieceIds, TYPE_IDS, TYPES, type ItemType } from "@/lib/closet";
import { useFeedback } from "./feedback";
import { Select } from "./feed";
import { Rail } from "./rail";
import { Stage } from "./stage";
import { useSize } from "./use-size";

type Sort = "colour" | "newest" | "worn";
const owned = TYPE_IDS.filter((type) => items.some((item) => item.type === type));

export function ClosetView({ start }: { start?: string }) {
  const { feedback } = useFeedback();
  const [type, setType] = useState<ItemType | "">("");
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
    const shown = items.filter((item) => !type || item.type === type);
    if (sort === "newest") return shown.reverse();
    const sorted = shown.sort(byColour);
    return sort === "worn" ? sorted.sort((a, b) => (wears[a.id] ?? 0) - (wears[b.id] ?? 0)) : sorted;
  }, [type, sort, wears]);

  const ids = list.map((item) => item.id);
  const current = ids.includes(chosen) ? chosen : ids[Math.floor(ids.length / 2)];
  const item = getItem(current)!;
  const usedIn = outfits.filter((outfit) => pieceIds(outfit).includes(current));
  const tallest = Math.max(...list.map((each) => each.lengthCm));
  const unit = size.height ? Math.min((size.height - 58) / Math.max(tallest * 1.06, 78), (size.width * 0.74) / 84) : 0;

  return (
    <div className="closet-page">
      <h1 className="sr">Closet</h1>
      <div className="closet-tools">
        <div className="type-tabs" role="group" aria-label="Type">
          <button aria-pressed={!type} onClick={() => setType("")}>All <small>{items.length}</small></button>
          {owned.map((id) => (
            <button key={id} aria-pressed={type === id} onClick={() => setType(id)}>
              {TYPES[id]} <small>{items.filter((each) => each.type === id).length}</small>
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
        <div className="closet-body">
          <div className="room" ref={room}>
            <div className="bar" />
            {unit > 0 && <Rail ids={ids} value={current} onChange={setChosen} label="Your clothes" unit={unit} hooks offset={14} className="hanging" />}
          </div>
          <article className="tag" aria-live="polite">
            <h2>{item.name}</h2>
            <p className="tag-id">{item.id}</p>
            <dl>
              <div><dt>Colour</dt><dd>{item.colour}</dd></div>
              <div><dt>Cut</dt><dd>{item.cut}</dd></div>
              {item.size && <div><dt>Size</dt><dd>{item.size}</dd></div>}
              {item.fabric && <div><dt>Fabric</dt><dd>{item.fabric}</dd></div>}
              <div><dt>Worn</dt><dd>{wears[current] ? `${wears[current]}×` : "Not yet"}</dd></div>
            </dl>
            {item.details && <p>{item.details}</p>}
            <div className="tag-foot">
              <div className="tag-looks">
              {usedIn.map((outfit) => (
                <Link key={outfit.id} href={`/?outfit=${outfit.id}`} className={`s-${outfit.style}`} aria-label={outfit.title} title={outfit.title}>
                  <Stage pieces={outfit} size="sm" />
                </Link>
              ))}
              </div>
              {item.type !== "layer" && <Link className="button" href={`/build?${item.type === "pants" ? "bottom" : "top"}=${current}`}>Build with this</Link>}
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
