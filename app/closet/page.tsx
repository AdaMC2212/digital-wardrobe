import type { Metadata } from "next";
import { ClosetView } from "@/components/closet-view";

export const metadata: Metadata = { title: "Closet" };

export default async function Page({ searchParams }: { searchParams: Promise<{ item?: string; show?: string }> }) {
  const { item, show } = await searchParams;
  return <ClosetView start={item} fresh={show === "new"} key={`${item}-${show}`} />;
}
