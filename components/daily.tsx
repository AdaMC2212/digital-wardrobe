"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { malaysia, stylists, type Look } from "@/lib/daily";
import { isNew, items, outfits } from "@/lib/closet";
import { Stage, Thumb, describe } from "./stage";
import { readDevice, useFeedback } from "./feedback";

const TABS = [
  ["Today", "/"],
  ["History", "/history"],
  ["Scoreboard", "/scoreboard"],
] as const;

const arrivals = items.filter(isNew);
const styled = outfits.filter(isNew).length;

function NewIn() {
  if (!arrivals.length) return null;
  return (
    <section className="new-in">
      <h3>New in your closet</h3>
      <p>
        {arrivals.length} {arrivals.length === 1 ? "piece" : "pieces"}
        {styled > 0 && <>, styled into {styled} {styled === 1 ? "outfit" : "outfits"}</>}.
      </p>
      <ul>
        {arrivals.map((item) => (
          <li key={item.id}>
            <Link href={`/closet?show=new&item=${item.id}`} aria-label={item.name} title={item.name}>
              <Thumb id={item.id} />
            </Link>
          </li>
        ))}
      </ul>
      {styled > 0 && <Link className="button" href="/outfits?show=new">See the new outfits</Link>}
    </section>
  );
}

function Card({ look }: { look: Look }) {
  const { owner, feedback, change } = useFeedback();
  const { id, day, stylist, pieces, why, tip } = look;
  const worn = feedback.wears.some((w) => w.outfitId === id && w.wornOn === day);
  const saved = feedback.saved.some((o) => o.id === "my-" + id.toLowerCase());
  return (
    <article>
      <header data-agent={stylist}>
        <h2>{stylist}</h2>
        <Stage pieces={pieces} />
      </header>
      <section>
        <strong>{describe(pieces)}</strong>
        <p>{why}</p>
        <p>
          <b>Styling tip</b> · {tip}
        </p>
      </section>
      {owner && (
        <footer>
          {(["like", "pass"] as const).map((v) => (
            <button
              key={v}
              aria-pressed={feedback.verdicts[id] === v}
              onClick={() => change({ action: "verdict", outfitId: id, verdict: feedback.verdicts[id] === v ? null : v })}
            >
              {v}
            </button>
          ))}
          {day === malaysia() && (
            <button aria-pressed={worn} onClick={() => change({ action: "wear", outfitId: id, wornOn: day, worn: !worn })}>
              Wore
            </button>
          )}
          <button
            disabled={saved}
            onClick={() =>
              change({
                action: "save",
                outfit: { id: "my-" + id.toLowerCase(), name: stylist + " · " + day, style: null, pieces },
              })
            }
          >
            {saved ? "Saved" : "Save"}
          </button>
        </footer>
      )}
    </article>
  );
}

