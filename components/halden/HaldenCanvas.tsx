"use client";

import React, { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import HeadphonesModel, { type HaldenScrollState } from "./HeadphonesModel";
import HeadphonesSvgFallback from "./HeadphonesSvgFallback";

interface HaldenCanvasProps {
  scrollStateRef: React.MutableRefObject<HaldenScrollState>;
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

export default function HaldenCanvas({
  scrollStateRef,
  reducedMotion,
}: HaldenCanvasProps) {
  const [webglSupported, setWebglSupported] = useState<boolean | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setWebglSupported(detectWebGL());
    const updateSize = () => setIsMobile(window.innerWidth < 768);
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  if (webglSupported === false) {
    return <HeadphonesSvgFallback />;
  }

  if (webglSupported === null) {
    return null;
  }

  return (
    <div className="halden-canvas-layer" aria-hidden="true">
      <Canvas
        dpr={isMobile ? [1, 1.2] : [1, 1.5]}
        camera={{ position: [0, 0.15, 4.35], fov: 36, near: 0.1, far: 50 }}
        gl={{
          antialias: !isMobile,
          alpha: true,
          powerPreference: "high-performance",
        }}
        style={{ background: "transparent" }}
      >
        {/* Soft Studio Lighting */}
        <ambientLight intensity={0.55} color="#e4e6ec" />
        <directionalLight
          position={[4, 5, 4]}
          intensity={1.75}
          color="#fff7ed"
        />
        <directionalLight
          position={[-4, 2.5, -3]}
          intensity={1.15}
          color="#b9c6e2"
        />
        <pointLight
          position={[2.2, -1.2, 2.5]}
          intensity={1.3}
          distance={9}
          color="#F2A65A"
        />
        <hemisphereLight
          args={["#d8dce8", "#0b0c10", 0.45]}
        />

        <HeadphonesModel
          scrollStateRef={scrollStateRef}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  );
}
