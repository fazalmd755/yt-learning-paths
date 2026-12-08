import type { Metadata } from "next";
import LeaderboardView from "@/components/LeaderboardView";
import SiteFooter from "@/components/SiteFooter";
import { getPublicLeaderboard, type LeaderboardTimeframe } from "@/lib/leaderboard";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Public Study Leaderboard & Ranks — Watchlify",
  description:
    "Explore the public Watchlify study leaderboard. See all learners ranked by focused study hours, streaks, and completed video lessons.",
  alternates: {
    canonical: "/leaderboard",
  },
  openGraph: {
    title: "Global Study Leaderboard — Watchlify",
    description:
      "Public study hour rankings across all Watchlify learners. Track focused hours and climb the board.",
  },
};

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ timeframe?: string }>;
}) {
  const { timeframe: rawTf } = await searchParams;
  const timeframe: LeaderboardTimeframe =
    rawTf === "month" || rawTf === "week" ? rawTf : "all";

  let currentUserId: string | null = null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    currentUserId = user?.id ?? null;
  } catch {
    currentUserId = null;
  }

  const leaderboard = await getPublicLeaderboard({
    timeframe,
    currentUserId,
  });

  return (
    <main className="min-h-screen bg-transparent">
      <LeaderboardView
        initialData={leaderboard}
        isAuthenticated={Boolean(currentUserId)}
      />
      <SiteFooter />
    </main>
  );
}
