import { Daily } from "@/components/daily";
import { redirect } from "next/navigation";

export default async function Home({ searchParams }: { searchParams: Promise<{ outfit?: string; show?: string }> }) {
  const { outfit, show } = await searchParams;
  if (outfit || show) redirect("/outfits?" + new URLSearchParams(outfit ? { outfit } : { show: show! }));
  return <Daily mode="Today" />;
}
