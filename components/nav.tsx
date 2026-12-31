"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [
  ["/", "Today"],
  ["/outfits", "Outfits"],
  ["/history", "History"],
  ["/scoreboard", "Scoreboard"],
  ["/closet", "Closet"],
  ["/build", "Build"],
  ["/gaps", "Gaps"],
] as const;

/** The tabs hang from a rail, and the open one hangs lowest. */
export function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      {PAGES.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
