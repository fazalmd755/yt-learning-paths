"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRightIcon, CalendarIcon, CheckCircleIcon, SparklesIcon } from "./Icons";
import ScheduleLessonModal from "./ScheduleLessonModal";
import { createClient } from "@/lib/supabase/client";

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

type Props = {
  userId: string;
  courseId: string | null;
  videoId: string; // videos.id (uuid)
  youtubeId: string;
  durationSeconds: number;
  startAt: number;
  embeddable: boolean;
  initialStatus: string;
  nextHref: string | null;
  videoTitle?: string;
  courseTitle?: string;
};

const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];

let ytPromise: Promise<any> | null = null;
function loadYT(): Promise<any> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!ytPromise) {
    ytPromise = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        resolve(window.YT);
      };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(s);
    });
  }
  return ytPromise;
}

export default function Player({
  userId,
  courseId,
  videoId,
  youtubeId,
  durationSeconds,
  startAt,
  embeddable,
  initialStatus,
  nextHref,
  videoTitle = "Lesson",
  courseTitle = "Course",
}: Props) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const mountRef = useRef<HTMLDivElement>(null);
  const videoWrapRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const accRef = useRef(0); // unsaved ACTUAL play time (seconds)
  const lastTickRef = useRef(0);
  const playingRef = useRef(false);
  const [status, setStatus] = useState(initialStatus);
  const [isPaused, setIsPaused] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(startAt || 0);
  const [totalDuration, setTotalDuration] = useState(durationSeconds || 0);
  const [volume, setVolume] = useState(100);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCompletionCard, setShowCompletionCard] = useState(false);

  const triggerAiTutor = useCallback((action: "quiz" | "ask" | "summary", question?: string) => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("watchlify-open-ai-tutor", {
          detail: { action, question },
        })
      );
    }
  }, []);

  // Enhancements: Playback speed, autoplay next, shortcuts modal, schedule modal
  const [speed, setSpeed] = useState(1);
  const [autoplayNext, setAutoplayNext] = useState(false);
  const autoplayNextRef = useRef(autoplayNext);
  autoplayNextRef.current = autoplayNext;

  const [autoplayCountdown, setAutoplayCountdown] = useState<number | null>(null);
  const [showSchedule, setShowSchedule] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);

  useEffect(() => {
    try {
      const savedSpeed = localStorage.getItem("watchlify_speed") || localStorage.getItem("watchify_speed");
      if (savedSpeed && SPEEDS.includes(Number(savedSpeed))) {
        setSpeed(Number(savedSpeed));
      }
      const savedAutoplay = localStorage.getItem("watchlify_autoplay_next") ?? localStorage.getItem("watchify_autoplay_next");
      if (savedAutoplay !== null) {
        setAutoplayNext(savedAutoplay === "true");
      }
    } catch {}
  }, []);

  const changeSpeed = useCallback((newSpeed: number) => {
    setSpeed(newSpeed);
    try {
      localStorage.setItem("watchlify_speed", String(newSpeed));
      localStorage.setItem("watchify_speed", String(newSpeed));
    } catch {}
    const p = playerRef.current;
    if (p && typeof p.setPlaybackRate === "function") {
      p.setPlaybackRate(newSpeed);
    }
  }, []);

  const toggleAutoplay = useCallback(() => {
    setAutoplayNext((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("watchlify_autoplay_next", String(next));
        localStorage.setItem("watchify_autoplay_next", String(next));
      } catch {}
      return next;
    });
  }, []);

  // Countdown handler for autoplay next
  useEffect(() => {
    if (autoplayCountdown === null) return;
    if (autoplayCountdown <= 0) {
      if (nextHref) router.push(nextHref);
      return;
    }
    const timer = setTimeout(() => {
      setAutoplayCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [autoplayCountdown, nextHref, router]);

  const position = () => {
    const p = playerRef.current;
    return p && typeof p.getCurrentTime === "function" ? Math.floor(p.getCurrentTime()) : 0;
  };

  const tick = useCallback(() => {
    const now = Date.now();
    accRef.current += Math.min((now - lastTickRef.current) / 1000, 2);
    lastTickRef.current = now;
  }, []);

  const flush = useCallback(
    async (force: boolean) => {
      const seconds = Math.floor(accRef.current);
      if (seconds === 0 && !force) return;
      accRef.current -= seconds;
      const { error } = await supabase.rpc("save_progress", {
        p_video_id: videoId,
        p_position: position(),
        p_seconds: seconds,
        p_duration: durationSeconds,
      });
      if (error) accRef.current += seconds;
      else if (seconds > 0) setStatus((s) => (s === "not_started" ? "in_progress" : s));
    },
    [supabase, videoId, durationSeconds]
  );

  const markComplete = useCallback(async () => {
    const { error } = await supabase.from("video_progress").upsert(
      {
        user_id: userId,
        video_id: videoId,
        status: "completed",
        completed_at: new Date().toISOString(),
        last_position: position(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,video_id" }
    );
    if (!error) {
      setStatus("completed");
      setShowCompletionCard(true);
    }
  }, [supabase, userId, videoId]);

  useEffect(() => {
    if (!embeddable) return;
    let cancelled = false;
    let interval: ReturnType<typeof setInterval> | undefined;

    loadYT().then((YT) => {
      if (cancelled || !mountRef.current) return;
      const el = document.createElement("div");
      mountRef.current.appendChild(el);

      playerRef.current = new YT.Player(el, {
        videoId: youtubeId,
        width: "100%",
        height: "100%",
        playerVars: { start: startAt, controls: 0, modestbranding: 1, rel: 0, playsinline: 1 },
        events: {
          onReady: (e: any) => {
            const savedSpeed = Number(localStorage.getItem("watchify_speed") || "1");
            if (savedSpeed && typeof e.target.setPlaybackRate === "function") {
              e.target.setPlaybackRate(savedSpeed);
            }
            if (typeof e.target.getDuration === "function") {
              const d = Math.floor(e.target.getDuration() || 0);
              if (d > 0) setTotalDuration(d);
            }
            if (typeof e.target.getVolume === "function") {
              setVolume(e.target.getVolume());
            }
            if (typeof e.target.isMuted === "function") {
              setIsMuted(Boolean(e.target.isMuted()));
            }
          },
          onStateChange: (e: any) => {
            const S = YT.PlayerState;
            if (e.data === S.PLAYING) {
              playingRef.current = true;
              setIsPlaying(true);
              setIsPaused(false);
              lastTickRef.current = Date.now();
              if (courseId) {
                supabase
                  .from("user_courses")
                  .update({ last_video_id: videoId })
                  .eq("id", courseId)
                  .then(() => {});
              }
            } else {
              if (playingRef.current) tick();
              playingRef.current = false;
              setIsPlaying(false);
              if (e.data === S.PAUSED) {
                setIsPaused(true);
                flush(true);
              } else if (e.data === S.ENDED) {
                setIsPaused(false);
                flush(true);
                markComplete();
                setShowCompletionCard(true);
                if (autoplayNextRef.current && nextHref) {
                  setAutoplayCountdown(5);
                }
              }
            }
          },
        },
      });

      interval = setInterval(() => {
        const p = playerRef.current;
        if (p && typeof p.getCurrentTime === "function") {
          setCurrentTime(Math.floor(p.getCurrentTime() || 0));
        }
        if (!playingRef.current) return;
        tick();
        if (accRef.current >= 10) flush(false);
      }, 500);
    });

    if (typeof window !== "undefined") {
      const getPos = () => position();
      const seek = (sec: number) => {
        const p = playerRef.current;
        if (p && typeof p.seekTo === "function") {
          p.seekTo(Math.max(0, sec), true);
        }
      };
      (window as any).__watchlifyGetCurrentTime = getPos;
      (window as any).__watchifyGetCurrentTime = getPos;
      (window as any).__watchlifySeekTo = seek;
      (window as any).__watchifySeekTo = seek;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || "").toLowerCase();
      if (activeTag === "input" || activeTag === "textarea" || (document.activeElement as HTMLElement)?.isContentEditable) {
        return;
      }

      if (e.key === "Escape") {
        setAutoplayCountdown(null);
        return;
      }

      const p = playerRef.current;
      if (!p || typeof p.getPlayerState !== "function") return;

      if (e.code === "Space" || e.key === "k" || e.key === "K") {
        e.preventDefault();
        const s = p.getPlayerState();
        if (s === 1) {
          p.pauseVideo();
        } else {
          p.playVideo();
        }
      } else if (e.code === "ArrowLeft" || e.key === "j" || e.key === "J") {
        e.preventDefault();
        p.seekTo(Math.max(0, position() - 5), true);
      } else if (e.code === "ArrowRight" || e.key === "l" || e.key === "L") {
        e.preventDefault();
        p.seekTo(position() + 5, true);
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        if (typeof p.isMuted === "function") {
          if (p.isMuted()) p.unMute();
          else p.mute();
        }
      } else if (e.key === ">" || (e.shiftKey && e.key === ".")) {
        e.preventDefault();
        const currentIndex = SPEEDS.indexOf(speed);
        if (currentIndex < SPEEDS.length - 1) {
          changeSpeed(SPEEDS[currentIndex + 1]);
        }
      } else if (e.key === "<" || (e.shiftKey && e.key === ",")) {
        e.preventDefault();
        const currentIndex = SPEEDS.indexOf(speed);
        if (currentIndex > 0) {
          changeSpeed(SPEEDS[currentIndex - 1]);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);

    const onHide = () => {
      if (document.visibilityState === "hidden") {
        if (playingRef.current) tick();
        flush(true);
      }
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);

    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("keydown", onKeyDown);
      if (typeof window !== "undefined") {
        delete (window as any).__watchlifyGetCurrentTime;
        delete (window as any).__watchifyGetCurrentTime;
        delete (window as any).__watchlifySeekTo;
        delete (window as any).__watchifySeekTo;
      }
      if (playingRef.current) tick();
      flush(true);
      try {
        playerRef.current?.destroy?.();
      } catch {}
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [embeddable, youtubeId, videoId, courseId, nextHref, changeSpeed]);

  const formatClock = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
    }
    return `${mins}:${String(rem).padStart(2, "0")}`;
  };

  const togglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    if (isPlaying) {
      p.pauseVideo?.();
    } else {
      p.playVideo?.();
    }
  }, [isPlaying]);

  const seekBy = useCallback((delta: number) => {
    const p = playerRef.current;
    if (!p || typeof p.getCurrentTime !== "function") return;
    const next = Math.max(0, Math.min(totalDuration || Infinity, (p.getCurrentTime() || 0) + delta));
    p.seekTo?.(next, true);
    setCurrentTime(Math.floor(next));
  }, [totalDuration]);

  const handleSeekBar = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    setCurrentTime(next);
    playerRef.current?.seekTo?.(next, true);
  }, []);

  const toggleMute = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    if (isMuted) {
      p.unMute?.();
      setIsMuted(false);
    } else {
      p.mute?.();
      setIsMuted(true);
    }
  }, [isMuted]);

  const handleVolumeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setVolume(val);
    const p = playerRef.current;
    if (p) {
      p.setVolume?.(val);
      if (val === 0) {
        p.mute?.();
        setIsMuted(true);
      } else if (isMuted) {
        p.unMute?.();
        setIsMuted(false);
      }
    }
  }, [isMuted]);

  const cycleSpeed = useCallback(() => {
    const idx = SPEEDS.indexOf(speed);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    changeSpeed(next);
  }, [speed, changeSpeed]);

  const toggleFullscreen = useCallback(() => {
    const el = videoWrapRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  return (
    <div className="player-container">
      {/* Autoplay Countdown Overlay */}
      {autoplayCountdown !== null && nextHref && (
        <div className="autoplay-countdown-banner">
          <div className="autoplay-countdown-info">
            <span className="autoplay-spinner" />
            <span>
              Next lesson starting in <strong>{autoplayCountdown}s</strong>...
            </span>
          </div>
          <div className="autoplay-countdown-buttons">
            <button
              type="button"
              onClick={() => {
                setAutoplayCountdown(null);
                router.push(nextHref);
              }}
              className="autoplay-now-btn"
            >
              Play Now →
            </button>
            <button
              type="button"
              onClick={() => setAutoplayCountdown(null)}
              className="autoplay-cancel-btn"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {embeddable ? (
        <div
          ref={videoWrapRef}
          className="relative group/player aspect-video w-full overflow-hidden rounded-xl bg-black select-none"
        >
          <div className="h-full w-full pointer-events-none" ref={mountRef} />

          {/* Click-to-play/pause invisible surface */}
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? "Pause video" : "Play video"}
            className="absolute inset-0 z-10 cursor-pointer bg-transparent focus:outline-none"
          />

          {/* Center Play Indicator when paused */}
          {!isPlaying && (
            <button
              type="button"
              onClick={togglePlay}
              aria-label="Play video"
              className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 flex h-14 w-14 items-center justify-center rounded-full bg-black/70 text-white border border-white/20 backdrop-blur-md shadow-xl transition hover:scale-110 hover:bg-emerald-500 hover:text-zinc-950 cursor-pointer"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" className="ml-0.5">
                <polygon points="6 4 20 12 6 20 6 4" />
              </svg>
            </button>
          )}

          {/* SyncStudy-Style Bottom Overlay Control Bar */}
          <div
            className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/70 to-transparent pt-8 pb-2.5 px-3 transition-opacity duration-200 ${
              isPlaying ? "opacity-0 group-hover/player:opacity-100 focus-within:opacity-100" : "opacity-100"
            }`}
          >
            {/* Emerald Seek Bar */}
            <div className="mb-2 flex items-center">
              <input
                type="range"
                min={0}
                max={Math.max(1, totalDuration)}
                value={Math.min(currentTime, Math.max(1, totalDuration))}
                onChange={handleSeekBar}
                aria-label="Seek video"
                className="w-full h-1 cursor-pointer accent-emerald-500 rounded-full bg-white/25"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-white">
              {/* Left Controls: Play, -10s, +10s, Volume, Time */}
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                <button
                  type="button"
                  onClick={togglePlay}
                  title={isPlaying ? "Pause (K)" : "Play (K)"}
                  aria-label={isPlaying ? "Pause" : "Play"}
                  className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-white/15 transition cursor-pointer"
                >
                  {isPlaying ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <rect x="6" y="4" width="4" height="16" rx="1" />
                      <rect x="14" y="4" width="4" height="16" rx="1" />
                    </svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="6 4 20 12 6 20 6 4" />
                    </svg>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(-10)}
                  title="Rewind 10s"
                  className="rounded-md px-1.5 py-1 text-[11px] font-bold text-white/90 hover:bg-white/15 hover:text-white transition cursor-pointer"
                >
                  ↺ -10s
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(10)}
                  title="Forward 10s"
                  className="rounded-md px-1.5 py-1 text-[11px] font-bold text-white/90 hover:bg-white/15 hover:text-white transition cursor-pointer"
                >
                  +10s ↻
                </button>

                <div className="hidden sm:flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleMute}
                    title={isMuted ? "Unmute (M)" : "Mute (M)"}
                    aria-label={isMuted ? "Unmute" : "Mute"}
                    className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-white/15 transition cursor-pointer"
                  >
                    {isMuted || volume === 0 ? (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                        <line x1="23" y1="9" x2="17" y2="15" />
                        <line x1="17" y1="9" x2="23" y2="15" />
                      </svg>
                    ) : (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                      </svg>
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    aria-label="Volume"
                    className="w-16 h-1 cursor-pointer accent-emerald-500 rounded-full bg-white/30"
                  />
                </div>

                <span className="font-mono text-[11px] font-medium text-white/90 tabular-nums ml-1">
                  {formatClock(currentTime)} / {formatClock(totalDuration)}
                </span>
              </div>

              {/* Right Controls: Complete, Speed, Auto, Schedule, Keys, Next, Fullscreen */}
              <div className="flex items-center gap-1 sm:gap-1.5">
                {status === "completed" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10.5px] font-bold text-emerald-300">
                    <CheckCircleIcon size={11} /> Done
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={markComplete}
                    className="rounded-full bg-white/15 hover:bg-emerald-500 hover:text-zinc-950 px-2.5 py-0.5 text-[10.5px] font-bold text-white transition cursor-pointer"
                  >
                    ✓ Complete
                  </button>
                )}

                <button
                  type="button"
                  onClick={cycleSpeed}
                  title="Playback speed (click to cycle)"
                  className="rounded-md px-1.5 py-1 font-mono text-[11px] font-bold text-white/90 hover:bg-white/15 transition cursor-pointer"
                >
                  {speed}×
                </button>

                <button
                  type="button"
                  onClick={toggleAutoplay}
                  title={autoplayNext ? "Autoplay next is ON" : "Autoplay next is OFF"}
                  className={`rounded-md px-1.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                    autoplayNext
                      ? "bg-emerald-500/25 text-emerald-300 border border-emerald-400/40"
                      : "text-white/75 hover:bg-white/15 hover:text-white"
                  }`}
                >
                  Auto
                </button>

                <button
                  type="button"
                  onClick={() => setShowSchedule(true)}
                  title="Schedule lesson"
                  aria-label="Schedule lesson"
                  className="hidden sm:flex h-7 w-7 items-center justify-center rounded-md text-white/80 hover:bg-white/15 hover:text-white transition cursor-pointer"
                >
                  <CalendarIcon size={13} />
                </button>

                <button
                  type="button"
                  onClick={() => setShowShortcuts(true)}
                  title="Keyboard shortcuts"
                  aria-label="Keyboard shortcuts"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-white/80 hover:bg-white/15 hover:text-white transition cursor-pointer text-xs font-bold"
                >
                  ?
                </button>

                {nextHref && (
                  <Link
                    href={nextHref}
                    title="Next lesson"
                    aria-label="Next lesson"
                    className="flex h-7 w-7 items-center justify-center rounded-md text-white/85 hover:bg-white/15 hover:text-white transition"
                  >
                    <ArrowRightIcon size={14} />
                  </Link>
                )}

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                  aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-white/85 hover:bg-white/15 hover:text-white transition cursor-pointer"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 3H5a2 2 0 0 0-2 2v3" />
                    <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
                    <path d="M3 16v3a2 2 0 0 0 2 2h3" />
                    <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="watch-embed-fallback">
          <p>
            The video owner does not allow embedding. Watch it on YouTube, then return here to mark
            it complete.
          </p>
          <a
            href={`https://www.youtube.com/watch?v=${youtubeId}`}
            target="_blank"
            rel="noreferrer"
            className="watch-youtube-button"
          >
            Watch on YouTube
          </a>
        </div>
      )}

      {/* Contextual AI Assistance Bar when video is paused */}
      {isPaused && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-neutral-200/80 dark:border-white/[0.08] bg-neutral-50/80 dark:bg-zinc-900/60 p-2.5 px-3.5 backdrop-blur-md animate-fade-in text-xs shadow-xs">
          <div className="flex items-center gap-2">
            <SparklesIcon size={13} className="text-emerald-500 shrink-0" />
            <span className="font-medium text-neutral-800 dark:text-zinc-300">
              Need clarification at this timestamp?
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => triggerAiTutor("ask", "Explain the concept shown at this timestamp in simple words")}
              className="rounded-md border border-neutral-200 dark:border-white/10 bg-white dark:bg-zinc-800 px-2.5 py-1 text-[11px] font-medium text-neutral-700 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white transition"
            >
              Explain this
            </button>
            <button
              type="button"
              onClick={() => triggerAiTutor("ask", "Give me a practical real-world example of this concept")}
              className="rounded-md border border-neutral-200 dark:border-white/10 bg-white dark:bg-zinc-800 px-2.5 py-1 text-[11px] font-medium text-neutral-700 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white transition"
            >
              Real example
            </button>
            <button
              type="button"
              onClick={() => triggerAiTutor("quiz")}
              className="rounded-md border border-neutral-200 dark:border-white/10 bg-white dark:bg-zinc-800 px-2.5 py-1 text-[11px] font-medium text-neutral-700 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white transition"
            >
              Quick Quiz
            </button>
          </div>
        </div>
      )}

      {/* Post-Lesson Knowledge Check Card */}
      {showCompletionCard && (
        <div className="mt-3.5 rounded-xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-zinc-900/90 p-4 shadow-sm backdrop-blur-md animate-fade-in">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5">
            <div className="space-y-0.5">
              <h3 className="text-xs font-semibold text-neutral-900 dark:text-zinc-100 flex items-center gap-1.5">
                <SparklesIcon size={13} className="text-emerald-500" />
                <span>Lesson Completed — Check your understanding?</span>
              </h3>
              <p className="text-[11px] text-neutral-500 dark:text-zinc-400">
                Reinforce key concepts with 3 quick MCQs before moving to the next lesson.
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowCompletionCard(false);
                  triggerAiTutor("quiz");
                }}
                className="flex-1 sm:flex-none rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-black font-semibold text-xs px-3.5 py-1.5 transition flex items-center justify-center gap-1.5"
              >
                <span>Take AI Quiz</span>
              </button>
              {nextHref && (
                <Link
                  href={nextHref}
                  onClick={() => setShowCompletionCard(false)}
                  className="flex-1 sm:flex-none rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-zinc-800 hover:bg-neutral-200 dark:hover:bg-zinc-700 text-neutral-800 dark:text-zinc-200 font-medium text-xs px-3 py-1.5 transition flex items-center justify-center gap-1"
                >
                  <span>Next Lesson</span>
                  <ArrowRightIcon size={12} />
                </Link>
              )}
              <button
                type="button"
                onClick={() => setShowCompletionCard(false)}
                className="text-neutral-400 hover:text-neutral-600 dark:hover:text-white p-1 text-xs"
                title="Dismiss"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Modal */}
      {showShortcuts && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setShowShortcuts(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-zinc-900 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-white/10 pb-3">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                <span>⌨️</span> Keyboard Shortcuts
              </h3>
              <button
                type="button"
                onClick={() => setShowShortcuts(false)}
                className="text-sm text-neutral-400 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-xs text-neutral-700 dark:text-zinc-300">
              <div className="flex items-center justify-between">
                <span>Play / Pause</span>
                <span className="rounded-lg bg-neutral-100 dark:bg-zinc-800 px-2 py-0.5 font-mono text-neutral-800 dark:text-zinc-200 border border-neutral-200 dark:border-white/5">Space / K</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Rewind 5 seconds</span>
                <span className="rounded-lg bg-neutral-100 dark:bg-zinc-800 px-2 py-0.5 font-mono text-neutral-800 dark:text-zinc-200 border border-neutral-200 dark:border-white/5">← / J</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Forward 5 seconds</span>
                <span className="rounded-lg bg-neutral-100 dark:bg-zinc-800 px-2 py-0.5 font-mono text-neutral-800 dark:text-zinc-200 border border-neutral-200 dark:border-white/5">→ / L</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Mute / Unmute</span>
                <span className="rounded-lg bg-neutral-100 dark:bg-zinc-800 px-2 py-0.5 font-mono text-neutral-800 dark:text-zinc-200 border border-neutral-200 dark:border-white/5">M</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Speed Up / Slow Down</span>
                <span className="rounded-lg bg-neutral-100 dark:bg-zinc-800 px-2 py-0.5 font-mono text-neutral-800 dark:text-zinc-200 border border-neutral-200 dark:border-white/5">&gt; / &lt;</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Cancel Autoplay / Close</span>
                <span className="rounded-lg bg-neutral-100 dark:bg-zinc-800 px-2 py-0.5 font-mono text-neutral-800 dark:text-zinc-200 border border-neutral-200 dark:border-white/5">Esc</span>
              </div>
            </div>
            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={() => setShowShortcuts(false)}
                className="w-full rounded-lg bg-white/10 py-1.5 text-xs font-medium text-white hover:bg-white/20 transition"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Lesson Modal */}
      <ScheduleLessonModal
        isOpen={showSchedule}
        onClose={() => setShowSchedule(false)}
        userId={userId}
        videoTitle={videoTitle}
        watchUrl={typeof window !== "undefined" ? window.location.pathname : `/watch/${courseId}/${videoId}`}
        courseTitle={courseTitle}
      />
    </div>
  );
}
