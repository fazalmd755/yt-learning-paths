"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Crown, Flame, Trophy } from "lucide-react";
import type { LeaderboardSummary } from "@/lib/leaderboard";

function formatCompactHours(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  if (s === 0) return "0.0 hrs";
  if (s < 3600) {
    return `${Math.max(1, Math.round(s / 60))}m`;
  }
  const hrs = s / 3600;
  return `${hrs >= 100 ? Math.round(hrs) : hrs.toFixed(1)} hrs`;
}

export default function LeaderboardHomePreview() {
  const [summary, setSummary] = useState<LeaderboardSummary | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/leaderboard?timeframe=all&limit=3")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LeaderboardSummary | null) => {
        if (active && data && Array.isArray(data.entries)) {
          setSummary(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const topEntries = (summary?.entries ?? []).slice(0, 3);

  return (
    <div className="rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-white/95 dark:bg-[#09090b]/95 shadow-[0_12px_36px_-12px_rgba(15,23,42,0.07)] dark:shadow-none p-5 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/12 text-amber-600 dark:text-amber-300">
            <Trophy size={18} />
          </span>
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-neutral-900 dark:text-[#F4F4F5]">
              Public Study Leaderboard
            </h3>
            <p className="text-xs text-neutral-600 dark:text-[#8B8F9A]">
              Top learners ranked by focused study hours across Watchlify
            </p>
          </div>
        </div>

        <Link
          href="/leaderboard"
          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 dark:border-white/15 bg-neutral-50 dark:bg-white/[0.06] hover:bg-neutral-100 dark:hover:bg-white/[0.12] px-4 py-2 text-xs font-semibold text-neutral-900 dark:text-white transition"
        >
          <span>View All Ranks</span>
          <ArrowRight size={13} />
        </Link>
      </div>

      {topEntries.length > 0 ? (
        <div className="space-y-2">
          {topEntries.map((entry) => (
            <div
              key={entry.memberCode}
              className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200/80 dark:border-white/[0.07] bg-neutral-50/70 dark:bg-white/[0.03] px-3.5 py-2.5"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="inline-flex h-7 min-w-[2rem] items-center justify-center rounded-full border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/[0.05] font-mono text-xs font-bold text-neutral-800 dark:text-zinc-200">
                  {entry.rank === 1 ? (
                    <Crown size={13} className="text-amber-500" />
                  ) : (
                    `#${entry.rank}`
                  )}
                </span>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-semibold text-neutral-900 dark:text-zinc-100 truncate">
                    {entry.displayName}
                  </div>
                  {entry.learningFocus && (
                    <div className="text-[11px] text-neutral-500 dark:text-zinc-400 truncate">
                      {entry.learningFocus}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {entry.currentStreak > 0 && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                    <Flame size={12} /> {entry.currentStreak}d
                  </span>
                )}
                <span className="font-mono text-xs sm:text-sm font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatCompactHours(entry.totalSeconds)}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200/80 dark:border-white/[0.07] bg-neutral-50/70 dark:bg-white/[0.03] px-4 py-3 text-xs text-neutral-600 dark:text-zinc-400">
          <span>Browse live public rankings by study hours, streaks, and completed lessons.</span>
          <Link
            href="/leaderboard"
            className="font-semibold text-emerald-600 dark:text-emerald-400 underline shrink-0"
          >
            Open Leaderboard →
          </Link>
        </div>
      )}
    </div>
  );
}
