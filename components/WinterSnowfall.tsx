"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "watchlify-winter-snow";
const EVENT_NAME = "watchlify-snow-change";

type FlakeKind = "mist" | "puff" | "bokeh" | "crystal";

type Flake = {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rotation: number;
  vr: number;
  opacity: number;
  kind: FlakeKind;
  paletteIndex: 0 | 1 | 2;
};

function readInitialPreference(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "off") return false;
    if (saved === "on") return true;
    return !window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  } catch {
    return true;
  }
}

function writePreference(next: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
  } catch {
    // Ignore storage quota or private-mode errors
  }
  window.dispatchEvent(new CustomEvent<boolean>(EVENT_NAME, { detail: next }));
}

export function useWinterSnow() {
  const [mounted, setMounted] = useState(false);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    setMounted(true);
    setEnabled(readInitialPreference());

    const handleCustom = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      if (typeof custom.detail === "boolean") {
        setEnabled(custom.detail);
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setEnabled(e.newValue !== "off");
      }
    };

    window.addEventListener(EVENT_NAME, handleCustom);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(EVENT_NAME, handleCustom);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const toggle = useCallback(() => {
    const next = !enabled;
    setEnabled(next);
    writePreference(next);
  }, [enabled]);

  return { mounted, enabled, toggle };
}

function createFlake(width: number, height: number, spawnTop = false): Flake {
  const roll = Math.random();
  const kind: FlakeKind =
    roll < 0.42 ? "mist" : roll < 0.72 ? "puff" : roll < 0.86 ? "crystal" : "bokeh";

  let r: number;
  let vy: number;
  let vx: number;
  let opacity: number;

  if (kind === "mist") {
    r = 1.6 + Math.random() * 1.4;
    vy = 18 + Math.random() * 18;
    vx = 4 + Math.random() * 8;
    opacity = 0.28 + Math.random() * 0.28;
  } else if (kind === "puff") {
    r = 3.0 + Math.random() * 2.2;
    vy = 26 + Math.random() * 20;
    vx = 7 + Math.random() * 11;
    opacity = 0.42 + Math.random() * 0.32;
  } else if (kind === "crystal") {
    r = 4.6 + Math.random() * 4.2;
    vy = 24 + Math.random() * 22;
    vx = 6 + Math.random() * 12;
    opacity = 0.38 + Math.random() * 0.34;
  } else {
    r = 6.5 + Math.random() * 5.5;
    vy = 32 + Math.random() * 24;
    vx = 10 + Math.random() * 14;
    opacity = 0.16 + Math.random() * 0.16;
  }

  const pRoll = Math.random();
  const paletteIndex: 0 | 1 | 2 = pRoll < 0.48 ? 0 : pRoll < 0.82 ? 1 : 2;

  return {
    x: spawnTop ? Math.random() * (width + 80) - 60 : Math.random() * width,
    y: spawnTop ? -14 - Math.random() * 34 : Math.random() * height,
    r,
    vy,
    vx,
    swayAmp: 8 + Math.random() * 12,
    swayFreq: 0.45 + Math.random() * 0.65,
    phase: Math.random() * Math.PI * 2,
    rotation: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.9,
    opacity,
    kind,
    paletteIndex,
  };
}

function buildPuffSprites(colors: [string, string, string]): HTMLCanvasElement[] {
  const size = 48;
  const half = size / 2;

  return colors.map((rgb) => {
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const octx = off.getContext("2d");
    if (!octx) return off;

    const grad = octx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, `rgba(${rgb}, 0.96)`);
    grad.addColorStop(0.28, `rgba(${rgb}, 0.72)`);
    grad.addColorStop(0.62, `rgba(${rgb}, 0.24)`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);

    octx.fillStyle = grad;
    octx.beginPath();
    octx.arc(half, half, half, 0, Math.PI * 2);
    octx.fill();
    return off;
  });
}

function drawIceCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  rgb: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
  ctx.lineWidth = Math.max(0.85, radius * 0.14);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const branchOffset = radius * 0.56;
  const branchLen = radius * 0.34;

  // 6 symmetric crystal arms with delicate side chevrons
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ctx.moveTo(0, 0);
    ctx.lineTo(cos * radius, sin * radius);

    const bx = cos * branchOffset;
    const by = sin * branchOffset;
    const leftAngle = angle + Math.PI / 4;
    const rightAngle = angle - Math.PI / 4;

    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(leftAngle) * branchLen, by + Math.sin(leftAngle) * branchLen);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(rightAngle) * branchLen, by + Math.sin(rightAngle) * branchLen);
  }
  ctx.stroke();

  // Tiny frosted center glint
  ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.9, alpha * 1.15).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.8, radius * 0.16), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function WinterSnowfallOverlay() {
  const { mounted, enabled } = useWinterSnow();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!mounted || !enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const darkColors: [string, string, string] = ["255, 255, 255", "224, 242, 254", "186, 230, 253"];
    const lightColors: [string, string, string] = ["56, 189, 248", "14, 165, 233", "100, 116, 139"];

    const darkSprites = buildPuffSprites(darkColors);
    const lightSprites = buildPuffSprites(lightColors);

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let isLight = document.documentElement.classList.contains("light");

    const computeTargetCount = (w: number, h: number) =>
      Math.max(60, Math.min(180, Math.round((w * h) / 8600)));

    let flakes: Flake[] = Array.from({ length: computeTargetCount(width, height) }, () =>
      createFlake(width, height, false)
    );

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = computeTargetCount(width, height);
      if (flakes.length < target) {
        while (flakes.length < target) flakes.push(createFlake(width, height, false));
      } else if (flakes.length > target) {
        flakes.length = target;
      }
    };

    resize();

    const observer = new MutationObserver(() => {
      isLight = document.documentElement.classList.contains("light");
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    window.addEventListener("resize", resize);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      const palette = isLight ? lightColors : darkColors;
      const sprites = isLight ? lightSprites : darkSprites;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.vy * dt;
        const swayX = Math.sin(elapsed * f.swayFreq + f.phase) * f.swayAmp;
        f.x += (f.vx + swayX) * dt;
        f.rotation += f.vr * dt;

        if (f.y > height + 18) {
          flakes[i] = createFlake(width, height, true);
          continue;
        }
        if (f.x < -24) f.x = width + 18;
        else if (f.x > width + 24) f.x = -18;

        const alpha = isLight ? f.opacity * 0.62 : f.opacity;

        if (f.kind === "crystal") {
          drawIceCrystal(ctx, f.x, f.y, f.r, f.rotation, palette[f.paletteIndex], alpha);
        } else {
          const sprite = sprites[f.paletteIndex];
          const diameter = f.r * 2;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.drawImage(sprite, f.x - f.r, f.y - f.r, diameter, diameter);
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      observer.disconnect();
    };
  }, [mounted, enabled]);

  if (!mounted || !enabled) return null;

  return <canvas ref={canvasRef} aria-hidden="true" className="winter-snow-canvas" />;
}

export function WinterTreeIcon({ size = 19, muted = false }: { size?: number; muted?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{
        display: "block",
        flexShrink: 0,
        filter: muted ? "grayscale(1) opacity(0.52)" : "none",
        transition: "filter 0.2s ease",
      }}
    >
      {/* Gold star */}
      <path
        d="M12 1.8L12.85 3.6L14.8 3.85L13.35 5.2L13.72 7.15L12 6.2L10.28 7.15L10.65 5.2L9.2 3.85L11.15 3.6L12 1.8Z"
        fill="#FBBF24"
      />
      {/* Tree tiers */}
      <path d="M12 5.4L6.8 11.4H17.2L12 5.4Z" fill="#34D399" />
      <path d="M12 9.1L5.2 15.8H18.8L12 9.1Z" fill="#10B981" />
      <path d="M12 13L3.9 20.1H20.1L12 13Z" fill="#059669" />
      {/* Subtle snow frosted tips */}
      <path
        d="M7.7 11.4C9.1 10.6 10.3 11.4 11.7 10.8C13.2 11.5 14.5 10.6 16.3 11.4"
        stroke="#FFFFFF"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.92"
      />
      <path
        d="M6.2 15.8C8.1 15 9.8 15.9 11.8 15.1C13.8 16 15.6 14.9 17.8 15.8"
        stroke="#FFFFFF"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.92"
      />
      {/* Ornaments */}
      <circle cx="10.4" cy="9.4" r="0.9" fill="#EF4444" />
      <circle cx="14.1" cy="12.9" r="0.95" fill="#FACC15" />
      <circle cx="8.9" cy="14.3" r="0.9" fill="#38BDF8" />
      <circle cx="11.8" cy="17.8" r="0.95" fill="#EF4444" />
      <circle cx="15.8" cy="18.2" r="0.85" fill="#FACC15" />
      {/* Trunk */}
      <rect x="10.6" y="20" width="2.8" height="2.6" rx="0.6" fill="#9A6332" />
    </svg>
  );
}
