"use client";

import React from "react";

export default function WatchlifySvgFallback() {
  return (
    <div
      className="hidden md:flex fixed inset-0 z-[1] items-center justify-center lg:justify-end lg:pr-[10vw] pointer-events-none select-none opacity-85"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 360 260"
        className="w-[260px] h-[190px] md:w-[420px] md:h-[300px]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x="32"
          y="36"
          width="296"
          height="184"
          rx="42"
          fill="#FF0000"
        />
        <path d="M158 98L214 128L158 158V98Z" fill="#FFFFFF" />
      </svg>
    </div>
  );
}
