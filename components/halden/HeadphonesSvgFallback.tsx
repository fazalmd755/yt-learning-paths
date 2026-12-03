"use client";

import React from "react";

export default function HeadphonesSvgFallback() {
  return (
    <div
      className="fixed inset-0 z-[1] flex items-center justify-center md:justify-end md:pr-[10vw] pointer-events-none select-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 360 360"
        className="w-[260px] h-[260px] md:w-[420px] md:h-[420px] opacity-85"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="haldenGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F2A65A" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#0B0C10" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="haldenMetal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F2A65A" />
            <stop offset="100%" stopColor="#A66A2E" />
          </linearGradient>
        </defs>

        <circle cx="180" cy="180" r="165" fill="url(#haldenGlow)" />

        {/* Headband */}
        <path
          d="M72 190 C72 86, 288 86, 288 190"
          stroke="#252830"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M84 185 C84 102, 276 102, 276 185"
          stroke="#14161B"
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* Metallic Yoke Collars */}
        <rect x="64" y="182" width="16" height="22" rx="4" fill="url(#haldenMetal)" />
        <rect x="280" y="182" width="16" height="22" rx="4" fill="url(#haldenMetal)" />

        {/* Left Earcup */}
        <rect x="52" y="198" width="44" height="86" rx="22" fill="#1D1F26" stroke="#343844" strokeWidth="2" />
        <rect x="86" y="204" width="16" height="74" rx="8" fill="#121318" />
        <ellipse cx="66" cy="241" rx="7" ry="24" stroke="#F2A65A" strokeWidth="2" opacity="0.85" />

        {/* Right Earcup */}
        <rect x="264" y="198" width="44" height="86" rx="22" fill="#1D1F26" stroke="#343844" strokeWidth="2" />
        <rect x="258" y="204" width="16" height="74" rx="8" fill="#121318" />
        <ellipse cx="294" cy="241" rx="7" ry="24" stroke="#F2A65A" strokeWidth="2" opacity="0.85" />

        {/* Subtle Studio Shadow */}
        <ellipse cx="180" cy="316" rx="95" ry="12" fill="#000000" opacity="0.45" />
      </svg>
    </div>
  );
}
