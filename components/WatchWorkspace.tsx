"use client";

import Link from "next/link";
import { useState } from "react";
import Player from "./Player";
import PomodoroTimer from "./PomodoroTimer";
import VideoDescription from "./VideoDescription";
import WatchStudyPanel, { type WatchLessonItem } from "./WatchStudyPanel";
import type { VideoNote } from "./VideoNotes";

interface NavVideo {
  id: string;
  title: string;
}

interface Props {
  userId: string;
  courseId: string;
  courseTitle: string;
  channelTitle?: string | null;
  video: {
    id: string;
    youtube_video_id: string;
    title: string;
    duration_seconds: number;
    embeddable: boolean;
  };
  lessonIndex: number;
  totalLessons: number;
  startAt: number;
  initialStatus: string;
  description: string;
  notes: VideoNote[];
  lessons: WatchLessonItem[];
  prevVideo: NavVideo | null;
  nextVideo: NavVideo | null;
}

export default function WatchWorkspace({
  userId,
  courseId,
  courseTitle,
  channelTitle,
  video,
  lessonIndex,
  totalLessons,
  startAt,
  initialStatus,
  description,
  notes,
  lessons,
  prevVideo,
  nextVideo,
}: Props) {
  const [focusView, setFocusView] = useState(false);
  const [showDescription, setShowDescription] = useState(false);

  return (
    <main className="watch-page !pt-1 !pb-10 lg:!pb-3 lg:h-[calc(100dvh-90px)] lg:overflow-hidden flex flex-col">
      {/* Sub-header Controls Row (Pinned at top) */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 shrink-0 border-b border-neutral-200/70 dark:border-white/10 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none" />
            </svg>
            <span>Videos</span>
            <span className="rounded-full bg-white/25 px-1.5 py-0.2 font-mono text-[10.5px] font-bold">
              {totalLessons}
            </span>
          </span>

          <Link
            href="/planner"
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200/90 dark:border-white/10 bg-white dark:bg-[#141b18] px-3.5 py-1.5 text-xs font-semibold text-neutral-700 dark:text-zinc-300 shadow-2xs hover:bg-neutral-50 dark:hover:bg-white/5 transition"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>Calendar</span>
          </Link>

          <Link
            href={`/courses/${courseId}`}
            className="hidden sm:inline-flex items-center gap-1 rounded-full border border-neutral-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-neutral-600 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white transition max-w-[220px] truncate"
            title={courseTitle}
          >
            <span aria-hidden="true">←</span>
            <span className="truncate">{courseTitle}</span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFocusView((f) => !f)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              focusView
                ? "border-emerald-500/60 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "border-neutral-200/90 dark:border-white/10 bg-white dark:bg-[#141b18] text-neutral-700 dark:text-zinc-300 hover:bg-neutral-50 dark:hover:bg-white/5 shadow-2xs"
            }`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 3H5a2 2 0 0 0-2 2v3" />
              <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
              <path d="M3 16v3a2 2 0 0 0 2 2h3" />
              <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
            </svg>
            <span>{focusView ? "Exit Focus" : "Focus View"}</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace (Locked Split-Scroll on Desktop) */}
      <div
        className={`flex-1 min-h-0 grid gap-5 lg:h-full lg:overflow-hidden ${
          focusView
            ? "grid-cols-1 max-w-5xl w-full mx-auto"
            : "grid-cols-1 lg:grid-cols-[minmax(0,1.72fr)_minmax(340px,1fr)]"
        }`}
      >
        {/* Left Column: Player + Video Details + Pagination */}
        <div className="min-w-0 flex flex-col lg:h-full lg:overflow-y-auto lg:pr-2 space-y-3 pb-4">
          <div className="watch-player !rounded-[20px] !p-2.5 sm:!p-3">
            <Player
              key={video.id}
              userId={userId}
              courseId={courseId}
              videoId={video.id}
              youtubeId={video.youtube_video_id}
              durationSeconds={video.duration_seconds}
              startAt={startAt}
              embeddable={video.embeddable}
              initialStatus={initialStatus}
              nextHref={nextVideo ? `/watch/${courseId}/${nextVideo.id}` : null}
              videoTitle={video.title}
              courseTitle={courseTitle}
            />
          </div>

          {/* Video Metadata Below Player (SyncStudy Style) */}
          <div className="space-y-2.5 px-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 dark:border-emerald-500/25 bg-emerald-50/90 dark:bg-emerald-500/10 px-3 py-1 text-[11.5px] font-semibold text-emerald-700 dark:text-emerald-300">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none" />
              </svg>
              <span>
                Video {lessonIndex + 1} of {totalLessons}
              </span>
            </div>

            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-neutral-900 dark:text-zinc-100 leading-snug">
              {video.title}
            </h1>

            <p className="text-xs sm:text-[13px] font-medium text-neutral-500 dark:text-zinc-400">
              {channelTitle ? (
                <>
                  <span className="text-neutral-700 dark:text-zinc-300 font-semibold">
                    {channelTitle}
                  </span>
                  <span className="mx-1.5">•</span>
                </>
              ) : null}
              <span>Playlist: {courseTitle}</span>
            </p>

            {/* Collapsible Description Toggle */}
            <div>
              <button
                type="button"
                onClick={() => setShowDescription((s) => !s)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200/90 dark:border-white/10 bg-white dark:bg-[#141b18] px-3 py-1.5 text-xs font-semibold text-neutral-700 dark:text-zinc-300 hover:bg-neutral-50 dark:hover:bg-white/5 transition cursor-pointer shadow-2xs"
              >
                <span>{showDescription ? "Hide Description" : "Show Description"}</span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`transition-transform ${showDescription ? "rotate-180" : ""}`}
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              {showDescription && (
                <div className="mt-3 rounded-2xl border border-neutral-200/80 dark:border-white/10 bg-white dark:bg-[#141b18] p-4 shadow-xs">
                  <VideoDescription
                    description={description}
                    channelTitle={channelTitle}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Bottom Pagination */}
          <div className="watch-pagination !mt-3">
            {prevVideo ? (
              <Link href={`/watch/${courseId}/${prevVideo.id}`} className="watch-prev">
                <span aria-hidden="true">←</span>
                <span>
                  <small>PREVIOUS</small> {prevVideo.title}
                </span>
              </Link>
            ) : (
              <span className="watch-prev-placeholder" />
            )}
            {nextVideo ? (
              <Link href={`/watch/${courseId}/${nextVideo.id}`} className="watch-next">
                <span>
                  <small>NEXT</small> {nextVideo.title}
                </span>
                <span aria-hidden="true">→</span>
              </Link>
            ) : (
              <Link
                href={`/courses/${courseId}`}
                className="watch-next watch-course-finish"
              >
                Course complete <span aria-hidden="true">✓</span>
              </Link>
            )}
          </div>
        </div>

        {/* Right Column: SyncStudy Tabbed Study Panel */}
        {!focusView && (
          <div className="min-h-[500px] h-[600px] lg:h-full lg:min-h-0 flex flex-col">
            <WatchStudyPanel
              userId={userId}
              courseId={courseId}
              courseTitle={courseTitle}
              videoId={video.id}
              youtubeVideoId={video.youtube_video_id}
              videoTitle={video.title}
              durationSeconds={video.duration_seconds}
              description={description}
              notes={notes}
              channelTitle={channelTitle}
              lessons={lessons}
              onCollapseSidebar={() => setFocusView(true)}
            />
          </div>
        )}
      </div>

      {/* Bottom-Right Floating Pomodoro Pill */}
      <PomodoroTimer variant="floating" />
    </main>
  );
}
