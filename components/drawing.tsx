import type { ReactNode } from "react";
import type { GapKind } from "@/lib/closet";

const shoes: Partial<Record<GapKind, ReactNode>> = {
  sneaker: (
    <>
      <path d="M3 1.2C4.5 3 8.5 3.2 11 .8L13 1c2 3.2 6 4.6 10.5 5.2 3.5.6 5.1 1.6 5.3 3H1.8C1.2 6.5 2.2 4 3 1.2Z" />
      <path d="M1.6 9.2h27.3v1.2q0 1.4-1.4 1.4H3q-1.4 0-1.4-1.4Z" />
      <path className="line" d="m13.2 3.4 2-1.7m0 3 1.8-1.8m.4 2.8 1.6-1.9M3.4 5.2l3.6.3v3.7" />
    </>
  ),
  trainer: (
    <>
      <path d="M3 1.4C4.5 3 8.5 3.2 11 1l2 .1c2 3.2 6 4.8 10.5 5.5 3.3.5 4.9 1.4 5.2 3H1.8C1.2 7 2.2 4 3 1.4Z" />
      <path d="M1.5 9.6h27.4v.8q0 1-1 1H2.5q-1 0-1-1Z" />
      <path className="line" d="M22 6.3c1.6.8 2.2 2 2 3.3M9 9.6l4.6-5.4M12 9.6l4.4-4.2M2.6 4.4l3.2.6-.4 4.6m7.8-6.2 2-1.5m0 2.8 1.8-1.7" />
    </>
  ),
  loafer: (
    <>
      <path d="M3 2.6c3 1.8 6 1.6 9 .2 2 .2 3.5.8 5 1.6 4 .4 9.5 1 11.2 3.8.4.8.2 1.4-.2 1.6H2.4C1.6 7 2 4.4 3 2.6Z" />
      <path d="M2.2 9.8H28v1.1H10.4v1H2.2Z" />
      <path className="line" d="M13 3c1.2 2 2.4 4 1.4 6.8M18 4.7c.7 1.6.7 3.4-.4 5.1M15.2 6h1.8" />
    </>
  ),
};

const others: Partial<Record<GapKind, { box: string; art: ReactNode }>> = {
  shirt: {
    box: "0 0 90 78",
    art: (
      <>
        <path d="M34 5 22 10 5 60l10 3.500 11-26V74q19 3.500 38 0V37.500l11 26L85 60 68 10 56 5Z" />
        <path d="M34 5q11-4.500 22 0l-3.500 10L45 9.500 37.500 15Z" />
        <path className="line" d="M43.500 10.500V75.700M46.500 10.500V75.700M26 37.500 24.500 28M64 37.500 65.500 28M6.300 56.500l9.800 3.500M83.700 56.500 73.900 60M51 27h9v9.500l-4.500 2.500-4.500-2.500Z" />
        <path className="dots" d="M45 20v0M45 31v0M45 42v0M45 53v0M45 64v0" />
      </>
    ),
  },
  vest: {
    box: "0 0 54 62",
    art: (
      <>
        <path d="M15 1.500 8.500 4Q11 17 4.500 25L4 59.500q23 2.500 46 0L49.500 25Q43 17 45.500 4L39 1.500 27 22Z" />
        <path className="line" d="M18.500 1.800 27 16.500 35.500 1.800M4.200 54.500q23 2.500 45.600 0M11.500 5.500q2 12-4 20.500M42.500 5.500q-2 12 4 20.500" />
        <path className="line" d="M17 24q4 3.500 0 7t0 7 0 7 0 7M21 24q-4 3.500 0 7t0 7 0 7 0 7M33 24q4 3.500 0 7t0 7 0 7 0 7M37 24q-4 3.500 0 7t0 7 0 7 0 7" />
      </>
    ),
  },
  blazer: {
    box: "0 0 88 80",
    art: (
      <>
        <path d="M33 4 21 9 5 61l11.500 3.500L25 38l-1.500 37q10 2.500 19.500 1l1-1 1 1q9.500 1.500 19.500-1L63 38l8.500 26.500L83 61 67 9 55 4Z" />
        <path d="M33 4q-4 6-5 11l5.500 3-2.500 4L43.500 45 55 22l-1.500-4L60 15q-1-5-5-11L44 9Z" />
        <path className="line" d="M43.500 45 44 75M25 38l-1-10M63 38l1-10M27.500 53h10v3h-10ZM50.500 53h10v3h-10ZM54 30h7" />
        <path className="dots" d="M47 48v0M47 57v0" />
      </>
    ),
  },
  belt: {
    box: "0 0 17 17",
    art: (
      <>
        <path fillRule="evenodd" d="M8.500 1.500a7 7 0 1 0 .01 0ZM8.500 4.500a4 4 0 1 1-.01 0Z" />
        <path d="M6 .8h5v4.400H6Z" />
        <path className="line" d="M8.500 1.500V4M4 12.600l.8-.8" />
      </>
    ),
  },
  shorts: {
    box: "0 0 60 52",
    art: (
      <>
        <path d="M13 1.500h34L58 47l-24.500 3.500L30 22l-3.500 28.500L2 47Z" />
        <path className="line" d="M11.800 6.500h36.400M30 6.500V22M22 6.500 19.500 24M38 6.500 40.500 24M12.500 8 7.500 19M47.500 8l5 11M2.800 43.500l24 3.500M57.200 43.500 33.200 47" />
      </>
    ),
  },
};

/** An outline for something the owner doesn't have. Dashed, so it never passes for a real piece. */
export function Drawing({ kind }: { kind: GapKind }) {
  const pair = shoes[kind];
  if (pair) {
    return (
      <svg className="drawing small" viewBox="0 0 40 24" aria-hidden="true">
        <g transform="translate(9.500 .5)">{pair}</g>
        <g transform="translate(1 11.300)">{pair}</g>
      </svg>
    );
  }
  const other = others[kind]!;
  return (
    <svg className={kind === "belt" ? "drawing small" : "drawing"} viewBox={other.box} aria-hidden="true">
      {other.art}
    </svg>
  );
}
