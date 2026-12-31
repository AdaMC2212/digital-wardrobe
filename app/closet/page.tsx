import type { Metadata } from "next";
import { ClosetView } from "@/components/closet-view";

export const metadata: Metadata = { title: "Closet" };

export default async function Page({ searchParams }: { searchParams: Promise<{ item?: string }> }) {
  const { item } = await searchParams;
  return <ClosetView start={item} key={item} />;
}
