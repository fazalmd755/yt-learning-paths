"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlayIcon, ArrowRightIcon } from "./Icons";
import { parseYoutubeInput } from "@/lib/youtube";

export default function HeroUrlInput() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) return;

    setError(null);
    setLoading(true);

    const parsed = parseYoutubeInput(trimmed);
    if (!parsed) {
      setError("Please paste a valid YouTube playlist or video link.");
      setLoading(false);
      return;
    }

    if (parsed.kind === "playlist") {
      // Direct roadmap preview or guest mode
      router.push(`/roadmap/${parsed.id}`);
    } else {
      // Single video in guest workspace
      router.push(`/watch/guest?v=${parsed.id}`);
    }
  };

  return (
    <div className="w-full max-w-xl my-4">
      <form
        onSubmit={handleSubmit}
        className="hero-url-form relative flex flex-row items-center justify-between rounded-full border border-black/10 dark:border-white/15 bg-white/95 dark:bg-zinc-900/95 p-1.5 shadow-xl backdrop-blur-2xl transition-all focus-within:border-emerald-600/50 dark:focus-within:border-emerald-400/50 focus-within:ring-2 focus-within:ring-emerald-500/20"
      >
        <div className="flex flex-1 items-center gap-2.5 pl-3 sm:pl-4 pr-2 min-w-0">
          <PlayIcon size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
          <input
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Paste YouTube link…"
            className="hero-url-raw-input w-full bg-transparent text-xs sm:text-sm text-neutral-900 dark:text-white placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-none min-w-0"
            aria-label="YouTube playlist or video URL"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !url.trim()}
          className="hero-url-submit-btn inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold transition-all active:translate-y-px disabled:opacity-50 disabled:cursor-not-allowed shrink-0 whitespace-nowrap"
        >
          <span className="hidden sm:inline">{loading ? "Opening…" : "Try Workspace"}</span>
          <span className="sm:hidden">{loading ? "…" : "Open"}</span>
          <ArrowRightIcon size={14} className="shrink-0" />
        </button>
      </form>

      {error ? (
        <p role="alert" aria-live="polite" className="mt-2 text-xs text-rose-600 dark:text-rose-400 font-medium">
          {error}
        </p>
      ) : (
        <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400 font-medium">
          Instant guest preview · No login required
        </p>
      )}
    </div>
  );
}
