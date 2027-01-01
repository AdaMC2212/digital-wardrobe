"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getGap, getItem, isNew, lowerFirst, OCCASIONS, outfits, ownsAll, pieceIds, SLOTS, STYLE_IDS, STYLES, WEATHER, type Occasion, type Pieces, type StyleId, type Weather } from "@/lib/closet";
import { today, useFeedback } from "./feedback";
import { Stage, Thumb } from "./stage";

type Show = "all" | "new" | "owned" | "like" | "saved" | "worn" | "pass";
type Entry = {
  id: string;
  title: string;
  style: StyleId | null;
  pieces: Pieces;
  why?: string;
  tip?: string;
  occasions?: Occasion[];
  weather?: Weather[];
  added?: string;
  /** Built by the owner in the app. */
  mine: boolean;
};

const planned: Entry[] = outfits.map((outfit) => ({ ...outfit, pieces: outfit, mine: false }));

export function Feed({ start, show: first = "all" }: { start?: string; show?: Show }) {
  const { feedback, status } = useFeedback();
  const [style, setStyle] = useState<StyleId | "">("");
  const [occasion, setOccasion] = useState<Occasion | "">("");
  const [weather, setWeather] = useState<Weather | "">("");
  const [show, setShow] = useState<Show>(first);
  const [hidden, setHidden] = useState<string[]>([]);
  const feed = useRef<HTMLDivElement>(null);
  const filters = `${style}|${occasion}|${weather}|${show}`;

  // Passed outfits leave the feed when it is next filtered, never while you are looking at them.
  const verdicts = useRef(feedback.verdicts);
  verdicts.current = feedback.verdicts;
  useEffect(() => {
    if (status === "loading") return;
    setHidden(Object.keys(verdicts.current).filter((id) => verdicts.current[id] === "pass" && id !== start));
  }, [filters, status, start]);

  const entries = useMemo(() => {
    const mine: Entry[] = feedback.saved.map((outfit) => ({ id: outfit.id, title: outfit.name, style: outfit.style, pieces: outfit.pieces, mine: true }));
    const pool = show === "all" || show === "new" ? planned : show === "saved" ? mine : [...mine, ...planned];
    const worn = new Set(feedback.wears.map((wear) => wear.outfitId));
    return pool.filter((entry) => {
      if (["all", "new", "owned"].includes(show) && hidden.includes(entry.id)) return false;
      if (show === "new" && !isNew(entry)) return false;
      if (show === "owned" && !ownsAll(entry.pieces)) return false;
      if ((show === "like" || show === "pass") && feedback.verdicts[entry.id] !== show) return false;
      if (show === "worn" && !worn.has(entry.id)) return false;
      if (style && entry.style !== style) return false;
      if (occasion && entry.occasions && !entry.occasions.includes(occasion)) return false;
      return !(weather && entry.weather && !entry.weather.includes(weather));
    });
  }, [feedback, hidden, occasion, show, style, weather]);

  const goTo = useCallback((index: number, smooth: boolean) => {
    const box = feed.current;
    if (!box) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollTo({ top: index * box.clientHeight, behavior: smooth && !still ? "smooth" : "instant" });
  }, []);

  useEffect(() => {
    const at = start ? planned.findIndex((entry) => entry.id === start) : -1;
    if (at > 0) goTo(at, false);
  }, [goTo, start]);

  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    goTo(0, false);
  };

  const pick = () => {
    const box = feed.current;
    if (!box || entries.length < 2) return;
    const current = Math.round(box.scrollTop / box.clientHeight);
    const next = Math.floor(Math.random() * (entries.length - 1));
    goTo(next >= current ? next + 1 : next, false);
  };

  const next = (id: string) => goTo(entries.findIndex((entry) => entry.id === id) + 1, true);
  const reset = () => {
    setStyle("");
    setOccasion("");
    setWeather("");
    change(setShow)("all");
  };

  return (
    <div className="feed-page">
      <h1 className="sr">Outfits</h1>
      <div className="feed-tools">
        <div className="style-tabs" role="group" aria-label="Style">
          <button aria-pressed={!style} onClick={() => change(setStyle)("")}>All</button>
          {STYLE_IDS.map((id) => (
            <button key={id} className={`t-${id}`} aria-pressed={style === id} onClick={() => change(setStyle)(id)}>
              {STYLES[id].name}
            </button>
          ))}
        </div>
        <div className="filters">
          <Select label="Occasion" value={occasion} onChange={change(setOccasion)} options={{ "": "Plan", ...OCCASIONS }} />
          <Select label="Weather" value={weather} onChange={change(setWeather)} options={{ "": "Weather", ...WEATHER }} />
          <Select label="Show" value={show} onChange={change(setShow)} options={{ all: "All", new: "New", owned: "Owned", like: "Liked", saved: "Builds", worn: "Worn", pass: "Passed" }} />
          <button className="pick" onClick={pick} disabled={entries.length < 2}>Shuffle</button>
        </div>
      </div>

      <div className="feed" ref={feed} tabIndex={0} role="region" aria-label="Outfit posters">
        {entries.map((entry, i) => (
          <Poster key={entry.id} entry={entry} first={i === 0} onPass={() => next(entry.id)} />
        ))}
        {!entries.length && (
          <section className="poster empty in">
            <div>
              <h2>{show === "saved" ? "Nothing built yet" : "No outfit matches that"}</h2>
              <p>{show === "saved" ? "Put a top and a pair of pants together, then save it here." : "Try a different Style, plan or weather."}</p>
              {show === "saved" ? <Link className="button" href="/build">Build an outfit</Link> : <button className="button" onClick={reset}>Show all outfits</button>}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function Poster({ entry, first, onPass }: { entry: Entry; first: boolean; onPass: () => void }) {
  const { feedback, change, say, status } = useFeedback();
  const poster = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(first);
  const verdict = feedback.verdicts[entry.id];
  const day = today();
  const wears = feedback.wears.filter((wear) => wear.outfitId === entry.id);
  const wornToday = wears.some((wear) => wear.wornOn === day);
  const ids = pieceIds(entry.pieces);
  const wanted = ids.map(getGap).filter((gap) => gap !== undefined);
  const busy = status === "loading";

  useEffect(() => {
    const observer = new IntersectionObserver(([item]) => item.isIntersecting && setSeen(true), { threshold: 0.35 });
    observer.observe(poster.current!);
    return () => observer.disconnect();
  }, []);

  const judge = async (next: "like" | "pass") => {
    const value = verdict === next ? null : next;
    if ((await change({ action: "verdict", outfitId: entry.id, verdict: value })) && value === "pass") onPass();
  };
  const wear = async () => {
    if (await change({ action: "wear", outfitId: entry.id, wornOn: day, worn: !wornToday })) say(wornToday ? "Removed from today" : "Logged for today");
  };
  const remix = new URLSearchParams(SLOTS.flatMap((slot) => (entry.pieces[slot] ? [[slot, entry.pieces[slot]!]] : [])));
  if (entry.pieces.tucked) remix.set("tucked", "1");

  return (
    <section ref={poster} className={`poster ${entry.style ? `s-${entry.style}` : "s-none"} ${seen ? "in" : ""}`} aria-labelledby={`title-${entry.id}`}>
      {entry.style && (
        <p className="backword" aria-hidden="true">
          {STYLES[entry.style].words.map((word) => (
            <span key={word}>{word}</span>
          ))}
        </p>
      )}
      <Stage pieces={entry.pieces} eager={first} />
      <div className="words">
        {isNew(entry) && <p className="fresh">New</p>}
        <h2 id={`title-${entry.id}`}>{entry.title}</h2>
        {entry.why && <p>{entry.why}</p>}
        {entry.tip && <p className="tip">{entry.tip}</p>}
        <ul className="strip" aria-label="Pieces">
          {ids.map((id) => {
            const item = getItem(id);
            const name = item ? `${item.name}, ${item.colour.toLowerCase()}` : `${getGap(id)!.name}, not owned`;
            return (
              <li key={id}>
                <Link href={item ? `/closet?item=${id}` : `/gaps#${id}`} aria-label={name} title={name}>
                  <Thumb id={id} />
                </Link>
              </li>
            );
          })}
        </ul>
        {wanted.length > 0 && <p className="to-buy">Not in your closet: {wanted.map((gap) => lowerFirst(gap.name)).join(", ")}</p>}
        <div className="actions">
          <button aria-pressed={verdict === "like"} disabled={busy} onClick={() => judge("like")}>{verdict === "like" ? "Liked" : "Like"}</button>
          <button aria-pressed={verdict === "pass"} disabled={busy} onClick={() => judge("pass")}>{verdict === "pass" ? "Passed" : "Pass"}</button>
          <button aria-pressed={wornToday} disabled={busy} onClick={wear}>{wornToday ? "Worn today" : "Wear today"}</button>
          <Link href={`/build?${remix}`}>Remix</Link>
          {entry.mine && <button className="delete" disabled={busy} onClick={() => change({ action: "remove", outfitId: entry.id })}>Delete</button>}
        </div>
      </div>
    </section>
  );
}

export function Select<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (value: T) => void; options: Record<string, string> }) {
  return (
    <label className="select">
      <span className="sr">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value as T)}>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>{text}</option>
        ))}
      </select>
    </label>
  );
}
