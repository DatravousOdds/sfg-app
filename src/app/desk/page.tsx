import type { Metadata } from "next";
import { Suspense } from "react";
import { DeskSkeleton, DeskView } from "@/components/desk-view";
import { loadDesk } from "@/lib/desk";

export const metadata: Metadata = {
  title: "Desk",
  description: "Current crypto–MOEX spread, the single position, and the session log.",
};

async function DeskBody() {
  const data = await loadDesk();
  return <DeskView data={data} />;
}

export default function DeskPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6">
      <div className="max-w-2xl">
        <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">Desk</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">The book, as of the last quote.</h1>
        <p className="mt-4 text-lg leading-8 text-muted-foreground">
          The settings are the simplified config: USDT/RUB, USDRUBF, one position,
          and the fixed thresholds. Quotes and the log come from Supabase, or from
          a labeled illustration of those rules.
        </p>
      </div>
      <Suspense fallback={<DeskSkeleton />}>
        <DeskBody />
      </Suspense>
    </main>
  );
}
