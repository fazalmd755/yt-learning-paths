"use client";

import React, { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import WatchlifyPrismModel, { type WatchlifyScrollState } from "./WatchlifyPrismModel";
import WatchlifySvgFallback from "./WatchlifySvgFallback";

interface WatchlifyCanvasProps {
  scrollStateRef: React.MutableRefObject<WatchlifyScrollState>;
  reducedMotion: boolean;
}

function detectWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") ||
          canvas.getContext("webgl") ||
          canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

export default function WatchlifyCanvas({
  scrollStateRef,
  reducedMotion,
}: WatchlifyCanvasProps) {
  const [webglSupported, setWebglSupported] = useState<boolean | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [isLightMode, setIsLightMode] = useState(false);

  useEffect(() => {
    setWebglSupported(detectWebGL());
    const onResize = () => setIsMobile(window.innerWidth < 768);
    onResize();
    window.addEventListener("resize", onResize);

    // Watch html.light / html.dark theme toggles in real-time
    const syncTheme = () => {
      setIsLightMode(document.documentElement.classList.contains("light"));
    };
    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      window.removeEventListener("resize", onResize);
      observer.disconnect();
    };
  }, []);

  if (webglSupported === false) {
    return <WatchlifySvgFallback />;
  }

  if (webglSupported === null) {
    return null;
  }

  return (
    <div
      className="sticky top-[56px] lg:top-0 z-20 lg:z-[1] h-[32svh] lg:h-auto lg:fixed lg:inset-0 bg-slate-50/95 dark:bg-[#09090b]/95 lg:bg-transparent dark:lg:bg-transparent backdrop-blur-md lg:backdrop-blur-none border-b border-neutral-200/70 dark:border-white/[0.06] lg:border-none pointer-events-none"
      aria-hidden="true"
    >
      <Canvas
        dpr={isMobile ? [1, 1.2] : [1, 1.5]}
        camera={{ position: [0, 0.1, 4.4], fov: 36, near: 0.1, far: 50 }}
        gl={{
          antialias: !isMobile,
          alpha: true,
          powerPreference: "high-performance",
        }}
        style={{ background: "transparent" }}
      >
        <ambientLight intensity={isLightMode ? 0.85 : 0.6} color="#ffffff" />
        <directionalLight position={[4, 5, 4]} intensity={isLightMode ? 1.45 : 1.75} color="#ffffff" />
        <directionalLight position={[-4, 2, -3]} intensity={1.0} color="#10b981" />
        <pointLight position={[2, -1, 2.5]} intensity={1.15} distance={9} color="#F2A65A" />
        <hemisphereLight args={[isLightMode ? "#ffffff" : "#d8dce8", isLightMode ? "#cbd5e1" : "#0b0c10", 0.5]} />

        <WatchlifyPrismModel
          scrollStateRef={scrollStateRef}
          reducedMotion={reducedMotion}
          isLightMode={isLightMode}
        />
      </Canvas>
    </div>
  );
}
