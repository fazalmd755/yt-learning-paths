"use client";

import Link from "next/link";
import { useState, useEffect, useMemo } from "react";
import VideoNotes, { type VideoNote } from "./VideoNotes";
import AiStudyAssist from "./AiStudyAssist";
import VideoDescription from "./VideoDescription";
import { SparklesIcon } from "./Icons";
import { formatDuration } from "@/lib/utils";

export interface WatchLessonItem {
  id: string;
  youtube_video_id: string;
  title: string;
  thumbnail_url?: string | null;
  duration_seconds?: number;
  status: "completed" | "in_progress" | "not_started" | string;
  last_position?: number;
  position: number;
}

type Tab = "content" | "notes" | "ai" | "quiz";

interface Props {
  userId: string;
  courseId: string;
  courseTitle?: string;
  videoId: string;
  youtubeVideoId?: string;
  videoTitle: string;
  durationSeconds: number;
  description: string;
  notes: VideoNote[];
  channelTitle?: string | null;
  watchBaseHref?: string;
  lessons?: WatchLessonItem[];
  onCollapseSidebar?: () => void;
}

export default function WatchStudyPanel({
  userId,
  courseId,
  courseTitle,
  videoId,
  youtubeVideoId,
  videoTitle,
  durationSeconds,
  description,
  notes,
  channelTitle,
  watchBaseHref,
  lessons = [],
  onCollapseSidebar,
}: Props) {
  const hasLessons = lessons.length > 0;
  const [activeTab, setActiveTab] = useState<Tab>(hasLessons ? "content" : "notes");
  const [reversed, setReversed] = useState(false);
  const [aiSubTabRequest, setAiSubTabRequest] = useState<{
    tab: "ask" | "summary" | "quiz";
    seq: number;
  }>({ tab: "ask", seq: 0 });

  // Listen for global custom events from Player to open AI Tutor or Quiz
  useEffect(() => {
    const handleOpenAi = (e: Event) => {
      const custom = e as CustomEvent<{ action?: string }>;
      if (custom.detail?.action === "quiz") {
        setActiveTab("quiz");
        setAiSubTabRequest((prev) => ({ tab: "quiz", seq: prev.seq + 1 }));
      } else {
        setActiveTab("ai");
      }
      const panel = document.querySelector(".watch-study-panel");
      if (panel) {
        panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    };

    window.addEventListener("watchlify-open-ai-tutor", handleOpenAi);
    return () => window.removeEventListener("watchlify-open-ai-tutor", handleOpenAi);
  }, []);

  const completedCount = useMemo(
    () => lessons.filter((l) => l.status === "completed").length,
    [lessons]
  );
  const completionPct = hasLessons
    ? Math.round((completedCount / lessons.length) * 100)
    : 0;

  const displayedLessons = useMemo(() => {
    if (!reversed) return lessons;
    return [...lessons].reverse();
  }, [lessons, reversed]);

  const baseHref = watchBaseHref ?? `/watch/${courseId}`;

  return (
    <aside className="watch-study-panel relative flex flex-col h-full overflow-hidden">
      {/* Top Tab Bar (SyncStudy 4-Column Segmented Style) */}
      <div
        className="flex items-center justify-between gap-2 border-b border-neutral-200/80 dark:border-white/10 bg-neutral-50/80 dark:bg-[#111714]/80 p-2.5 shrink-0"
        role="tablist"
        aria-label="Course study panel"
      >
        <div
          className={`grid ${
            hasLessons ? "grid-cols-4" : "grid-cols-3"
          } gap-1 bg-neutral-100/90 dark:bg-[#0d1210] border border-neutral-200/80 dark:border-white/10 rounded-xl p-1 flex-1`}
        >
          {hasLessons && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "content"}
              onClick={() => setActiveTab("content")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === "content"
                  ? "bg-white dark:bg-[#1d2622] text-neutral-900 dark:text-white shadow-xs border border-neutral-200/70 dark:border-white/10"
                  : "text-neutral-500 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-zinc-200 hover:bg-white/50 dark:hover:bg-white/5"
              }`}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="8" y1="6" x2="21" y2="6" />
                <line x1="8" y1="12" x2="21" y2="12" />
                <line x1="8" y1="18" x2="21" y2="18" />
                <line x1="3" y1="6" x2="3.01" y2="6" />
                <line x1="3" y1="12" x2="3.01" y2="12" />
                <line x1="3" y1="18" x2="3.01" y2="18" />
              </svg>
              <span>Content</span>
            </button>
          )}

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "notes"}
            onClick={() => setActiveTab("notes")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === "notes"
                ? "bg-white dark:bg-[#1d2622] text-neutral-900 dark:text-white shadow-xs border border-neutral-200/70 dark:border-white/10"
                : "text-neutral-500 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-zinc-200 hover:bg-white/50 dark:hover:bg-white/5"
            }`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            <span>Notes</span>
            {notes.length > 0 && (
              <span className="rounded-full bg-neutral-200/80 dark:bg-white/10 px-1.5 py-0.2 text-[10px] font-mono font-bold text-neutral-700 dark:text-zinc-300">
                {notes.length}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "ai"}
            onClick={() => {
              setActiveTab("ai");
              setAiSubTabRequest((prev) => ({ tab: "ask", seq: prev.seq + 1 }));
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer border ${
              activeTab === "ai"
                ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/45 shadow-[0_0_12px_rgba(16,185,129,0.16)]"
                : "text-emerald-600/90 dark:text-emerald-400/90 bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/25 shadow-[0_0_10px_rgba(16,185,129,0.1)]"
            }`}
          >
            <SparklesIcon size={12} />
            <span>AI Tutor</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "quiz"}
            onClick={() => {
              setActiveTab("quiz");
              setAiSubTabRequest((prev) => ({ tab: "quiz", seq: prev.seq + 1 }));
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer border ${
              activeTab === "quiz"
                ? "bg-purple-500/20 text-purple-600 dark:text-purple-400 border-purple-500/45 shadow-[0_0_12px_rgba(168,85,247,0.16)]"
                : "text-purple-600/90 dark:text-purple-400/90 bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/25"
            }`}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>Quiz</span>
          </button>
        </div>

        {onCollapseSidebar && (
          <button
            type="button"
            onClick={onCollapseSidebar}
            title="Hide sidebar (Focus View)"
            aria-label="Hide sidebar"
            className="hidden lg:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-neutral-200/80 dark:border-white/10 bg-white dark:bg-[#1d2622] text-neutral-500 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white transition cursor-pointer"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <line x1="15" y1="3" x2="15" y2="21" />
              <path d="m9 10 2 2-2 2" />
            </svg>
          </button>
        )}
      </div>

      {/* Tab Content */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {activeTab === "content" && hasLessons && (
          <div className="flex flex-col h-full min-h-0">
            {/* Course Content Header & Progress */}
            <div className="border-b border-neutral-200/70 dark:border-white/10 px-4 py-3.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-neutral-900 dark:text-zinc-100">
                    Course Content
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/25 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    {lessons.length} Videos
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setReversed((r) => !r)}
                  className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-neutral-600 dark:text-zinc-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 transition cursor-pointer"
                  title="Reverse lesson order"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m3 16 4 4 4-4" />
                    <path d="M7 20V4" />
                    <path d="m21 8-4-4-4 4" />
                    <path d="M17 4v16" />
                  </svg>
                  <span>Reorder</span>
                </button>
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[11px] font-medium text-neutral-500 dark:text-zinc-400">
                <span>
                  <strong className="font-bold text-neutral-800 dark:text-zinc-200">
                    {completionPct}%
                  </strong>{" "}
                  Completed
                </span>
                <span className="font-mono">
                  {completedCount} / {lessons.length} videos
                </span>
              </div>

              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>

            {/* Scrollable Lesson List */}
            <div className="flex-1 overflow-y-auto divide-y divide-neutral-100 dark:divide-white/5 p-2 pb-20 space-y-1">
              {displayedLessons.map((lesson) => {
                const isActive = lesson.id === videoId;
                const isDone = lesson.status === "completed";
                const thumbSrc =
                  lesson.thumbnail_url ||
                  `https://i.ytimg.com/vi/${lesson.youtube_video_id}/mqdefault.jpg`;
                const progressPct =
                  isDone
                    ? 100
                    : lesson.duration_seconds && lesson.last_position
                    ? Math.min(
                        100,
                        Math.round((lesson.last_position / lesson.duration_seconds) * 100)
                      )
                    : 0;

                return (
                  <Link
                    key={lesson.id}
                    href={`${baseHref}/${lesson.id}`}
                    className={`group flex items-start gap-2.5 rounded-xl p-2 transition-all border ${
                      isActive
                        ? "border-emerald-400/80 dark:border-emerald-500/50 bg-emerald-50/70 dark:bg-emerald-500/10 shadow-xs"
                        : "border-transparent hover:bg-neutral-50 dark:hover:bg-white/[0.04]"
                    }`}
                  >
                    {/* Completion Circle */}
                    <span
                      className={`mt-3 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        isDone
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : isActive
                          ? "border-emerald-500 bg-white dark:bg-zinc-900"
                          : "border-neutral-300 dark:border-zinc-600 group-hover:border-emerald-400"
                      }`}
                      aria-label={isDone ? "Completed" : "Not completed"}
                    >
                      {isDone ? (
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      ) : isActive ? (
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      ) : null}
                    </span>

                    {/* Thumbnail with Duration Badge */}
                    <div className="relative w-[88px] aspect-video shrink-0 overflow-hidden rounded-lg bg-neutral-900 border border-black/10 dark:border-white/10">
                      <img
                        src={thumbSrc}
                        alt={lesson.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                      {lesson.duration_seconds ? (
                        <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.2 font-mono text-[9.5px] font-semibold text-white">
                          {formatDuration(lesson.duration_seconds)}
                        </span>
                      ) : null}
                    </div>

                    {/* Title & Mini Progress */}
                    <div className="min-w-0 flex-1 py-0.5">
                      <p
                        className={`text-xs font-semibold leading-snug line-clamp-2 ${
                          isActive
                            ? "text-emerald-800 dark:text-emerald-300"
                            : "text-neutral-800 dark:text-zinc-200 group-hover:text-neutral-950 dark:group-hover:text-white"
                        }`}
                      >
                        {lesson.title}
                      </p>

                      {(isActive || progressPct > 0) && (
                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="h-1 flex-1 overflow-hidden rounded-full bg-neutral-200/80 dark:bg-white/10">
                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all"
                              style={{ width: `${Math.max(progressPct, isActive ? 8 : 0)}%` }}
                            />
                          </div>
                          {isActive && (
                            <span className="text-[9.5px] font-bold text-emerald-600 dark:text-emerald-400">
                              Playing
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === "notes" && (
          <div className="flex-1 overflow-y-auto pb-20">
            <VideoNotes
              userId={userId}
              courseId={courseId}
              videoId={videoId}
              youtubeVideoId={youtubeVideoId}
              videoTitle={videoTitle}
              description={description}
              courseTitle={courseTitle}
              durationSeconds={durationSeconds}
              notes={notes}
              watchBaseHref={watchBaseHref}
            />
          </div>
        )}

        <div
          className={
            activeTab === "ai" || activeTab === "quiz"
              ? "flex-1 flex flex-col min-h-0"
              : "hidden"
          }
        >
          <AiStudyAssist
            key={videoId}
            videoId={videoId}
            youtubeVideoId={youtubeVideoId}
            courseTitle={courseTitle}
            videoTitle={videoTitle}
            description={description}
            userId={userId}
            isPanelActive={activeTab === "ai" || activeTab === "quiz"}
            initialTab={activeTab === "quiz" ? "quiz" : "ask"}
            subTabRequest={aiSubTabRequest}
          />
        </div>
      </div>
    </aside>
  );
}