function Scores({ looks }: { looks: Look[] }) {
  const { feedback } = useFeedback();
  const [month, setMonth] = useState(malaysia().slice(0, 7));
  const rows = looks.filter((l) => l.day.startsWith(month));
  const worn = rows.filter((l) => feedback.wears.some((w) => w.outfitId === l.id));
  return (
    <>
      <select aria-label="Period" value={month} onChange={(e) => setMonth(e.target.value)}>
        <option value="">All time</option>
        {Array.from(new Set([malaysia().slice(0, 7), ...looks.map((l) => l.day.slice(0, 7))])).map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
      <div className="pair">
        {stylists.map((s) => {
          const picks = rows.filter((l) => l.stylist === s);
          const wins = worn.filter((l) => l.stylist === s).length;
          return (
            <article key={s}>
              <header data-agent={s}>
                <h2>{s}</h2>
                <h1>{worn.length ? Math.round((100 * wins) / worn.length) + "%" : "—"}</h1>Share of worn looks
              </header>
              <section>
                {picks.length} {picks.length === 1 ? "recommendation" : "recommendations"} · {wins} worn
                <p>
                  Likes · {picks.filter((l) => feedback.verdicts[l.id] === "like").length} / Passes ·{" "}
                  {picks.filter((l) => feedback.verdicts[l.id] === "pass").length}
                </p>
              </section>
            </article>
          );
        })}
      </div>
    </>
  );
}

export function Daily({ mode }: { mode: "Today" | "History" | "Scoreboard" }) {
  const [looks, setLooks] = useState<Look[]>();
  const [error, setError] = useState(false);
  const { owner, status, say, change, feedback } = useFeedback();
  const [importing, setImporting] = useState(false);
  async function importDevice() {
    const local = readDevice();
    setImporting(true);
    try {
      for (const outfit of local.saved)
        if (!feedback.saved.some((o) => o.id === outfit.id) && !(await change({ action: "save", outfit }))) return;
      for (const [outfitId, verdict] of Object.entries(local.verdicts))
        if (!feedback.verdicts[outfitId] && !(await change({ action: "verdict", outfitId, verdict }))) return;
      for (const wear of local.wears)
        if (
          !feedback.wears.some((w) => w.outfitId === wear.outfitId && w.wornOn === wear.wornOn) &&
          !(await change({ action: "wear", ...wear, worn: true }))
        )
          return;
      say("Imported this browser’s feedback.");
    } finally {
      setImporting(false);
    }
  }
  useEffect(() => {
    async function load() {
      try {
        const r = await fetch("/api/daily", { cache: "no-store" });
        if (!r.ok) throw Error();
        setLooks(await r.json());
        setError(false);
      } catch {
        setError(true);
      }
    }
    load();
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, []);
  async function login(key: string) {
    const r = await fetch("/api/owner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(key),
    });
    if (r.ok) location.reload();
    else say("Couldn’t sign in.");
  }
  const days = mode === "Today" ? [malaysia()] : Array.from(new Set(looks?.map((l) => l.day)));
  return (
    <div className="daily">
      <div>
        <h1>{mode}</h1>
        <nav className="daily-tabs" aria-label="Daily picks">
          {TABS.map(([label, href]) => (
            <Link key={label} href={href} aria-current={mode === label ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        {error ? (
          <p>
            Daily picks are offline. <Link href="/outfits">Browse outfits</Link>
          </p>
        ) : !looks ? (
          <p>Checking the wardrobe…</p>
        ) : mode === "Scoreboard" ? (
          <Scores looks={looks} />
        ) : !days.length ? (
          <p>No recommendations yet.</p>
        ) : (
          days.map((day) => {
            const picks = looks.filter((l) => l.day === day);
            const first = picks[0];
            return (
              <section key={day}>
                <h3>
                  {new Date(day + "T12:00:00+08:00").toLocaleDateString("en-GB", {
                    dateStyle: "full",
                    timeZone: "Asia/Kuala_Lumpur",
                  })}
                </h3>
                {first ? (
                  <>
                    <p>
                      {first.context.join(" · ")} / {first.weather}
                    </p>
                    {picks.length < 2 && <small>Only one stylist has published.</small>}
                    <div className="pair">
                      {picks.map((l) => (
                        <Card key={l.id} look={l} />
                      ))}
                    </div>
                  </>
                ) : (
                  <p>
                    No picks yet. <Link href="/outfits">Browse outfits</Link>
                  </p>
                )}
              </section>
            );
          })
        )}
        {mode === "Today" && <NewIn />}
        {owner && mode === "Today" && (
          <details>
            <summary>Previous device feedback</summary>
            <p>
              This adds saved outfits, likes, passes and wears from this browser to the public wardrobe. Existing online verdicts
              take priority.
            </p>
            <button disabled={importing} onClick={importDevice}>
              Import device feedback
            </button>
          </details>
        )}
        <aside>
          Weather by <a href="https://open-meteo.com/">Open-Meteo</a>
          {status === "database" &&
            (owner ? (
              <button onClick={() => login("logout")}>Sign out</button>
            ) : (
              <details>
                <summary>Owner sign in</summary>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    login(String(new FormData(e.currentTarget).get("key")));
                  }}
                >
                  <input aria-label="Owner key" type="password" name="key" required />
                  <button>Sign in</button>
                </form>
              </details>
            ))}
        </aside>
      </div>
    </div>
  );
}
