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
      {/* 1. Top Center Subtle Monochrome Spotlight Beam */}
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
          background: "radial-gradient(ellipse at center, rgba(255, 255, 255, 0.06) 0%, rgba(161, 161, 170, 0.025) 40%, transparent 72%)",
          filter: "blur(80px)",
        }}
      />

      {/* 2. Subtle Left Studio Rim Depth */}
      <div
        className="anim-orb-left"
        style={{
          position: "absolute",
          top: "100px",
          left: "4%",
          width: "640px",
          height: "640px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255, 255, 255, 0.025) 0%, rgba(113, 113, 122, 0.015) 45%, transparent 70%)",
          filter: "blur(95px)",
        }}
      />

      {/* 3. Subtle Right Studio Rim Depth */}
      <div
        className="anim-orb-right"
        style={{
          position: "absolute",
          top: "120px",
          right: "4%",
          width: "640px",
          height: "640px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(244, 244, 245, 0.025) 0%, rgba(82, 82, 91, 0.015) 45%, transparent 70%)",
          filter: "blur(100px)",
        }}
      />
    </div>
  );
}
