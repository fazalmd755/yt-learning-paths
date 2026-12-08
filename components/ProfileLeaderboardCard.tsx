import Link from "next/link";
import { ArrowRight, Crown, Flame, Medal, Trophy } from "lucide-react";
import { formatStudyHoursDecimal, type LeaderboardSummary } from "@/lib/leaderboard";
import { formatDuration } from "@/lib/utils";

interface Props {
  leaderboard: LeaderboardSummary;
}

export default function ProfileLeaderboardCard({ leaderboard }: Props) {
  const me = leaderboard.currentUserEntry;
  const topFive = leaderboard.entries.slice(0, 5);

  return (
    <section className="profile-settings-card mt-5" aria-label="Study Rank and Public Leaderboard">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-neutral-200/80 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/12 text-amber-600 dark:text-amber-300">
            <Trophy size={20} />
          </div>
          <div>
            <span className="card-kicker">PUBLIC STUDY RANKINGS</span>
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white leading-tight">
              Your Rank &amp; Global Leaderboard
            </h2>
          </div>
        </div>

        <Link
          href="/leaderboard"
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#1e3f2d] hover:bg-[#142a1e] dark:bg-emerald-500 dark:hover:bg-emerald-400 px-4 py-2 text-xs font-bold !text-white dark:!text-[#09090b] transition shrink-0"
        >
          <span>View Public Top {leaderboard.publicLimit}</span>
          <ArrowRight size={13} />
        </Link>
      </div>

      {/* User's Current Rank Summary */}
      {me && (
        <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.07] dark:bg-emerald-500/[0.08] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-base font-extrabold text-emerald-700 dark:text-emerald-300">
                Rank #{me.rank}
              </span>
              <span className="text-xs text-neutral-600 dark:text-zinc-400">
                of {leaderboard.totalLearners} learners
              </span>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                {me.rankTier.label}
              </span>
            </div>
            <p className="mt-1 text-xs text-neutral-600 dark:text-zinc-300">
              Total focused study: <strong>{formatStudyHoursDecimal(me.totalSeconds)}</strong> (
              {formatDuration(me.totalSeconds)}) ·{" "}
              <span className="text-amber-600 dark:text-amber-400 font-semibold">
                🔥 {me.currentStreak}d streak
              </span>
              {leaderboard.currentUserTop100GapSeconds !== null && (
                <>
                  {" "}
                  ·{" "}
                  <span className="text-neutral-700 dark:text-zinc-200 font-medium">
                    {formatDuration(leaderboard.currentUserTop100GapSeconds)} needed to enter Top{" "}
                    {leaderboard.publicLimit}
                  </span>
                </>
              )}
            </p>
          </div>

          <Link
            href="/leaderboard"
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 underline underline-offset-4 hover:opacity-80"
          >
            Open Top {leaderboard.publicLimit} ↗
          </Link>
        </div>
      )}

      {/* Top 5 Preview List inside Profile */}
      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-zinc-400 px-1">
          <span>Top 5 Leaders by Study Hours</span>
          <span>Public Top {leaderboard.entries.length}</span>
        </div>

        <div className="divide-y divide-neutral-200/70 dark:divide-white/[0.07] rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-neutral-50/70 dark:bg-white/[0.02] overflow-hidden">
          {topFive.map((entry) => (
            <div
              key={entry.memberCode}
              className={`flex items-center justify-between gap-3 px-3.5 py-2.5 ${
                entry.isCurrentUser ? "bg-emerald-500/[0.08]" : ""
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="inline-flex h-7 min-w-[2.1rem] items-center justify-center rounded-full border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/[0.05] font-mono text-xs font-bold text-neutral-800 dark:text-zinc-200">
                  {entry.rank === 1 ? (
                    <Crown size={13} className="text-amber-500" />
                  ) : entry.rank === 2 || entry.rank === 3 ? (
                    <Medal
                      size={13}
                      className={entry.rank === 2 ? "text-slate-400" : "text-orange-500"}
                    />
                  ) : (
                    `#${entry.rank}`
                  )}
                </span>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs sm:text-sm font-semibold text-neutral-900 dark:text-zinc-100 truncate">
                      {entry.displayName}
                    </span>
                    {entry.isCurrentUser && (
                      <span className="rounded-full bg-emerald-500/15 border border-emerald-500/35 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300">
                        You
                      </span>
                    )}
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
                  {formatStudyHoursDecimal(entry.totalSeconds)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
