"use client";

import { useEffect, useRef, useState } from "react";
import { PlayIcon } from "@/components/Icons";

type TimerMode = "work" | "shortBreak" | "longBreak";

const MODE_TIMES: Record<TimerMode, number> = {
  work: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};

interface PomodoroTimerProps {
  variant?: "inline" | "floating";
}

export default function PomodoroTimer({ variant = "inline" }: PomodoroTimerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<TimerMode>("work");
  const [timeLeft, setTimeLeft] = useState(MODE_TIMES.work);
  const [isRunning, setIsRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);

  const totalTime = MODE_TIMES[mode];
  const progressPercent = Math.round(((totalTime - timeLeft) / totalTime) * 100);

  // Web Audio chime generator
  const playChime = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3); // A5
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.2);
    } catch {}
  };

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsRunning(false);
      playChime();
      if (mode === "work") {
        const nextSessions = completedSessions + 1;
        setCompletedSessions(nextSessions);
        if (nextSessions % 4 === 0) {
          setMode("longBreak");
          setTimeLeft(MODE_TIMES.longBreak);
        } else {
          setMode("shortBreak");
          setTimeLeft(MODE_TIMES.shortBreak);
        }
      } else {
        setMode("work");
        setTimeLeft(MODE_TIMES.work);
      }
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning, timeLeft, mode, completedSessions]);

  const switchMode = (newMode: TimerMode) => {
    setMode(newMode);
    setTimeLeft(MODE_TIMES[newMode]);
    setIsRunning(false);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timeFormatted = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  const isFloating = variant === "floating";

  return (
    <div
      className={
        isFloating
          ? "fixed bottom-5 right-5 z-40"
          : "pomodoro-widget"
      }
    >
      {!isOpen ? (
        isFloating ? (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="group flex items-center gap-3 rounded-full border border-neutral-200/90 dark:border-white/10 bg-white/95 dark:bg-[#141b18]/95 px-3.5 py-2 shadow-lg backdrop-blur-md transition-all hover:scale-[1.02] hover:border-emerald-500/40"
            title="Open Pomodoro Timer"
            aria-label="Open Pomodoro Timer"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-500 relative">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="13" r="8" />
                <path d="M12 9v4l2 2" />
                <path d="M5 3 2 6" />
                <path d="m22 6-3-3" />
                <path d="M12 2v3" />
              </svg>
              {isRunning && (
                <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#141b18] animate-pulse" />
              )}
            </span>
            <span className="flex flex-col items-start leading-none">
              <span className="text-[9px] font-bold tracking-[0.08em] text-neutral-400 dark:text-zinc-500 uppercase">
                POMODORO
              </span>
              <span className="mt-0.5 font-mono text-sm font-extrabold tabular-nums text-neutral-900 dark:text-zinc-100">
                {timeFormatted}
              </span>
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-500 dark:text-zinc-400 group-hover:bg-emerald-50 dark:group-hover:bg-emerald-500/15 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors text-xs">
              ↗
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="pomodoro-toggle-btn"
            title="Open Focus Timer"
            aria-label="Open Focus Timer"
          >
            <span className="pomodoro-icon">⏱</span>
            <span className="pomodoro-time-preview">{timeFormatted}</span>
            {isRunning && <span className="pomodoro-live-dot" />}
          </button>
        )
      ) : (
        <div
          className={`pomodoro-card ${
            isFloating ? "!top-auto !bottom-[calc(100%+10px)] !right-0" : ""
          }`}
        >
          <div className="pomodoro-card-header">
            <div className="flex items-center gap-2">
              <span className="pomodoro-card-icon">⏱</span>
              <strong className="pomodoro-title">FOCUS TIMER</strong>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="pomodoro-close-btn"
              aria-label="Close Focus Timer"
            >
              ✕
            </button>
          </div>

          <div className="pomodoro-mode-tabs">
            <button
              type="button"
              className={`pomodoro-tab ${mode === "work" ? "active" : ""}`}
              onClick={() => switchMode("work")}
            >
              Study 25m
            </button>
            <button
              type="button"
              className={`pomodoro-tab ${mode === "shortBreak" ? "active" : ""}`}
              onClick={() => switchMode("shortBreak")}
            >
              Break 5m
            </button>
            <button
              type="button"
              className={`pomodoro-tab ${mode === "longBreak" ? "active" : ""}`}
              onClick={() => switchMode("longBreak")}
            >
              Long 15m
            </button>
          </div>

          <div className="pomodoro-display">
            <div className="pomodoro-big-time">{timeFormatted}</div>
            <span className="pomodoro-status-text">
              {mode === "work"
                ? isRunning
                  ? "Stay in deep focus"
                  : "Ready to focus"
                : "Rest your eyes & stretch"}
            </span>
            <div className="pomodoro-progress-bar">
              <div
                className="pomodoro-progress-fill"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="pomodoro-actions">
            <button
              type="button"
              onClick={() => setIsRunning(!isRunning)}
              className={`pomodoro-btn-main ${isRunning ? "running" : ""}`}
            >
              {isRunning ? "Pause" : "Start Focus"}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRunning(false);
                setTimeLeft(MODE_TIMES[mode]);
              }}
              className="pomodoro-btn-reset"
            >
              Reset
            </button>
          </div>

          <div className="pomodoro-footer">
            <span>Sessions completed: <strong>{completedSessions}</strong></span>
          </div>
        </div>
      )}
    </div>
  );
}
