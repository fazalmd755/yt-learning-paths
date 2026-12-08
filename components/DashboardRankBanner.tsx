import Link from "next/link";
import { ArrowRight, Crown, Flame, Trophy } from "lucide-react";
import { formatStudyHoursDecimal, type LeaderboardSummary } from "@/lib/leaderboard";

interface Props {
  leaderboard: LeaderboardSummary;
}

export default function DashboardRankBanner({ leaderboard }: Props) {
  const me = leaderboard.currentUserEntry;
  const topLearners = leaderboard.entries.filter((e) => e.totalSeconds > 0).slice(0, 3);

  return (
    <section
      aria-label="Global Study Rank"
      className="rounded-[22px] border border-neutral-200/90 dark:border-white/10 bg-white dark:bg-[#111114] p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/12 text-amber-600 dark:text-amber-300">
          <Trophy size={20} />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
              Global Study Rank
            </span>
            {me && (
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                #{me.rank} of {leaderboard.totalLearners}
              </span>
            )}
          </div>

          <p className="text-sm font-semibold text-neutral-900 dark:text-zinc-100 mt-0.5 truncate">
            {me ? (
              me.totalSeconds > 0 ? (
                <>
                  {formatStudyHoursDecimal(me.totalSeconds)} studied ·{" "}
                  <span className="text-neutral-500 dark:text-zinc-400 font-normal">
                    {me.rank === 1
                      ? "Leading the public leaderboard"
                      : `${me.rankTier.label} tier`}
                  </span>
                </>
              ) : (
                <>
                  Start watching a lesson to climb from{" "}
                  <span className="text-emerald-600 dark:text-emerald-400">#{me.rank}</span>
                </>
              )
            ) : (
              "See how Watchlify learners rank by study hours"
            )}
          </p>
        </div>
      </div>

      {/* Mini Top 3 Leaders + CTA */}
      <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5">
        {topLearners.length > 0 && (
          <div className="hidden sm:flex items-center gap-1.5">
            {topLearners.map((leader) => (
              <Link
                key={leader.memberCode}
                href="/leaderboard"
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] hover:border-emerald-500/40 px-2.5 py-1 text-[11px] text-neutral-700 dark:text-zinc-300 transition"
                title={`#${leader.rank} ${leader.displayName} — ${formatStudyHoursDecimal(leader.totalSeconds)}`}
              >
                {leader.rank === 1 ? (
                  <Crown size={11} className="text-amber-500 shrink-0" />
                ) : (
                  <span className="font-mono font-bold text-neutral-500 dark:text-zinc-400">
                    #{leader.rank}
                  </span>
                )}
                <span className="max-w-[90px] truncate font-semibold">
                  {leader.displayName}
                </span>
                <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400 font-bold">
                  {formatStudyHoursDecimal(leader.totalSeconds)}
                </span>
                {leader.currentStreak > 0 && (
                  <span className="inline-flex items-center text-[10px] text-amber-500">
                    <Flame size={10} />
                  </span>
                )}
              </Link>
            ))}
          </div>
        )}

        <Link
          href="/leaderboard"
          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 dark:border-white/15 bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-zinc-200 px-4 py-2 text-xs font-semibold !text-white dark:!text-[#09090b] transition shrink-0"
        >
          <span>Public Leaderboard</span>
          <ArrowRight size={13} />
        </Link>
      </div>
    </section>
  );
}
