"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  PlayIcon,
  ArrowRightIcon,
  BookOpenIcon,
  TargetIcon,
  SearchIcon,
  CloseIcon,
  ChevronDownIcon,
  LayersIcon,
} from "@/components/Icons";
import ShareRoadmapButton from "@/components/ShareRoadmapButton";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import { signInWithGoogle } from "@/app/login/actions";

export interface RoadmapLesson {
  id: string;
  youtubeVideoId: string;
  title: string;
  thumbnailUrl: string | null;
  durationSeconds: number;
  position: number;
}

export interface RoadmapModule {
  title: string;
  duration: string;
  lessons: string[];
}

interface Props {
  roadmapId: string;
  title: string;
  creator: string;
  description: string;
  level?: string;
  estimatedHours: string;
  tags?: string[];
  lessons: RoadmapLesson[];
  modules?: RoadmapModule[];
  isAuthenticated: boolean;
}

function formatDuration(seconds: number): string {
  if (!seconds) return "0m";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s > 0 ? `${s}s` : ""}`;
  return `${s}s`;
}

export default function RoadmapPublicClient({
  roadmapId,
  title,
  creator,
  description,
  level = "All Levels",
  estimatedHours,
  tags = [],
  lessons,
  modules,
  isAuthenticated,
}: Props) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [cloning, setCloning] = useState(false);
  const [cloneError, setCloneError] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showStickyCta, setShowStickyCta] = useState(true);
  const [collapsedModules, setCollapsedModules] = useState<Record<number, boolean>>({});

  const toggleModule = (index: number) => {
    setCollapsedModules((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const filteredLessons = lessons.filter(
    (l) =>
      searchQuery.trim() === "" ||
      l.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleClone = async () => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }

    setCloneError(null);
    setCloning(true);
    try {
      const res = await fetch("/api/roadmaps/clone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roadmapId }),
      });

      const data = await res.json();
      if (res.ok && data.redirectUrl) {
        router.push(data.redirectUrl);
      } else {
        setCloneError(data.error || "Failed to clone roadmap. Please try again.");
      }
    } catch {
      setCloneError("Something went wrong while cloning this roadmap. Please try again.");
    } finally {
      setCloning(false);
    }
  };

  return (
    <div className="roadmap-public-wrap max-w-5xl mx-auto px-4 sm:px-6 pt-4 md:pt-8 pb-36 md:pb-24">
      {/* Top Banner Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <Link
          href="/roadmaps"
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-2 -ml-2 text-xs font-medium text-neutral-600 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white transition"
        >
          <span aria-hidden="true">←</span>
          <span>Back to all Roadmaps</span>
        </Link>
        <ShareRoadmapButton
          roadmapId={roadmapId}
          title={title}
          totalDuration={estimatedHours}
          lessonCount={lessons.length}
        />
      </div>

      {/* Hero Header Card */}
      <section className="rounded-[22px] border border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#111114] p-6 sm:p-8 shadow-[0_12px_36px_-12px_rgba(15,23,42,0.08)] dark:shadow-none">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-600/20 dark:border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <LayersIcon size={12} />
            <span>PUBLIC ROADMAP</span>
          </span>
          <span className="rounded-full bg-neutral-100 dark:bg-white/[0.06] border border-neutral-200 dark:border-white/10 px-3 py-1 text-xs font-medium text-neutral-700 dark:text-zinc-300">
            {level}
          </span>
          <span className="rounded-full bg-neutral-100 dark:bg-white/[0.06] border border-neutral-200 dark:border-white/10 px-3 py-1 text-xs font-mono font-medium tabular-nums text-neutral-700 dark:text-zinc-300">
            {lessons.length} Lessons · {estimatedHours}
          </span>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl md:text-[2.25rem] font-bold text-neutral-900 dark:text-zinc-100 tracking-tight leading-[1.15]">
          {title}
        </h1>

        <p className="mt-2.5 text-sm text-emerald-700 dark:text-emerald-400 font-medium">
          Curated syllabus by{" "}
          <span className="text-neutral-800 dark:text-zinc-200 font-semibold">{creator}</span>
        </p>

        <p className="mt-3.5 text-sm text-neutral-600 dark:text-zinc-300 leading-relaxed max-w-3xl">
          {description}
        </p>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-4">
            {tags.map((t) => (
              <span
                key={t}
                className="rounded-full bg-neutral-100 dark:bg-white/[0.05] px-2.5 py-0.5 text-xs text-neutral-600 dark:text-zinc-400 border border-neutral-200/80 dark:border-white/10"
              >
                #{t}
              </span>
            ))}
          </div>
        )}

        {cloneError && (
          <div
            role="alert"
            aria-live="polite"
            className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300"
          >
            <span>{cloneError}</span>
            <button
              type="button"
              onClick={() => setCloneError(null)}
              aria-label="Dismiss error"
              className="rounded-md p-1 hover:bg-rose-500/15 transition cursor-pointer"
            >
              <CloseIcon size={14} />
            </button>
          </div>
        )}

        {/* Action Row */}
        <div className="mt-6 flex flex-wrap items-center gap-3 pt-6 border-t border-neutral-200/80 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={handleClone}
            disabled={cloning}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#09090b] px-6 py-2.5 text-sm font-semibold shadow-sm transition cursor-pointer disabled:opacity-50"
          >
            <TargetIcon size={17} />
            <span>
              {cloning
                ? "Adding to your dashboard..."
                : "Clone & Track this Roadmap on Watchlify"}
            </span>
            <ArrowRightIcon size={15} />
          </button>

          {lessons[0] && (
            <Link
              href={`/watch/guest?v=${lessons[0].youtubeVideoId}&title=${encodeURIComponent(
                lessons[0].title
              )}`}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-neutral-300 dark:border-white/15 bg-neutral-100 hover:bg-neutral-200/80 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-neutral-900 dark:text-zinc-100 px-5 py-2.5 text-sm font-semibold transition"
            >
              <PlayIcon size={14} />
              <span>Try First Lesson in Workspace</span>
            </Link>
          )}
        </div>
      </section>

      {/* Syllabus View Section */}
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                <BookOpenIcon size={20} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Complete Syllabus &amp; Modules</span>
              </h2>
              <span className="rounded-full bg-neutral-100 dark:bg-white/[0.06] border border-neutral-200 dark:border-white/10 px-2.5 py-0.5 text-xs font-mono font-medium tabular-nums text-neutral-600 dark:text-zinc-400">
                {filteredLessons.length}
              </span>
            </div>
            <p className="text-xs text-neutral-600 dark:text-zinc-400 mt-1">
              Structured step-by-step curriculum with zero fluff or clickbait
            </p>
          </div>

          <div className="relative w-full sm:w-72 flex items-center">
            <SearchIcon
              size={15}
              className="absolute left-3.5 text-neutral-400 dark:text-zinc-500 pointer-events-none"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search syllabus lessons..."
              aria-label="Search syllabus lessons"
              className="w-full rounded-xl border border-neutral-300 dark:border-white/10 bg-white dark:bg-[#16161a] !pl-9 pr-3.5 py-2 text-xs text-neutral-900 dark:text-zinc-200 placeholder-neutral-500 dark:placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Curated Module Accordions (if modules defined) */}
        {modules && modules.length > 0 && searchQuery.trim() === "" && (
          <div className="space-y-3 mb-8">
            {modules.map((mod, idx) => {
              const isCollapsed = Boolean(collapsedModules[idx]);
              return (
                <div
                  key={idx}
                  className="rounded-[18px] border border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#111114] overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    aria-expanded={!isCollapsed}
                    onClick={() => toggleModule(idx)}
                    className="w-full flex items-center justify-between gap-3 p-4 text-left transition hover:bg-neutral-50 dark:hover:bg-white/[0.03] cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-xs font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-neutral-900 dark:text-zinc-100 truncate">
                          {mod.title}
                        </h3>
                        <span className="text-xs font-mono tabular-nums text-neutral-600 dark:text-zinc-400">
                          {mod.lessons.length} lessons · {mod.duration}
                        </span>
                      </div>
                    </div>
                    <ChevronDownIcon
                      size={16}
                      className={`text-neutral-500 dark:text-zinc-400 shrink-0 transition-transform ${
                        isCollapsed ? "" : "rotate-180"
                      }`}
                    />
                  </button>

                  {!isCollapsed && (
                    <div className="p-4 pt-2 border-t border-neutral-100 dark:border-white/[0.06] bg-neutral-50/60 dark:bg-[#0d0d10] space-y-1.5">
                      {mod.lessons.map((lessonName, lIdx) => (
                        <div
                          key={lIdx}
                          className="flex items-center gap-2.5 text-xs text-neutral-700 dark:text-zinc-300 py-1.5 px-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/[0.04] transition"
                        >
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                          <span>{lessonName}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Video Lesson Items */}
        {filteredLessons.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-neutral-300 dark:border-white/10 bg-neutral-50/70 dark:bg-white/[0.02] p-8 text-center space-y-3">
            <p className="text-sm text-neutral-600 dark:text-zinc-400">
              No syllabus lessons matched &quot;{searchQuery}&quot;.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 dark:border-white/15 bg-white dark:bg-white/[0.06] px-4 py-1.5 text-xs font-semibold text-neutral-800 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-white/10 transition cursor-pointer"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredLessons.map((lesson, idx) => (
              <div
                key={lesson.id || idx}
                className="flex items-center justify-between gap-3 rounded-[18px] border border-neutral-200/85 dark:border-white/[0.07] bg-white dark:bg-[#111114] p-3 sm:p-3.5 hover:border-neutral-300 dark:hover:border-white/15 transition group shadow-[0_2px_10px_-4px_rgba(15,23,42,0.05)] dark:shadow-none"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 shrink-0 text-center text-xs font-mono font-medium tabular-nums text-neutral-500 dark:text-zinc-400">
                    {String(idx + 1).padStart(2, "0")}
                  </span>

                  {lesson.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={lesson.thumbnailUrl}
                      alt=""
                      loading="lazy"
                      className="w-20 sm:w-24 aspect-video object-cover rounded-lg border border-neutral-200 dark:border-white/10 shrink-0"
                    />
                  ) : (
                    <div className="w-20 sm:w-24 aspect-video bg-neutral-100 dark:bg-zinc-800 rounded-lg border border-neutral-200 dark:border-white/10 flex items-center justify-center shrink-0">
                      <PlayIcon size={14} className="text-neutral-400 dark:text-zinc-500" />
                    </div>
                  )}

                  <div className="min-w-0 space-y-0.5">
                    <h4 className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-zinc-200 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition truncate">
                      {lesson.title}
                    </h4>
                    <span className="block text-xs font-mono tabular-nums text-neutral-500 dark:text-zinc-400">
                      {formatDuration(lesson.durationSeconds)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/watch/guest?v=${lesson.youtubeVideoId}&title=${encodeURIComponent(
                      lesson.title
                    )}`}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-neutral-300/90 dark:border-white/15 bg-neutral-100 hover:bg-neutral-200/80 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] px-3.5 py-1.5 text-xs font-semibold text-neutral-900 dark:text-zinc-100 transition whitespace-nowrap"
                  >
                    <PlayIcon size={11} />
                    <span>Preview</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Floating Bottom Bar for Convenience (clears mobile bottom nav cleanly) */}
      {showStickyCta && (
        <div className="sticky bottom-[78px] md:bottom-4 mt-10 z-20 rounded-[20px] border border-neutral-200/90 dark:border-white/15 bg-white/95 dark:bg-[#111114]/95 px-4 py-3 sm:px-5 sm:py-3.5 backdrop-blur-xl shadow-[0_14px_36px_-10px_rgba(15,23,42,0.14)] dark:shadow-2xl flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h4 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-zinc-100 truncate">
              {title}
            </h4>
            <p className="text-xs text-neutral-600 dark:text-zinc-400 truncate">
              Save to your account with 1-click Google OAuth
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleClone}
              disabled={cloning}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#09090b] px-4 sm:px-5 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <TargetIcon size={15} />
              <span>{cloning ? "Cloning..." : "Clone & Track this Roadmap"}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowStickyCta(false)}
              aria-label="Dismiss bottom clone bar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/10 transition cursor-pointer"
            >
              <CloseIcon size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Auth Modal for Unauthenticated Users */}
      {showAuthModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowAuthModal(false)}
        >
          <div
            className="relative w-full max-w-md rounded-[22px] border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#111114] p-6 shadow-2xl text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowAuthModal(false)}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/10 transition cursor-pointer"
            >
              <CloseIcon size={16} />
            </button>

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 mb-4">
              <TargetIcon size={24} />
            </div>

            <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
              Clone Roadmap to Watchlify
            </h3>
            <p className="mt-2 text-xs text-neutral-600 dark:text-zinc-400 leading-relaxed">
              Create your free Watchlify account with 1 click to save &quot;{title}&quot;, track
              your video progress, auto-resume at the exact second, and take timestamped notes.
            </p>

            <div className="mt-6 space-y-3">
              <form action={signInWithGoogle}>
                <GoogleAuthButton label="Continue with Google" />
              </form>

              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                className="w-full text-xs font-medium text-neutral-600 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-white py-2 transition cursor-pointer"
              >
                Maybe later, keep browsing syllabus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
