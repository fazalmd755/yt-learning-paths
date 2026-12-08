"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Medal,
  Search,
  Share2,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import type {
  LeaderboardSummary,
  LeaderboardTimeframe,
  PublicLeaderboardEntry,
  RankTier,
} from "@/lib/leaderboard";
import { cn, formatDuration } from "@/lib/utils";

interface LeaderboardViewProps {
  initialData: LeaderboardSummary;
  isAuthenticated: boolean;
}

const TIMEFRAME_OPTIONS: Array<{
  id: LeaderboardTimeframe;
  label: string;
  hint: string;
}> = [
  { id: "all", label: "All Time", hint: "Lifetime study hours" },
  { id: "month", label: "This Month", hint: "Last 30 days" },
  { id: "week", label: "This Week", hint: "Last 7 days" },
];

const AVATAR_GRADIENTS = [
  "from-emerald-500 to-teal-600",
  "from-sky-500 to-cyan-600",
  "from-amber-500 to-orange-600",
  "from-violet-500 to-purple-600",
  "from-rose-500 to-pink-600",
  "from-indigo-500 to-blue-600",
];

function getAvatarGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
}

function getTierBadgeClass(tone: RankTier["tone"]): string {
  switch (tone) {
    case "gold":
      return "border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300";
    case "violet":
      return "border-violet-500/35 bg-violet-500/12 text-violet-700 dark:text-violet-300";
    case "emerald":
      return "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300";
    case "sky":
      return "border-sky-500/35 bg-sky-500/12 text-sky-700 dark:text-sky-300";
    case "amber":
      return "border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300";
    case "neutral":
    default:
      return "border-neutral-300/80 dark:border-white/10 bg-neutral-100 dark:bg-white/[0.04] text-neutral-600 dark:text-zinc-400";
  }
}

function formatHoursHeadline(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  if (s === 0) return "0.0 hrs";
  if (s < 3600) {
    const mins = Math.max(1, Math.round(s / 60));
    return `${mins} min`;
  }
  const hrs = s / 3600;
  return `${hrs >= 100 ? hrs.toFixed(0) : hrs.toFixed(1)} hrs`;
}

function formatTotalCommunityHours(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  if (s === 0) return "0 hrs";
  if (s < 3600) {
    return `${Math.max(1, Math.round(s / 60))}m`;
  }
  const hrs = s / 3600;
  return `${hrs >= 100 ? Math.round(hrs) : hrs.toFixed(1)} hrs`;
}

function LearnerAvatar({
  entry,
  size = "md",
}: {
  entry: PublicLeaderboardEntry;
  size?: "sm" | "md" | "lg";
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const sizeClass =
    size === "lg"
      ? "h-14 w-14 text-lg"
      : size === "sm"
      ? "h-8 w-8 text-xs"
      : "h-10 w-10 text-sm";

  const initial =
    entry.displayName.replace(/^Learner #/i, "").trim().charAt(0).toUpperCase() || "L";
  const gradient = getAvatarGradient(entry.memberCode + entry.displayName);

  if (entry.avatarUrl && !imgFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={entry.avatarUrl}
        alt={entry.displayName}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={cn(
          sizeClass,
          "rounded-full object-cover border border-neutral-200 dark:border-white/15 shrink-0 bg-neutral-100 dark:bg-zinc-900"
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        sizeClass,
        "rounded-full bg-gradient-to-br flex items-center justify-center font-bold text-white shrink-0 shadow-xs ring-1 ring-black/5 dark:ring-white/15",
        gradient
      )}
      aria-hidden="true"
    >
      {initial}
    </div>
  );
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span
        className="inline-flex h-8 min-w-[2.25rem] items-center justify-center gap-1 rounded-full border border-amber-400/50 bg-gradient-to-b from-amber-400/25 to-amber-500/10 px-2.5 font-mono text-xs font-extrabold text-amber-600 dark:text-amber-300 shadow-xs"
        title="Rank #1"
      >
        <Crown size={13} className="text-amber-500 dark:text-amber-300 shrink-0" />
        <span>1</span>
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span
        className="inline-flex h-8 min-w-[2.25rem] items-center justify-center gap-1 rounded-full border border-slate-400/45 bg-gradient-to-b from-slate-300/25 to-slate-400/10 px-2.5 font-mono text-xs font-extrabold text-slate-700 dark:text-slate-200"
        title="Rank #2"
      >
        <Medal size={13} className="text-slate-500 dark:text-slate-300 shrink-0" />
        <span>2</span>
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span
        className="inline-flex h-8 min-w-[2.25rem] items-center justify-center gap-1 rounded-full border border-orange-500/40 bg-gradient-to-b from-orange-400/20 to-orange-600/10 px-2.5 font-mono text-xs font-extrabold text-orange-700 dark:text-orange-300"
        title="Rank #3"
      >
        <Medal size={13} className="text-orange-500 dark:text-orange-300 shrink-0" />
        <span>3</span>
      </span>
    );
  }

  return (
    <span className="inline-flex h-8 min-w-[2.25rem] items-center justify-center rounded-full border border-neutral-200 dark:border-white/10 bg-neutral-100/80 dark:bg-white/[0.04] px-2.5 font-mono text-xs font-bold text-neutral-600 dark:text-zinc-300 tabular-nums">
      #{rank}
    </span>
  );
}

