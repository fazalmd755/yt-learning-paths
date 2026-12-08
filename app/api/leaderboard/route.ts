import { NextResponse } from "next/server";
import { getPublicLeaderboard, type LeaderboardTimeframe } from "@/lib/leaderboard";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const clientIp = getClientIp(req);
  const ipLimit = await checkRateLimit(`leaderboard:ip:${clientIp}`, 60, 60);
  if (!ipLimit.success) {
    return NextResponse.json(
      { error: "Too many requests. Please try again in a moment." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(req.url);
  const rawTf = searchParams.get("timeframe");
  const timeframe: LeaderboardTimeframe =
    rawTf === "month" || rawTf === "week" ? rawTf : "all";

  const rawLimit = Number(searchParams.get("limit"));
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(100, Math.floor(rawLimit)) : null;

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

  try {
    const data = await getPublicLeaderboard({ timeframe, currentUserId });
    const entries = limit ? data.entries.slice(0, limit) : data.entries;

    return NextResponse.json(
      {
        ...data,
        entries,
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  } catch (err: any) {
    console.error("Leaderboard API error:", err);
    return NextResponse.json(
      { error: "Unable to load leaderboard right now." },
      { status: 500 }
    );
  }
}
