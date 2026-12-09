"use client";

import { useEffect, useState } from "react";
import { ArrowUpRightIcon, ClockIcon, CloseIcon } from "@/components/Icons";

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
          ? "fixed bottom-24 right-4 sm:bottom-5 sm:right-5 z-40"
          : "pomodoro-widget"
      }
    >
      {!isOpen ? (
        isFloating ? (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="group relative flex items-center gap-2.5 rounded-[18px] border border-zinc-900/10 dark:border-white/15 bg-white/95 dark:bg-zinc-950/95 pl-2 pr-2.5 py-1.5 shadow-lg dark:shadow-[0_12px_32px_rgba(0,0,0,0.65)] backdrop-blur-xl transition-all hover:scale-[1.02] hover:border-emerald-500/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
            title="Open Pomodoro Timer"
            aria-label="Open Pomodoro Timer"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-500/10 dark:bg-rose-500/15 border border-rose-500/20 text-[#ff5e4d] relative">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="13" r="8" />
                <path d="M12 9v4l2 2" />
                <path d="M5 3 2 6" />
                <path d="m22 6-3-3" />
                <path d="M12 2v3" />
              </svg>
              {isRunning && (
                <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#ff5e4d] ring-2 ring-white dark:ring-zinc-950 animate-pulse" />
              )}
            </span>
            <span className="flex flex-col items-start leading-none">
              <span className="text-[10px] font-bold tracking-[0.08em] text-[#ff5e4d] uppercase">
                POMODORO
              </span>
              <span className="mt-0.5 font-mono text-sm font-extrabold tabular-nums text-neutral-900 dark:text-white">
                {timeFormatted}
              </span>
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-500 dark:text-zinc-400 group-hover:bg-rose-50 dark:group-hover:bg-rose-500/20 group-hover:text-[#ff5e4d] transition-colors">
              <ArrowUpRightIcon size={13} />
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
            <span className="pomodoro-icon" aria-hidden="true">
              <ClockIcon size={15} />
            </span>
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
              <span className="pomodoro-card-icon" aria-hidden="true">
                <ClockIcon size={15} />
              </span>
              <strong className="pomodoro-title">FOCUS TIMER</strong>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="pomodoro-close-btn"
              aria-label="Close Focus Timer"
            >
              <CloseIcon size={14} />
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