export default function LeaderboardView({
  initialData,
  isAuthenticated,
}: LeaderboardViewProps) {
  const [data, setData] = useState<LeaderboardSummary>(initialData);
  const [timeframe, setTimeframe] = useState<LeaderboardTimeframe>(initialData.timeframe);
  const [loadingTimeframe, setLoadingTimeframe] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyActive, setOnlyActive] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleTimeframeChange = async (nextTf: LeaderboardTimeframe) => {
    if (nextTf === timeframe || loadingTimeframe) return;
    setTimeframe(nextTf);
    setLoadingTimeframe(true);
    setFetchError(null);

    try {
      const res = await fetch(`/api/leaderboard?timeframe=${nextTf}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("Could not refresh leaderboard.");
      }
      const nextData: LeaderboardSummary = await res.json();
      setData(nextData);

      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        if (nextTf === "all") url.searchParams.delete("timeframe");
        else url.searchParams.set("timeframe", nextTf);
        window.history.replaceState({}, "", url.toString());
      }
    } catch {
      setFetchError("Unable to switch timeframe right now. Please try again.");
    } finally {
      setLoadingTimeframe(false);
    }
  };

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    const shareUrl = window.location.href;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2200);
      }
    } catch {
      // Fallback ignored
    }
  };

  const scrollToCurrentUser = () => {
    if (typeof document === "undefined") return;
    const el = document.getElementById("leaderboard-current-user-row");
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const maxSeconds = useMemo(() => {
    return data.entries[0]?.totalSeconds ?? 0;
  }, [data.entries]);

  // Top 3 slots only occupied by learners who have logged > 0 seconds in this timeframe
  const podiumSpots = useMemo(() => {
    const activeTop = data.entries.filter((e) => e.totalSeconds > 0).slice(0, 3);
    return [0, 1, 2].map((idx) => ({
      position: idx + 1,
      entry: activeTop[idx] ?? null,
    }));
  }, [data.entries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.entries.filter((entry) => {
      if (onlyActive && entry.totalSeconds <= 0) return false;
      if (!q) return true;
      return (
        entry.displayName.toLowerCase().includes(q) ||
        (entry.learningFocus ?? "").toLowerCase().includes(q) ||
        `#${entry.rank}`.includes(q)
      );
    });
  }, [data.entries, searchQuery, onlyActive]);

  const isCurrentUserInPublicTop = useMemo(() => {
    return data.entries.some((e) => e.isCurrentUser);
  }, [data.entries]);

  const activeTimeframeMeta =
    TIMEFRAME_OPTIONS.find((t) => t.id === timeframe) ?? TIMEFRAME_OPTIONS[0];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 pt-6 pb-20 space-y-6">
      {/* 1. Hero & Share Header */}
      <section className="relative overflow-hidden rounded-[22px] border border-neutral-200/90 dark:border-white/10 bg-white dark:bg-[#111114] p-6 sm:p-8 shadow-sm dark:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.65)]">
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Public Study Rankings · Open to Everyone</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-zinc-100 flex items-center gap-3">
              <span className="inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-300 shrink-0">
                <Trophy size={22} />
              </span>
              <span>Global Study Leaderboard</span>
            </h1>

            <p className="text-sm text-neutral-600 dark:text-zinc-400 leading-relaxed">
              Top {data.publicLimit} learners on Watchlify ranked publicly by verified focused study
              hours. Sign in to view your own live rank inside your account and climb into the Top{" "}
              {data.publicLimit}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 rounded-full border border-neutral-300 dark:border-white/15 bg-neutral-50 dark:bg-white/[0.05] hover:bg-neutral-100 dark:hover:bg-white/[0.1] px-4 py-2.5 text-xs font-semibold text-neutral-800 dark:text-zinc-200 transition cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check size={14} className="text-emerald-500" />
                  <span>Link Copied!</span>
                </>
              ) : (
                <>
                  <Share2 size={14} />
                  <span>Share Public Link</span>
                </>
              )}
            </button>

            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1e3f2d] hover:bg-[#142a1e] dark:bg-emerald-500 dark:hover:bg-emerald-400 px-5 py-2.5 text-xs font-bold !text-white dark:!text-[#09090b] transition"
              >
                <span>Study Now</span>
                <ArrowRight size={14} />
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1e3f2d] hover:bg-[#142a1e] dark:bg-emerald-500 dark:hover:bg-emerald-400 px-5 py-2.5 text-xs font-bold !text-white dark:!text-[#09090b] transition"
              >
                <span>Join &amp; Track Hours</span>
                <ArrowRight size={14} />
              </Link>
            )}
          </div>
        </div>

        {/* Community KPI Strip */}
        <div className="relative z-10 mt-6 pt-5 border-t border-neutral-200/80 dark:border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-neutral-50/80 dark:bg-white/[0.03] p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
              <Users size={13} className="text-emerald-600 dark:text-emerald-400" />
              <span>Public Board</span>
            </div>
            <div className="mt-1 font-mono text-xl font-extrabold text-neutral-900 dark:text-white tabular-nums">
              Top {data.entries.length}
            </div>
          </div>

          <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-neutral-50/80 dark:bg-white/[0.03] p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
              <Clock size={13} className="text-sky-600 dark:text-sky-400" />
              <span>Community Study</span>
            </div>
            <div className="mt-1 font-mono text-xl font-extrabold text-neutral-900 dark:text-white tabular-nums">
              {formatTotalCommunityHours(data.totalStudySeconds)}
            </div>
          </div>

          <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-neutral-50/80 dark:bg-white/[0.03] p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
              <Sparkles size={13} className="text-violet-600 dark:text-violet-400" />
              <span>Active Studiers</span>
            </div>
            <div className="mt-1 font-mono text-xl font-extrabold text-neutral-900 dark:text-white tabular-nums">
              {data.activeLearners}
            </div>
          </div>

          <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-neutral-50/80 dark:bg-white/[0.03] p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
              <Flame size={13} className="text-amber-500" />
              <span>Top Streak</span>
            </div>
            <div className="mt-1 font-mono text-xl font-extrabold text-neutral-900 dark:text-white tabular-nums">
              {data.topStreak}d
            </div>
          </div>
        </div>
      </section>

      {/* 2. Personal Rank Spotlight (Logged in) or Public Guest Invite */}
      {data.currentUserEntry ? (
        <section className="rounded-[22px] border border-emerald-500/35 bg-emerald-500/[0.07] dark:bg-emerald-500/[0.08] p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <RankBadge rank={data.currentUserEntry.rank} />
            <LearnerAvatar entry={data.currentUserEntry} size="md" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-neutral-900 dark:text-white truncate">
                  Your Rank: #{data.currentUserEntry.rank} of {data.totalLearners}
                </span>
                <span
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                    getTierBadgeClass(data.currentUserEntry.rankTier.tone)
                  )}
                >
                  {data.currentUserEntry.rankTier.label}
                </span>
              </div>
              <p className="text-xs text-neutral-600 dark:text-zinc-300 mt-0.5">
                <strong>{formatHoursHeadline(data.currentUserEntry.totalSeconds)}</strong>{" "}
                ({formatDuration(data.currentUserEntry.totalSeconds)}) studied{" "}
                {timeframe === "all" ? "overall" : activeTimeframeMeta.hint.toLowerCase()}
                {data.currentUserEntry.rank === 1 && data.currentUserEntry.totalSeconds > 0
                  ? " · You are leading the board!"
                  : !isCurrentUserInPublicTop && data.currentUserTop100GapSeconds !== null
                  ? ` · Study ${formatDuration(data.currentUserTop100GapSeconds)} more to enter Top ${data.publicLimit}`
                  : data.currentUserNextRankGap
                  ? ` · ${formatDuration(data.currentUserNextRankGap.secondsNeeded)} away from #${data.currentUserNextRankGap.targetRank}`
                  : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!data.currentUserEntry.hasCustomName && (
              <Link
                href="/settings"
                className="rounded-full border border-neutral-300 dark:border-white/15 bg-white dark:bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-neutral-800 dark:text-zinc-200 hover:border-emerald-500 transition"
              >
                Add Display Name →
              </Link>
            )}
            {isCurrentUserInPublicTop ? (
              <button
                type="button"
                onClick={scrollToCurrentUser}
                className="rounded-full border border-emerald-600/30 dark:border-emerald-400/30 bg-white/80 dark:bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200 hover:bg-white dark:hover:bg-emerald-500/25 transition cursor-pointer"
              >
                Locate My Row ↓
              </button>
            ) : (
              <span className="rounded-full border border-neutral-300/80 dark:border-white/15 bg-white/70 dark:bg-white/[0.06] px-3 py-1.5 text-[11px] font-semibold text-neutral-700 dark:text-zinc-300">
                Visible only to you (Outside Top {data.publicLimit})
              </span>
            )}
          </div>
        </section>
      ) : (
        <section className="rounded-[22px] border border-neutral-200/90 dark:border-white/10 bg-white/90 dark:bg-[#111114]/90 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs sm:text-sm text-neutral-600 dark:text-zinc-300">
            <strong className="text-neutral-900 dark:text-white">
              Public Top {data.publicLimit}:
            </strong>{" "}
            Only the Top {data.publicLimit} learners are displayed publicly. Sign in with Google to
            see your personal rank in your account.
          </div>
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-zinc-200 px-4 py-2 text-xs font-semibold !text-white dark:!text-[#09090b] transition shrink-0"
          >
            <span>Sign in to Compete</span>
            <ArrowRight size={13} />
          </Link>
        </section>
      )}

      {/* 3. Top 3 Champions Podium */}
      {searchQuery.trim() === "" && (
        <section aria-label="Top 3 Study Leaders">
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Crown size={15} className="text-amber-500" />
              <span>Top 3 Study Leaders ({activeTimeframeMeta.label})</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {podiumSpots.map(({ position, entry }) => {
              const isGold = position === 1;
              const isSilver = position === 2;
              const podiumStyle = isGold
                ? "border-amber-400/50 bg-gradient-to-b from-amber-500/[0.09] via-white to-white dark:from-amber-500/[0.12] dark:via-[#111114] dark:to-[#111114] md:-translate-y-1 shadow-md"
                : isSilver
                ? "border-slate-300/80 dark:border-slate-400/30 bg-gradient-to-b from-slate-400/[0.08] via-white to-white dark:from-slate-400/[0.08] dark:via-[#111114] dark:to-[#111114]"
                : "border-orange-300/80 dark:border-orange-500/30 bg-gradient-to-b from-orange-500/[0.07] via-white to-white dark:from-orange-500/[0.08] dark:via-[#111114] dark:to-[#111114]";

              if (!entry) {
                return (
                  <div
                    key={position}
                    className="rounded-[22px] border border-dashed border-neutral-300 dark:border-white/10 bg-white/50 dark:bg-[#111114]/50 p-5 flex flex-col items-center justify-center text-center min-h-[188px]"
                  >
                    <RankBadge rank={position} />
                    <p className="mt-3 text-sm font-semibold text-neutral-700 dark:text-zinc-300">
                      Open #{position} Podium Spot
                    </p>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-zinc-500">
                      Study a lesson in {activeTimeframeMeta.label.toLowerCase()} to claim this
                      rank.
                    </p>
                  </div>
                );
              }

              return (
                <article
                  key={entry.memberCode}
                  className={cn(
                    "rounded-[22px] border p-5 flex flex-col justify-between transition-all",
                    podiumStyle,
                    entry.isCurrentUser && "ring-2 ring-emerald-500/50"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <RankBadge rank={entry.rank} />
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                          getTierBadgeClass(entry.rankTier.tone)
                        )}
                      >
                        {entry.rankTier.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-3.5">
                      <LearnerAvatar entry={entry} size="lg" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-base font-bold text-neutral-900 dark:text-white truncate">
                            {entry.displayName}
                          </h3>
                          {entry.isCurrentUser && (
                            <span className="rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                              You
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-zinc-400 truncate mt-0.5">
                          {entry.learningFocus || `${entry.coursesCount} courses enrolled`}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-neutral-200/70 dark:border-white/10 flex items-end justify-between gap-3">
                    <div>
                      <div className="text-[10.5px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
                        Study Time
                      </div>
                      <div className="font-mono text-2xl font-extrabold text-neutral-900 dark:text-white tabular-nums leading-tight">
                        {formatHoursHeadline(entry.totalSeconds)}
                      </div>
                      <div className="text-[11px] font-mono text-neutral-500 dark:text-zinc-400">
                        {formatDuration(entry.totalSeconds)} exact
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 text-[11px] text-neutral-600 dark:text-zinc-400">
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                        <Flame size={12} /> {entry.currentStreak}d streak
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 size={12} className="text-emerald-500" />
                        {entry.completedVideos} lessons
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Controls Toolbar: Timeframe, Search & Filter */}
      <section className="rounded-[22px] border border-neutral-200/90 dark:border-white/10 bg-white dark:bg-[#111114] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
          {/* Timeframe Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {TIMEFRAME_OPTIONS.map((opt) => {
              const active = timeframe === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={loadingTimeframe}
                  onClick={() => handleTimeframeChange(opt.id)}
                  className={cn(
                    "rounded-full px-4 py-2 text-xs font-semibold border transition cursor-pointer disabled:opacity-60",
                    active
                      ? "bg-[#1e3f2d] border-[#1e3f2d] !text-white dark:bg-emerald-500 dark:border-emerald-500 dark:!text-[#09090b] shadow-xs"
                      : "bg-neutral-50 dark:bg-white/[0.04] border-neutral-200 dark:border-white/10 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-white/[0.08]"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setOnlyActive((prev) => !prev)}
              className={cn(
                "rounded-full px-3.5 py-2 text-xs font-semibold border transition cursor-pointer",
                onlyActive
                  ? "border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-sky-300"
                  : "bg-neutral-50 dark:bg-white/[0.04] border-neutral-200 dark:border-white/10 text-neutral-600 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white"
              )}
            >
              {onlyActive ? "Showing Studied > 0m" : `Top ${data.entries.length} Public`}
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full lg:w-72">
            <Search
              size={14}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search learner or focus..."
              aria-label="Search learners on leaderboard"
              className="w-full rounded-full border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-zinc-950/70 pl-9 pr-4 py-2 text-xs text-neutral-900 dark:text-zinc-100 placeholder-neutral-500 dark:placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {fetchError && (
          <p className="text-xs text-rose-600 dark:text-rose-400 px-1">{fetchError}</p>
        )}

        {/* 5. Rankwise Table (Desktop) & Cards (Mobile) */}
        {loadingTimeframe ? (
          <div className="py-12 text-center text-xs text-neutral-500 dark:text-zinc-400">
            Updating {activeTimeframeMeta.label.toLowerCase()} rankings...
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-semibold text-neutral-800 dark:text-zinc-200">
              No learners match your filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setOnlyActive(false);
              }}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 underline cursor-pointer"
            >
              Show all ranked users
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200/80 dark:border-white/10 text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
                  <th className="py-3 pl-2 pr-3 w-20">Rank</th>
                  <th className="py-3 px-3">Learner</th>
                  <th className="py-3 px-3">Study Time</th>
                  <th className="py-3 px-3 hidden sm:table-cell">Streak</th>
                  <th className="py-3 px-3 hidden md:table-cell">Active Days</th>
                  <th className="py-3 pl-3 pr-2 text-right hidden sm:table-cell">Lessons</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/60 dark:divide-white/[0.06]">
                {filteredEntries.map((entry) => {
                  const pctOfLeader =
                    maxSeconds > 0 && entry.totalSeconds > 0
                      ? Math.max(3, Math.round((entry.totalSeconds / maxSeconds) * 100))
                      : 0;

                  return (
                    <tr
                      key={entry.memberCode}
                      id={entry.isCurrentUser ? "leaderboard-current-user-row" : undefined}
                      className={cn(
                        "transition-colors",
                        entry.isCurrentUser
                          ? "bg-emerald-500/[0.08] dark:bg-emerald-500/[0.1]"
                          : "hover:bg-neutral-50/90 dark:hover:bg-white/[0.025]"
                      )}
                    >
                      {/* Rank */}
                      <td className="py-3.5 pl-2 pr-3 align-middle">
                        <RankBadge rank={entry.rank} />
                      </td>

                      {/* Learner */}
                      <td className="py-3.5 px-3 align-middle">
                        <div className="flex items-center gap-3 min-w-0">
                          <LearnerAvatar entry={entry} size="md" />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-bold text-neutral-900 dark:text-zinc-100 truncate max-w-[180px] sm:max-w-[260px]">
                                {entry.displayName}
                              </span>
                              {entry.isCurrentUser && (
                                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                  You
                                </span>
                              )}
                              <span
                                className={cn(
                                  "hidden sm:inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                                  getTierBadgeClass(entry.rankTier.tone)
                                )}
                              >
                                {entry.rankTier.label}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-neutral-500 dark:text-zinc-400 mt-0.5">
                              {entry.learningFocus ? (
                                <span className="truncate max-w-[200px]">
                                  {entry.learningFocus}
                                </span>
                              ) : (
                                <span>
                                  {entry.coursesCount > 0
                                    ? `${entry.coursesCount} ${
                                        entry.coursesCount === 1 ? "course" : "courses"
                                      }`
                                    : "Watchlify Learner"}
                                </span>
                              )}
                              <span className="sm:hidden inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                                • 🔥 {entry.currentStreak}d
                              </span>
                              {entry.isCurrentUser && !entry.hasCustomName && (
                                <Link
                                  href="/settings"
                                  className="text-emerald-600 dark:text-emerald-400 underline"
                                >
                                  Set name
                                </Link>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Study Hours */}
                      <td className="py-3.5 px-3 align-middle min-w-[130px] sm:min-w-[180px]">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={cn(
                              "font-mono text-sm font-extrabold tabular-nums",
                              entry.totalSeconds > 0
                                ? "text-neutral-900 dark:text-white"
                                : "text-neutral-400 dark:text-zinc-500"
                            )}
                          >
                            {formatHoursHeadline(entry.totalSeconds)}
                          </span>
                          <span className="font-mono text-[11px] text-neutral-500 dark:text-zinc-400 hidden sm:inline tabular-nums">
                            {entry.totalSeconds > 0 ? formatDuration(entry.totalSeconds) : "0m"}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full rounded-full bg-neutral-200/80 dark:bg-white/[0.07] overflow-hidden">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all duration-500",
                              entry.rank === 1
                                ? "bg-gradient-to-r from-amber-400 to-emerald-500"
                                : entry.totalSeconds > 0
                                ? "bg-emerald-500"
                                : "bg-transparent"
                            )}
                            style={{ width: `${pctOfLeader}%` }}
                          />
                        </div>
                      </td>

                      {/* Streak */}
                      <td className="py-3.5 px-3 align-middle hidden sm:table-cell">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-semibold tabular-nums",
                            entry.currentStreak > 0
                              ? "bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25"
                              : "text-neutral-500 dark:text-zinc-500"
                          )}
                        >
                          <Flame
                            size={12}
                            className={
                              entry.currentStreak > 0
                                ? "text-amber-500"
                                : "text-neutral-400 dark:text-zinc-600"
                            }
                          />
                          {entry.currentStreak}d
                        </span>
                      </td>

                      {/* Active Days */}
                      <td className="py-3.5 px-3 align-middle hidden md:table-cell">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-neutral-600 dark:text-zinc-300 tabular-nums">
                          <Calendar size={12} className="text-neutral-400" />
                          {entry.activeDays}d
                        </span>
                      </td>

                      {/* Completed Videos */}
                      <td className="py-3.5 pl-3 pr-2 align-middle text-right hidden sm:table-cell">
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-neutral-700 dark:text-zinc-300 tabular-nums">
                          <CheckCircle2
                            size={12}
                            className={
                              entry.completedVideos > 0
                                ? "text-emerald-500"
                                : "text-neutral-400 dark:text-zinc-600"
                            }
                          />
                          {entry.completedVideos}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footnote on fair tracking */}
        <div className="pt-3 border-t border-neutral-200/70 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-zinc-400">
          <span>
            Only the Top {data.publicLimit} learners appear publicly. Other users see their own rank
            privately inside their account.
          </span>
          <span className="font-mono">
            Showing {filteredEntries.length} of Top {data.entries.length}
          </span>
        </div>
      </section>
    </div>
  );
}
