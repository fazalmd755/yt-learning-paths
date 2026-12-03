import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, BookOpenIcon, PlayIcon } from "@/components/Icons";
import { CURATED_TRACKS } from "@/lib/roadmaps";
import SiteFooter from "@/components/SiteFooter";
import RoadmapConstellation3D from "@/components/roadmaps/RoadmapConstellation3D";

export const metadata: Metadata = {
  title: "Curated Roadmaps — Watchlify",
  description:
    "Explore community-curated learning roadmaps with complete syllabi, structured lesson sequences, and zero distractions.",
  alternates: {
    canonical: "/roadmaps",
  },
};

export default function RoadmapsPage() {
  return (
    <main className="min-h-screen pt-8 pb-20 px-4 max-w-6xl mx-auto">
      {/* 3D Connected Roadmap Constellation */}
      <RoadmapConstellation3D />

      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-3xl md:text-4xl font-extrabold text-neutral-900 dark:text-zinc-100 tracking-tight">
          Hand-crafted learning roadmaps
        </h1>
        <p className="mt-3 text-sm md:text-base text-neutral-600 dark:text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          Structured tech, engineering, and academic syllabi built from the best free YouTube content.
          Zero algorithmic recommendations, zero clickbait.
        </p>
      </div>

      {/* Grid of all tracks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
        {CURATED_TRACKS.map((track) => (
          <article
            key={track.id}
            className="group relative rounded-2xl border border-neutral-200/80 dark:border-white/10 bg-white/90 dark:bg-zinc-900/60 p-6 backdrop-blur-xl hover:border-neutral-300 dark:hover:border-white/25 transition-all duration-300 flex flex-col justify-between shadow-sm"
          >
            <div>
              {/* Badges & Meta */}
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="rounded-full bg-neutral-100 dark:bg-white/[0.06] border border-neutral-200 dark:border-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-700 dark:text-zinc-300">
                  {track.level}
                </span>
                <span className="text-xs font-medium text-neutral-500 dark:text-zinc-400">
                  {track.lessonCount} videos · <strong className="text-neutral-900 dark:text-zinc-200">{track.estimatedHours}</strong>
                </span>
              </div>

              {/* Title & Creator */}
              <h2 className="text-lg font-bold text-neutral-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-1">
                {track.title}
              </h2>
              <p className="mt-1 text-xs text-neutral-500 dark:text-zinc-400 font-medium">
                Curated syllabus by <span className="text-neutral-700 dark:text-zinc-300">{track.creator}</span>
              </p>

              {/* Description */}
              <p className="mt-3 text-xs text-neutral-600 dark:text-zinc-400 leading-relaxed line-clamp-2">
                {track.description}
              </p>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 mt-4">
                {track.tags.slice(0, 4).map((tag) => (
                  <span
                    key={tag}
                    className="rounded bg-neutral-100 dark:bg-zinc-800/80 px-2 py-0.5 text-[10px] text-neutral-600 dark:text-zinc-400"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 pt-4 border-t border-neutral-200/70 dark:border-white/10 flex items-center justify-between gap-3">
              <Link
                href={`/roadmap/${track.id}`}
                className="text-xs text-neutral-600 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white flex items-center gap-1 transition"
              >
                <BookOpenIcon size={14} />
                <span>View Full Syllabus</span>
              </Link>

              <Link
                href={`/roadmap/${track.id}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-zinc-200 !text-white dark:!text-[#09090b] px-4 py-2 text-xs font-semibold transition"
              >
                <PlayIcon size={12} />
                <span>Start Track</span>
                <ArrowRightIcon size={12} />
              </Link>
            </div>
          </article>
        ))}
      </div>

      <SiteFooter />
    </main>
  );
}
