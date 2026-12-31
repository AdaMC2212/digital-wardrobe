import type { Metadata } from "next";
import { Builder } from "@/components/builder";

export const metadata: Metadata = { title: "Build" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  return <Builder start={params} key={JSON.stringify(params)} />;
}
