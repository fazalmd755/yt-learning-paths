"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRightIcon,
  BookOpenIcon,
  CloseIcon,
  CpuIcon,
  GlobeIcon,
  LayersIcon,
  PaletteIcon,
  SearchIcon,
  SmartphoneIcon,
  ZapIcon,
} from "@/components/Icons";
import type { CuratedTrack } from "@/lib/roadmaps";

const CATEGORIES = [
  { id: "all", label: "All Paths", icon: LayersIcon },
  { id: "webdev", label: "Web Dev", icon: GlobeIcon },
  { id: "python", label: "Python & AI", icon: CpuIcon },
  { id: "dsa", label: "DSA & LeetCode", icon: ZapIcon },
  { id: "design", label: "UI/UX Design", icon: PaletteIcon },
  { id: "mobile", label: "Mobile Apps", icon: SmartphoneIcon },
];

export default function RoadmapsClient({ tracks }: { tracks: CuratedTrack[] }) {
  const router = useRouter();
  const [selectedCat, setSelectedCat] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingTrackId, setLoadingTrackId] = useState<string | null>(null);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  const filteredTracks = tracks.filter((track) => {
    const matchesCat = selectedCat === "all" || track.category === selectedCat;
    const matchesSearch =
      searchQuery.trim() === "" ||
      track.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      track.creator.toLowerCase().includes(searchQuery.toLowerCase()) ||
      track.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const handleEnroll = async (track: CuratedTrack) => {
    setEnrollError(null);
    setLoadingTrackId(track.id);
    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: track.playlistUrl }),
      });

      if (res.ok) {
        const data = await res.json();
        router.push(`/courses/${data.courseId}`);
      } else {
        const err = await res.json();
        setEnrollError(err.error || "Could not add course. Please sign in or try again.");
      }
    } catch {
      setEnrollError("Failed to enroll in roadmap. Please check your internet connection and retry.");
    } finally {
      setLoadingTrackId(null);
    }
  };

  return (
    <div className="roadmaps-content-wrap">
      {enrollError && (
        <div
          role="alert"
          aria-live="polite"
          className="mb-4 flex items-center justify-between gap-3 rounded-[14px] border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
          <span>{enrollError}</span>
          <button
            type="button"
            onClick={() => setEnrollError(null)}
            aria-label="Dismiss error"
            className="rounded-md p-1 hover:bg-rose-500/15 transition cursor-pointer"
          >
            <CloseIcon size={15} />
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="roadmaps-toolbar">
        <div className="roadmaps-search-box relative flex items-center">
          <SearchIcon size={15} className="absolute left-3.5 text-neutral-400 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tracks by skill, keyword, or creator…"
            aria-label="Search tracks by skill, keyword, or creator"
            className="roadmaps-search-input !pl-9"
          />
        </div>

        <div className="roadmaps-cat-pills">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={selectedCat === cat.id}
                onClick={() => setSelectedCat(cat.id)}
                className={`roadmap-cat-pill inline-flex items-center gap-1.5 ${selectedCat === cat.id ? "active" : ""}`}
              >
                <Icon size={13} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid of Roadmaps */}
      <div className="roadmaps-grid">
        {filteredTracks.map((track) => {
          const isLoading = loadingTrackId === track.id;

          return (
            <article key={track.id} className="roadmap-card">
              <div className="roadmap-card-top">
                <span className="roadmap-level-tag">{track.level}</span>
                <span className="roadmap-stats-meta">
                  {track.lessonCount} lessons · {track.estimatedHours}
                </span>
              </div>

              <h2 className="roadmap-card-title">{track.title}</h2>
              <p className="roadmap-creator">by {track.creator}</p>
              <p className="roadmap-desc">{track.description}</p>

              <div className="roadmap-tags-wrap">
                {track.tags.map((tag) => (
                  <span key={tag} className="roadmap-tag">
                    #{tag}
                  </span>
                ))}
              </div>

              <div className="roadmap-card-footer flex items-center justify-between gap-2 mt-4 pt-3 border-t border-neutral-200/80 dark:border-white/5">
                <Link
                  href={`/roadmap/${track.id}`}
                  className="text-xs text-neutral-600 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white flex items-center gap-1 transition"
                >
                  <BookOpenIcon size={14} />
                  <span>Syllabus & Share</span>
                </Link>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleEnroll(track)}
                  className="roadmap-enroll-btn"
                >
                  {isLoading ? (
                    "Adding to library…"
                  ) : (
                    <>
                      Add to Library <ArrowRightIcon size={14} />
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {filteredTracks.length === 0 && (
        <div className="roadmaps-empty">
          <p>No roadmaps match your search. Try different keywords or clear your filter.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCat("all");
              setSearchQuery("");
            }}
            className="button-text underline text-emerald-400"
          >
            Reset all filters
          </button>
        </div>
      )}
    </div>
  );
}
