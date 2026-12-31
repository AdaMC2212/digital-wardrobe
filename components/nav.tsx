"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [
  ["/", "Today"],
  ["/outfits", "Outfits"],
  ["/closet", "Closet"],
  ["/build", "Build"],
  ["/gaps", "Gaps"],
] as const;

// Reached from inside Today, so its tab stays lit on these pages.
const TODAY = ["/", "/history", "/scoreboard"];

/** The tabs hang from a rail, and the open one hangs lowest. */
export function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      {PAGES.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : href === "/" && TODAY.includes(path) ? "true" : undefined}>
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
