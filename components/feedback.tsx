"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { currentPieces } from "@/lib/closet";
import type { Change, Feedback, SavedOutfit } from "@/lib/store";

type Status = "loading" | "database" | "device" | "error";
type Value = { owner: boolean; status: Status; feedback: Feedback; change: (change: Change) => Promise<boolean>; say: (message: string) => void };

const EMPTY: Feedback = { verdicts: {}, wears: [], saved: [] };
const KEY = "digital-wardrobe";
const Context = createContext<Value | null>(null);

function apply(feedback: Feedback, change: Change): Feedback {
  switch (change.action) {
    case "verdict": {
      const { [change.outfitId]: _, ...verdicts } = feedback.verdicts;
      return { ...feedback, verdicts: change.verdict ? { ...verdicts, [change.outfitId]: change.verdict } : verdicts };
    }
    case "wear": {
      const wears = feedback.wears.filter((wear) => wear.outfitId !== change.outfitId || wear.wornOn !== change.wornOn);
      return { ...feedback, wears: change.worn ? [{ outfitId: change.outfitId, wornOn: change.wornOn }, ...wears] : wears };
    }
    case "save":
      return { ...feedback, saved: [change.outfit, ...feedback.saved] };
    case "remove": {
      const { [change.outfitId]: _, ...verdicts } = feedback.verdicts;
      return {
        verdicts,
        wears: feedback.wears.filter((wear) => wear.outfitId !== change.outfitId),
        saved: feedback.saved.filter((outfit) => outfit.id !== change.outfitId),
      };
    }
  }
}

const current = (saved: SavedOutfit[]) =>
  saved.flatMap((outfit) => {
    const pieces = currentPieces(outfit.pieces);
    return pieces ? [{ ...outfit, pieces }] : [];
  });

export function readDevice(): Feedback {
  try {
    const stored: Feedback = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
    return { ...stored, saved: current(stored.saved) };
  } catch {
    return EMPTY;
  }
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [owner, setOwner] = useState(false);
  const [status, setStatus] = useState<Status>("loading");
  const [feedback, setFeedback] = useState<Feedback>(EMPTY);
  const [message, setMessage] = useState("");
  const latest = useRef(feedback);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const put = useCallback((next: Feedback) => {
    latest.current = next;
    setFeedback(next);
  }, []);

  const say = useCallback((text: string) => {
    clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(""), 3200);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/state")
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const { database, owner, verdicts, wears, saved } = await response.json();
        if (!active) return;
        setOwner(Boolean(owner));
        put(database ? { verdicts, wears, saved: current(saved) } : readDevice());
        setStatus(database ? "database" : "device");
      })
      .catch(() => active && setStatus("error"));
    return () => {
      active = false;
    };
  }, [put]);

  const change = useCallback(
    async (next: Change) => {
      if (status === "database" && !owner) { say("Sign in on Today to save changes."); return false; }
      if (status === "loading") return false;
      if (status === "error") {
        say("Can’t reach the database. Reload to try again.");
        return false;
      }
      const before = latest.current;
      put(apply(before, next));
      try {
        if (status === "device") {
          localStorage.setItem(KEY, JSON.stringify(latest.current));
        } else {
          const response = await fetch("/api/state", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(next),
          });
          if (!response.ok) throw new Error();
        }
        return true;
      } catch {
        put(before);
        say("That didn’t save. Try again.");
        return false;
      }
    },
    [put, say, status, owner],
  );

  const value = useMemo(() => ({ owner, status, feedback, change, say }), [owner, status, feedback, change, say]);
  return (
    <Context.Provider value={value}>
      {children}
      <p className="toast" role="status" data-open={message ? "" : undefined}>
        {message}
      </p>
    </Context.Provider>
  );
}

export function useFeedback() {
  const value = useContext(Context);
  if (!value) throw new Error("useFeedback needs FeedbackProvider");
  return value;
}

export function today() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
}
