"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const DISMISS_KEY = "watchlify_mobile_desktop_tip_dismissed";
const WORKSPACE_PREFIXES = ["/watch", "/courses", "/learning-paths", "/study-hubs/"];

export default function MobileDesktopTip() {
  const pathname = usePathname() || "/";
  const [visible, setVisible] = useState(false);

  const isWorkspaceRoute = WORKSPACE_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  useEffect(() => {
    if (!isWorkspaceRoute) {
      setVisible(false);
      return;
    }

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
  }, [isWorkspaceRoute]);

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
      className="md:hidden fixed bottom-[82px] left-3.5 right-3.5 z-40 mx-auto max-w-[390px] rounded-2xl border border-neutral-200 dark:border-white/15 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md px-4 py-3 shadow-xl"
    >
      <div className="flex items-center gap-3">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-400"
          aria-hidden="true"
        >
          <svg
            width="16"
            height="16"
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
            Best on Laptop or Computer
          </p>
          <p className="mt-0.5 text-xs text-neutral-600 dark:text-zinc-400 leading-snug">
            Open on desktop for side-by-side video, notes &amp; full workspace.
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
