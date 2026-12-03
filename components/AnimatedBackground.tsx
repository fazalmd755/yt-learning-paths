"use client";

import React from "react";

export default function AnimatedBackground() {
  return (
    <div
      aria-hidden="true"
      className="app-background-layer"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {/* 1. Refined Sleek Studio Grid with smooth radial fade */}
      <div
        className="tech-grid-overlay"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(to right, rgba(255, 255, 255, 0.035) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.035) 1px, transparent 1px)
          `,
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(ellipse 85% 65% at 50% 25%, black 35%, transparent 85%)",
          WebkitMaskImage: "radial-gradient(ellipse 85% 65% at 50% 25%, black 35%, transparent 85%)",
        }}
      />

      {/* 2. Top Center Subtle Monochrome Spotlight Beam */}
      <div
        className="anim-spotlight"
        style={{
          position: "absolute",
          top: "-180px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "980px",
          height: "520px",
          borderRadius: "50%",
          background: "radial-gradient(ellipse at center, rgba(255, 255, 255, 0.07) 0%, rgba(161, 161, 170, 0.03) 40%, transparent 72%)",
          filter: "blur(80px)",
        }}
      />

      {/* 3. Subtle Left Studio Rim Depth */}
      <div
        className="anim-orb-left"
        style={{
          position: "absolute",
          top: "100px",
          left: "4%",
          width: "640px",
          height: "640px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255, 255, 255, 0.03) 0%, rgba(113, 113, 122, 0.02) 45%, transparent 70%)",
          filter: "blur(95px)",
        }}
      />

      {/* 4. Subtle Right Studio Rim Depth */}
      <div
        className="anim-orb-right"
        style={{
          position: "absolute",
          top: "120px",
          right: "4%",
          width: "640px",
          height: "640px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(244, 244, 245, 0.03) 0%, rgba(82, 82, 91, 0.02) 45%, transparent 70%)",
          filter: "blur(100px)",
        }}
      />
    </div>
  );
}
