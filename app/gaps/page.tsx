import type { Metadata } from "next";
import Link from "next/link";
import { Drawing } from "@/components/drawing";
import { Stage } from "@/components/stage";
import { byColour, gaps, items, STYLES, TYPE_IDS, TYPES, unlockedBy, type Gap } from "@/lib/closet";

export const metadata: Metadata = { title: "Gaps" };

const plural = (count: number) => `${count} ${count === 1 ? "outfit" : "outfits"}`;

export default function Page() {
  const ranked = gaps.map((gap) => ({ gap, unlocks: unlockedBy(gap) })).sort((a, b) => b.unlocks.length - a.unlocks.length);
  const groups = TYPE_IDS.map((type) => ({ type, owned: items.filter((item) => item.type === type).sort(byColour) }));
  const biggest = [...groups].sort((a, b) => b.owned.length - a.owned.length)[0];

  return (
    <div className="gaps">
      <header>
        <h1>
          {biggest.owned.length} of your {items.length} pieces are {TYPES[biggest.type]}. You don’t need another one.
        </h1>
        <p>Here is your whole closet seen from the side, one stripe per piece, in its real colour.</p>
        <ul className="spines">
          {groups.map(({ type, owned }) => (
            <li key={type} className={owned.length ? undefined : "none"} style={{ flexGrow: Math.max(owned.length, 3) }}>
              <div>
                {owned.map((item) => (
                  <i key={item.id} style={{ background: item.hex, height: `${item.lengthCm}%` }} />
                ))}
              </div>
              <strong>{owned.length}</strong> <span>{TYPES[type]}</span>
            </li>
          ))}
        </ul>
      </header>

      <h2>What to look for next</h2>
      <p className="lede">Ranked by how many outfits each piece would complete or create with clothes you already own.</p>
      <ol className="wanted-list">
        {ranked.map(({ gap, unlocks }) => (
          <li key={gap.id} id={gap.id} className={`s-${gap.styles[0]}`}>
            <div className="wanted-art">
              <Drawing kind={gap.kind} />
            </div>
            <div className="wanted-text">
              <h3>{gap.name}</h3>
              <p className="count">{verb(gap)} {plural(unlocks.length)}</p>
              <p>{gap.why}</p>
              <p>
                <b>Look for:</b> {gap.look}
              </p>
              <p className="styles">{gap.styles.map((style) => STYLES[style].name).join(", ")}</p>
            </div>
            <div className="wanted-looks" tabIndex={0} role="group" aria-label={`Outfits with ${gap.name.toLowerCase()}`}>
              {unlocks.slice(0, 8).map((pieces, i) => {
                const saved = "id" in pieces ? String(pieces.id) : null;
                const stage = <Stage pieces={pieces} size="sm" />;
                return saved ? (
                  <Link key={i} href={`/?outfit=${saved}`}>{stage}</Link>
                ) : (
                  <div key={i}>{stage}</div>
                );
              })}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function verb(gap: Gap) {
  return gap.type === "shoes" || gap.type === "accessory" ? "Completes" : "Creates";
}
