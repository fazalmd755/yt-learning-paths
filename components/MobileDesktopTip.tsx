"use client";

import { useEffect, useState } from "react";

const DISMISS_KEY = "watchlify_mobile_desktop_tip_dismissed";

export default function MobileDesktopTip() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      // Ignore storage errors
    }

    const check = () => {
      setVisible(window.innerWidth < 768);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  };

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="md:hidden fixed bottom-[76px] left-3 right-3 z-40 mx-auto max-w-md rounded-2xl border border-neutral-200 dark:border-white/15 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md p-3.5 shadow-xl"
    >
      <div className="flex items-start gap-3">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-400"
          aria-hidden="true"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="2" y="4" width="20" height="12" rx="2" />
            <path d="M2 20h20" />
          </svg>
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-neutral-900 dark:text-zinc-100 leading-snug">
            Best experienced on Laptop or Computer
          </p>
          <p className="mt-0.5 text-[11px] text-neutral-600 dark:text-zinc-400 leading-relaxed">
            Watchlify is built for desktop study — open on a laptop or PC for side-by-side video, timestamped notes &amp; full workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss desktop recommendation"
          className="shrink-0 rounded-lg p-1 text-neutral-400 hover:text-neutral-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
