import { Feed } from "@/components/feed";

export default async function Page({ searchParams }: { searchParams: Promise<{ outfit?: string; show?: string }> }) {
  const { outfit, show } = await searchParams;
  return <Feed start={outfit} saved={show === "saved"} key={`${outfit}-${show}`} />;
}
