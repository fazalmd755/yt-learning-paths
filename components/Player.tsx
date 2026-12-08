"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRightIcon, CheckCircleIcon, SparklesIcon } from "./Icons";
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
}: Props) {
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

  // Auto-hide controls & captions state
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideControlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isScrubbingRef = useRef(false);
  const lastPointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastInteractionWasKeyboardRef = useRef(false);
  const surfacePointerTypeRef = useRef<string>("mouse");

  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [captionNotice, setCaptionNotice] = useState<string | null>(null);
  const desiredCaptionsRef = useRef<boolean | null>(null);
  const lastCaptionTrackRef = useRef<Record<string, any> | null>(null);
  const captionCheckTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const captionNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerAiTutor = useCallback((action: "quiz" | "ask" | "summary", question?: string) => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("watchlify-open-ai-tutor", {
          detail: { action, question },
        })
      );
    }
  }, []);

  // Playback speed preference
  const [speed, setSpeed] = useState(1);
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    try {
      const savedSpeed = localStorage.getItem("watchlify_speed") || localStorage.getItem("watchify_speed");
      if (savedSpeed && SPEEDS.includes(Number(savedSpeed))) {
        setSpeed(Number(savedSpeed));
      }
      const savedCaptions = localStorage.getItem("watchlify_captions");
      if (savedCaptions === "true") {
        desiredCaptionsRef.current = true;
      } else if (savedCaptions === "false") {
        desiredCaptionsRef.current = false;
      }
    } catch {}
  }, []);

  const changeSpeed = useCallback((newSpeed: number) => {
    setSpeed(newSpeed);
    speedRef.current = newSpeed;
    try {
      localStorage.setItem("watchlify_speed", String(newSpeed));
      localStorage.setItem("watchify_speed", String(newSpeed));
    } catch {}
    const p = playerRef.current;
    if (p && typeof p.setPlaybackRate === "function") {
      p.setPlaybackRate(newSpeed);
    }
  }, []);

  const clearHideTimer = useCallback(() => {
    if (hideControlsTimerRef.current) {
      clearTimeout(hideControlsTimerRef.current);
      hideControlsTimerRef.current = null;
    }
  }, []);

  const scheduleHideControls = useCallback(() => {
    clearHideTimer();
    if (!playingRef.current || isScrubbingRef.current) return;
    hideControlsTimerRef.current = setTimeout(() => {
      if (playingRef.current && !isScrubbingRef.current) {
        setControlsVisible(false);
      }
    }, 2200);
  }, [clearHideTimer]);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    if (playingRef.current) {
      scheduleHideControls();
    } else {
      clearHideTimer();
    }
  }, [clearHideTimer, scheduleHideControls]);

  useEffect(() => {
    if (isPlaying) {
      scheduleHideControls();
    } else {
      clearHideTimer();
      setControlsVisible(true);
    }
  }, [isPlaying, scheduleHideControls, clearHideTimer]);

  const startScrubbing = useCallback(() => {
    isScrubbingRef.current = true;
    clearHideTimer();
    setControlsVisible(true);
  }, [clearHideTimer]);

  useEffect(() => {
    const stopScrubbing = () => {
      if (!isScrubbingRef.current) return;
      isScrubbingRef.current = false;
      if (playingRef.current) {
        scheduleHideControls();
      }
    };
    const onGlobalPointerDown = () => {
      lastInteractionWasKeyboardRef.current = false;
    };
    window.addEventListener("pointerup", stopScrubbing);
    window.addEventListener("pointercancel", stopScrubbing);
    window.addEventListener("pointerdown", onGlobalPointerDown);
    return () => {
      window.removeEventListener("pointerup", stopScrubbing);
      window.removeEventListener("pointercancel", stopScrubbing);
      window.removeEventListener("pointerdown", onGlobalPointerDown);
    };
  }, [scheduleHideControls]);

  const showTemporaryCaptionNotice = useCallback((msg: string) => {
    setCaptionNotice(msg);
    if (captionNoticeTimerRef.current) clearTimeout(captionNoticeTimerRef.current);
    captionNoticeTimerRef.current = setTimeout(() => {
      setCaptionNotice(null);
    }, 2200);
  }, []);

  const getCaptionModule = (p: any): "captions" | "cc" | null => {
    if (!p || typeof p.getOptions !== "function") return null;
    const modules: string[] = p.getOptions() || [];
    if (modules.includes("captions")) return "captions";
    if (modules.includes("cc")) return "cc";
    return null;
  };

  const isTrackActive = (track: any): boolean =>
    Boolean(
      track &&
        typeof track === "object" &&
        (track.languageCode || track.vss_id || track.name || Object.keys(track).length > 0)
    );

  const pickBestTrack = (tracklist: any[]): Record<string, any> | null => {
    if (!Array.isArray(tracklist) || tracklist.length === 0) return null;
    const last = lastCaptionTrackRef.current;
    if (last) {
      const match = tracklist.find(
        (t) =>
          (last.vss_id && t.vss_id === last.vss_id) ||
          (last.languageCode && t.languageCode === last.languageCode)
      );
      if (match) return match;
    }
    return (
      tracklist.find((t) => t.languageCode === "en" || t.languageCode?.startsWith("en")) ||
      tracklist[0]
    );
  };

  const syncCaptionsFromPlayer = useCallback((p: any) => {
    const mod = getCaptionModule(p);
    if (!mod) return;
    const tracklist = p.getOption?.(mod, "tracklist");
    const activeTrack = p.getOption?.(mod, "track");
    const active = isTrackActive(activeTrack);
    if (active) {
      lastCaptionTrackRef.current = activeTrack;
    }

    if (desiredCaptionsRef.current === false) {
      if (active) {
        p.setOption?.(mod, "track", {});
      }
      p.unloadModule?.(mod);
      setCaptionsEnabled(false);
      return;
    }

    if (desiredCaptionsRef.current === true) {
      if (!active && Array.isArray(tracklist) && tracklist.length > 0) {
        const best = pickBestTrack(tracklist);
        if (best) {
          p.setOption?.(mod, "track", best);
          lastCaptionTrackRef.current = best;
          setCaptionsEnabled(true);
          return;
        }
      }
      if (active) {
        setCaptionsEnabled(true);
        return;
      }
    }

    setCaptionsEnabled(active);
  }, []);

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

  const toggleCaptions = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;

    const nextEnabled = !captionsEnabled;
    desiredCaptionsRef.current = nextEnabled;
    setCaptionsEnabled(nextEnabled);
    try {
      localStorage.setItem("watchlify_captions", String(nextEnabled));
    } catch {}

    const mod = getCaptionModule(p) ?? "captions";
    if (!nextEnabled) {
      const currentTrack = p.getOption?.(mod, "track");
      if (isTrackActive(currentTrack)) {
        lastCaptionTrackRef.current = currentTrack;
      }
      p.setOption?.(mod, "track", {});
      p.unloadModule?.(mod);
      if (captionCheckTimerRef.current) clearTimeout(captionCheckTimerRef.current);
      revealControls();
      return;
    }

    p.loadModule?.("captions");
    const tryActivate = (attempt: number) => {
      if (desiredCaptionsRef.current !== true || !playerRef.current) return;
      const activeMod = getCaptionModule(playerRef.current);
      const list = activeMod ? playerRef.current.getOption?.(activeMod, "tracklist") : null;
      if (activeMod && Array.isArray(list) && list.length > 0) {
        const best = pickBestTrack(list);
        if (best) {
          playerRef.current.setOption?.(activeMod, "track", best);
          lastCaptionTrackRef.current = best;
          setCaptionsEnabled(true);
        }
        return;
      }
      if (attempt < 3) {
        captionCheckTimerRef.current = setTimeout(() => tryActivate(attempt + 1), 350);
        return;
      }
      const state =
        typeof playerRef.current.getPlayerState === "function"
          ? playerRef.current.getPlayerState()
          : -1;
      if ((state === 1 || state === 2) && (!activeMod || (Array.isArray(list) && list.length === 0))) {
        desiredCaptionsRef.current = false;
        setCaptionsEnabled(false);
        try {
          localStorage.setItem("watchlify_captions", "false");
        } catch {}
        showTemporaryCaptionNotice("No captions available for this video");
      }
    };

    if (captionCheckTimerRef.current) clearTimeout(captionCheckTimerRef.current);
    tryActivate(0);
    revealControls();
  }, [captionsEnabled, revealControls, showTemporaryCaptionNotice]);

  const toggleCaptionsRef = useRef(toggleCaptions);
  toggleCaptionsRef.current = toggleCaptions;
  const revealControlsRef = useRef(revealControls);
  revealControlsRef.current = revealControls;
  const syncCaptionsRef = useRef(syncCaptionsFromPlayer);
  syncCaptionsRef.current = syncCaptionsFromPlayer;

  const toggleFullscreen = useCallback(() => {
    const el = videoWrapRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
    revealControls();
  }, [revealControls]);

  const toggleFullscreenRef = useRef(toggleFullscreen);
  toggleFullscreenRef.current = toggleFullscreen;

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
            const savedSpeed = Number(
              localStorage.getItem("watchlify_speed") ||
                localStorage.getItem("watchify_speed") ||
                "1"
            );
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
            if (desiredCaptionsRef.current === true) {
              e.target.loadModule?.("captions");
            } else {
              syncCaptionsRef.current(e.target);
            }
          },
          onApiChange: (e: any) => {
            syncCaptionsRef.current(e.target);
          },
          onStateChange: (e: any) => {
            const S = YT.PlayerState;
            if (e.data === S.PLAYING) {
              playingRef.current = true;
              setIsPlaying(true);
              setIsPaused(false);
              lastTickRef.current = Date.now();
              if (desiredCaptionsRef.current === true && !getCaptionModule(e.target)) {
                e.target.loadModule?.("captions");
              } else {
                syncCaptionsRef.current(e.target);
              }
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
              }
            }
          },
        },
      });

      interval = setInterval(() => {
        const p = playerRef.current;
        if (!isScrubbingRef.current && p && typeof p.getCurrentTime === "function") {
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
      if (e.key === "Tab" || e.code === "ArrowLeft" || e.code === "ArrowRight") {
        lastInteractionWasKeyboardRef.current = true;
      }

      const activeTag = (document.activeElement?.tagName || "").toLowerCase();
      if (
        activeTag === "input" ||
        activeTag === "textarea" ||
        (document.activeElement as HTMLElement)?.isContentEditable
      ) {
        if (activeTag === "input" && (document.activeElement as HTMLInputElement).type === "range" && e.code === "Space") {
          // Allow Space to toggle play/pause even when seek/volume slider is focused
        } else {
          return;
        }
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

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
        revealControlsRef.current();
      } else if (e.code === "ArrowLeft" || e.key === "j" || e.key === "J") {
        e.preventDefault();
        const next = Math.max(0, position() - 5);
        p.seekTo(next, true);
        setCurrentTime(next);
        revealControlsRef.current();
      } else if (e.code === "ArrowRight" || e.key === "l" || e.key === "L") {
        e.preventDefault();
        const next = position() + 5;
        p.seekTo(next, true);
        setCurrentTime(next);
        revealControlsRef.current();
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        if (typeof p.isMuted === "function") {
          if (p.isMuted()) {
            p.unMute();
            setIsMuted(false);
          } else {
            p.mute();
            setIsMuted(true);
          }
          revealControlsRef.current();
        }
      } else if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        toggleCaptionsRef.current();
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        toggleFullscreenRef.current();
      } else if (e.key === ">" || (e.shiftKey && e.key === ".")) {
        e.preventDefault();
        const currentIndex = SPEEDS.indexOf(speedRef.current);
        if (currentIndex < SPEEDS.length - 1) {
          changeSpeed(SPEEDS[currentIndex + 1]);
          revealControlsRef.current();
        }
      } else if (e.key === "<" || (e.shiftKey && e.key === ",")) {
        e.preventDefault();
        const currentIndex = SPEEDS.indexOf(speedRef.current);
        if (currentIndex > 0) {
          changeSpeed(SPEEDS[currentIndex - 1]);
          revealControlsRef.current();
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
      clearHideTimer();
      if (captionCheckTimerRef.current) clearTimeout(captionCheckTimerRef.current);
      if (captionNoticeTimerRef.current) clearTimeout(captionNoticeTimerRef.current);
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
  }, [embeddable, youtubeId, videoId, courseId, changeSpeed]);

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

  const handleSeekBar = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    setCurrentTime(next);
    playerRef.current?.seekTo?.(next, true);
    revealControls();
  }, [revealControls]);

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
    revealControls();
  }, [isMuted, revealControls]);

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
    revealControls();
  }, [isMuted, revealControls]);

  const cycleSpeed = useCallback(() => {
    const idx = SPEEDS.indexOf(speed);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    changeSpeed(next);
    revealControls();
  }, [speed, changeSpeed, revealControls]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const showControls = !isPlaying || controlsVisible;

  return (
    <div className="player-container">
      {embeddable ? (
        <div
          ref={videoWrapRef}
          onMouseMove={(e) => {
            const last = lastPointerPosRef.current;
            if (last && Math.abs(e.clientX - last.x) < 2 && Math.abs(e.clientY - last.y) < 2) {
              return;
            }
            lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
            revealControls();
          }}
          onMouseLeave={() => {
            lastPointerPosRef.current = null;
            if (playingRef.current && !isScrubbingRef.current) {
              clearHideTimer();
              setControlsVisible(false);
            }
          }}
          onTouchStart={() => {
            revealControls();
          }}
          className={`relative aspect-video w-full overflow-hidden rounded-xl bg-black select-none ${
            isPlaying && !showControls ? "cursor-none" : ""
          }`}
        >
          <div className="h-full w-full pointer-events-none" ref={mountRef} />

          {/* Click-to-play/pause invisible surface */}
          <button
            type="button"
            onPointerDown={(e) => {
              surfacePointerTypeRef.current = e.pointerType || "mouse";
            }}
            onClick={() => {
              if (surfacePointerTypeRef.current === "touch" && isPlaying && !showControls) {
                revealControls();
                return;
              }
              togglePlay();
              revealControls();
            }}
            aria-label={isPlaying ? "Pause video" : "Play video"}
            className={`absolute inset-0 z-10 bg-transparent focus:outline-none ${
              isPlaying && !showControls ? "cursor-none" : "cursor-pointer"
            }`}
          />

          {/* Transient Captions Availability Notice */}
          {captionNotice && (
            <div className="pointer-events-none absolute right-3 top-3 z-30 rounded-lg border border-white/15 bg-black/80 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md shadow-lg">
              {captionNotice}
            </div>
          )}

          {/* Center Play Indicator when paused */}
          {!isPlaying && (
            <button
              type="button"
              onClick={() => {
                togglePlay();
                revealControls();
              }}
              aria-label="Play video"
              className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 flex h-14 w-14 items-center justify-center rounded-full bg-black/70 text-white border border-white/20 backdrop-blur-md shadow-xl transition hover:scale-110 hover:bg-emerald-500 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" className="ml-0.5">
                <polygon points="6 4 20 12 6 20 6 4" />
              </svg>
            </button>
          )}

          {/* Auto-hiding Bottom Overlay Control Bar */}
          <div
            onPointerDown={() => {
              lastInteractionWasKeyboardRef.current = false;
              revealControls();
            }}
            onFocusCapture={() => {
              if (lastInteractionWasKeyboardRef.current) {
                revealControls();
              }
            }}
            className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/55 to-transparent pt-6 pb-2.5 px-3 transition-all duration-200 ${
              showControls
                ? "opacity-100 translate-y-0 pointer-events-auto"
                : "opacity-0 translate-y-1 pointer-events-none"
            }`}
          >
            {/* Emerald Seek Bar */}
            <div className="mb-2 flex items-center">
              <input
                type="range"
                min={0}
                max={Math.max(1, totalDuration)}
                value={Math.min(currentTime, Math.max(1, totalDuration))}
                onPointerDown={startScrubbing}
                onTouchStart={startScrubbing}
                onChange={handleSeekBar}
                aria-label="Seek video"
                className="w-full h-1 hover:h-1.5 transition-[height] cursor-pointer accent-emerald-500 rounded-full bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/80"
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-white">
              {/* Left Controls: Play, Volume, Time */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => {
                    togglePlay();
                    revealControls();
                  }}
                  title={isPlaying ? "Pause (K)" : "Play (K)"}
                  aria-label={isPlaying ? "Pause" : "Play"}
                  className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/80 transition cursor-pointer"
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

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleMute}
                    title={isMuted ? "Unmute (M)" : "Mute (M)"}
                    aria-label={isMuted ? "Unmute" : "Mute"}
                    className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/80 transition cursor-pointer"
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
                    onPointerDown={startScrubbing}
                    onTouchStart={startScrubbing}
                    onChange={handleVolumeChange}
                    aria-label="Volume"
                    className="hidden sm:block w-16 h-1 cursor-pointer accent-emerald-500 rounded-full bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/80"
                  />
                </div>

                <span className="font-mono text-[11px] font-medium text-white/90 tabular-nums ml-1">
                  {formatClock(currentTime)} / {formatClock(totalDuration)}
                </span>
              </div>

              {/* Right Controls: Complete, Speed, Captions (CC), Fullscreen */}
              <div className="flex items-center gap-1 sm:gap-1.5">
                {status === "completed" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10.5px] font-bold text-emerald-300">
                    <CheckCircleIcon size={11} /> Done
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={markComplete}
                    className="rounded-full bg-white/15 hover:bg-emerald-500 hover:text-zinc-950 px-2.5 py-0.5 text-[10.5px] font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/80 transition cursor-pointer"
                  >
                    Mark complete
                  </button>
                )}

                <button
                  type="button"
                  onClick={cycleSpeed}
                  title="Playback speed (click to cycle)"
                  aria-label={`Playback speed ${speed}x`}
                  className="rounded-md px-1.5 py-1 font-mono text-[11px] font-bold text-white/90 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/80 transition cursor-pointer"
                >
                  {speed}×
                </button>

                <button
                  type="button"
                  onClick={toggleCaptions}
                  aria-pressed={captionsEnabled}
                  title={captionsEnabled ? "Turn off captions (C)" : "Turn on captions (C)"}
                  aria-label={captionsEnabled ? "Turn off captions" : "Turn on captions"}
                  className={`relative flex h-7 w-7 items-center justify-center rounded-md border transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/80 ${
                    captionsEnabled
                      ? "border-emerald-400/40 bg-emerald-500/25 text-emerald-300"
                      : "border-transparent text-white/80 hover:bg-white/15 hover:text-white"
                  }`}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2.5" />
                    <path d="M10 10.2a2.1 2.1 0 0 0-3.5 1.8 2.1 2.1 0 0 0 3.5 1.8" />
                    <path d="M17.5 10.2a2.1 2.1 0 0 0-3.5 1.8 2.1 2.1 0 0 0 3.5 1.8" />
                  </svg>
                  {captionsEnabled && (
                    <span className="absolute bottom-0.5 left-1.5 right-1.5 h-0.5 rounded-full bg-emerald-400" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  title={isFullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)"}
                  aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-white/85 hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/80 transition cursor-pointer"
                >
                  {isFullscreen ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M8 3v3a2 2 0 0 1-2 2H3" />
                      <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
                      <path d="M3 16h3a2 2 0 0 1 2 2v3" />
                      <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
                    </svg>
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M8 3H5a2 2 0 0 0-2 2v3" />
                      <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
                      <path d="M3 16v3a2 2 0 0 0 2 2h3" />
                      <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
                    </svg>
                  )}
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
                className="text-neutral-400 hover:text-neutral-600 dark:hover:text-white p-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/80 transition"
                title="Dismiss"
                aria-label="Dismiss"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
