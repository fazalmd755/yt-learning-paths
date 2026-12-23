"use client";

import React, { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
}

function applyThemeToDocument(nextTheme: "dark" | "light") {
  const root = document.documentElement;
  if (nextTheme === "light") {
    root.classList.add("light");
    root.classList.remove("dark");
  } else {
    root.classList.add("dark");
    root.classList.remove("light");
  }
  root.style.colorScheme = nextTheme;
  try {
    localStorage.removeItem("theme");
    sessionStorage.setItem("watchlify_session_theme", nextTheme);
  } catch {
    // ignore storage errors
  }
}

export function ThemeToggle({ className = "" }: ThemeToggleProps) {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mounted, setMounted] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
    try {
      localStorage.removeItem("theme");
      const storedTheme = sessionStorage.getItem("watchlify_session_theme");
      const initial = storedTheme === "light" ? "light" : "dark";
      setTheme(initial);
      applyThemeToDocument(initial);
    } catch {
      // sessionStorage not accessible
    }
  }, []);

  const toggleTheme = async () => {
    const nextTheme = theme === "dark" ? "light" : "dark";

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => {
        ready: Promise<void>;
        finished: Promise<void>;
      };
    };

    if (!doc.startViewTransition || prefersReducedMotion || !buttonRef.current) {
      setTheme(nextTheme);
      applyThemeToDocument(nextTheme);
      return;
    }

    const rect = buttonRef.current.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        setTheme(nextTheme);
      });
      applyThemeToDocument(nextTheme);
    });

    try {
      await transition.ready;
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 520,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    } catch {
      // fallback silently if view transition was interrupted
    }
  };

  if (!mounted) {
    return (
      <div
        className={cn(
          "theme-toggle-btn h-8 w-[54px] shrink-0 rounded-full border border-white/10 bg-white/5 opacity-40",
          className
        )}
        aria-hidden="true"
      />
    );
  }

  const isLight = theme === "light";

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={toggleTheme}
      title={isLight ? "Switch to dark theme" : "Switch to light theme"}
      aria-label={isLight ? "Switch to dark theme" : "Switch to light theme"}
      aria-pressed={!isLight}
      className={cn(
        "theme-toggle-btn group relative inline-flex h-8 w-[54px] shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 backdrop-blur-md shadow-xs",
        isLight
          ? "border-neutral-300/90 bg-neutral-100/90 hover:bg-neutral-200/80"
          : "border-white/15 bg-[#121916]/90 hover:border-emerald-500/40 hover:bg-[#18221e]",
        className
      )}
    >
      {/* Background Track Icons */}
      <span className="pointer-events-none absolute inset-0 flex items-center justify-between px-2">
        <Sun
          size={13}
          strokeWidth={2.2}
          className={cn(
            "transition-colors duration-300",
            isLight ? "text-amber-500/85" : "text-zinc-500/70"
          )}
        />
        <Moon
          size={12.5}
          strokeWidth={2.2}
          className={cn(
            "transition-colors duration-300",
            isLight ? "text-neutral-400" : "text-emerald-400/80"
          )}
        />
      </span>

      {/* Sliding & 360° Rotating Knob */}
      <motion.span
        initial={false}
        animate={{
          x: isLight ? 2 : 26,
          rotate: isLight ? 0 : 360,
        }}
        transition={{
          type: "spring",
          stiffness: 380,
          damping: 26,
        }}
        className={cn(
          "relative z-10 flex h-6 w-6 items-center justify-center rounded-full border shadow-sm transition-colors duration-300",
          isLight
            ? "border-neutral-300/80 bg-white text-amber-500"
            : "border-emerald-500/35 bg-[#1d2823] text-emerald-400"
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isLight ? (
            <motion.span
              key="sun-knob"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="flex items-center justify-center"
            >
              <Sun size={12.5} strokeWidth={2.4} className="fill-amber-400/30 text-amber-500" />
            </motion.span>
          ) : (
            <motion.span
              key="moon-knob"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="flex items-center justify-center"
            >
              <Moon size={12} strokeWidth={2.4} className="fill-emerald-400/25 text-emerald-400" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.span>
    </button>
  );
}

export default ThemeToggle;
