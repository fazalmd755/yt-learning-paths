"use client";

import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion } from "motion/react";
import type { HaldenScrollState } from "./HeadphonesModel";
import HeadphonesSvgFallback from "./HeadphonesSvgFallback";

const LazyHaldenCanvas = lazy(() => import("./HaldenCanvas"));

const EXPLODED_LABELS = [
  {
    name: "Precision Driver",
    detail: "Custom-tuned acoustic diaphragm engineered for pure, uncolored detail.",
  },
  {
    name: "Memory Foam Cushion",
    detail: "Adaptive acoustic-seal cushions wrapped in breathable soft-touch leatherette.",
  },
  {
    name: "Long-Life Battery",
    detail: "Integrated high-density power cell balanced cleanly within the earcup.",
  },
];

export default function HaldenExperience() {
  const containerRef = useRef<HTMLDivElement>(null);
  const explodedSectionRef = useRef<HTMLElement>(null);
  const soundSectionRef = useRef<HTMLElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  // Shared mutable scroll state read directly by R3F useFrame (zero re-renders)
  const scrollStateRef = useRef<HaldenScrollState>({
    progress: 0,
    explode: 0,
  });

  const prefersReducedMotion = Boolean(useReducedMotion());
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      // Master scroll progress (0 -> 1)
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: prefersReducedMotion ? false : 0.6,
        onUpdate: (self) => {
          const p = self.progress;
          scrollStateRef.current.progress = p;

          // Exploded view peaks cleanly around section 3 (progress ~ 0.5)
          const distFromExplode = Math.abs(p - 0.5);
          const explodeAmount = Math.max(0, 1 - distFromExplode / 0.19);
          scrollStateRef.current.explode = explodeAmount * explodeAmount * (3 - 2 * explodeAmount);

          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${p})`;
          }
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const scrollToSound = () => {
    soundSectionRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  const handleWaitlistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Subtle top progress hairline */}
      <div
        className="fixed top-0 left-0 right-0 z-30 h-[2px] bg-[rgba(244,244,245,0.06)]"
        aria-hidden="true"
      >
        <div
          ref={progressBarRef}
          className="h-full origin-left bg-[#F2A65A]"
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      {/* Minimal Studio Header */}
      <header className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between px-5 py-5 md:px-[6vw] pointer-events-none">
        <a
          href="#hero"
          className="halden-heading halden-interactive text-sm md:text-base font-semibold tracking-[0.18em] text-[#F4F4F5] uppercase"
        >
          HALDEN
        </a>
        <a
          href="#waitlist"
          className="halden-interactive inline-flex min-h-[40px] items-center rounded-full border border-[rgba(244,244,245,0.14)] bg-[#0B0C10]/70 px-4 text-xs font-medium tracking-wide text-[#F4F4F5] backdrop-blur-md transition-colors hover:border-[#F2A65A] hover:text-[#F2A65A]"
        >
          Join Waitlist
        </a>
      </header>

      {/* Fixed Lazy-Loaded 3D Canvas */}
      <Suspense fallback={<HeadphonesSvgFallback />}>
        <LazyHaldenCanvas
          scrollStateRef={scrollStateRef}
          reducedMotion={prefersReducedMotion}
        />
      </Suspense>

      {/* Scroll Storytelling Content */}
      <main className="halden-content-layer">
        {/* SECTION 1 — HERO (0%) */}
        <section id="hero" className="halden-section">
          <div className="halden-section-inner max-w-xl">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            >
              <h1 className="halden-heading text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-semibold text-[#F4F4F5] leading-[0.95]">
                HALDEN ONE
              </h1>
              <p className="mt-4 md:mt-5 text-base sm:text-lg md:text-xl text-[#8B8F9A] font-normal tracking-tight">
                Sound Beyond Silence.
              </p>
              <div className="mt-8 md:mt-10">
                <button
                  type="button"
                  onClick={scrollToSound}
                  className="halden-interactive inline-flex min-h-[48px] items-center gap-3 rounded-full bg-[#F2A65A] px-7 py-3.5 text-sm font-medium text-[#0B0C10] transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>Discover the Experience</span>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 14 14"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M7 1.5V12.5M7 12.5L2 7.5M7 12.5L12 7.5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* SECTION 2 — SOUND (25%) */}
        <section ref={soundSectionRef} className="halden-section md:justify-end">
          <div className="halden-section-inner max-w-lg">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <h2 className="halden-heading text-3xl sm:text-4xl md:text-5xl font-semibold text-[#F4F4F5] leading-[1.06]">
                ENGINEERED FOR EVERY NOTE.
              </h2>
              <p className="mt-5 text-sm sm:text-base text-[#8B8F9A] leading-relaxed">
                Every acoustic chamber is sculpted to eliminate resonance and let
                instruments breathe. From hushed studio vocals to deep, controlled
                lows, HALDEN ONE renders sound with quiet authority and effortless
                clarity.
              </p>
            </motion.div>
          </div>
        </section>

        {/* SECTION 3 — EXPLODED VIEW (50%) */}
        <section ref={explodedSectionRef} className="halden-section">
          <div className="halden-section-inner max-w-md">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <h2 className="halden-heading text-2xl sm:text-3xl md:text-4xl font-semibold text-[#F4F4F5] leading-[1.1]">
                PRECISION ARCHITECTURE.
              </h2>

              <ul className="mt-7 space-y-5 border-l border-[rgba(242,166,90,0.35)] pl-5">
                {EXPLODED_LABELS.map((item, idx) => (
                  <motion.li
                    key={item.name}
                    initial={prefersReducedMotion ? false : { opacity: 0, x: -12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{
                      duration: 0.5,
                      delay: idx * 0.1,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="space-y-1"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#F2A65A]" />
                      <h3 className="halden-heading text-base sm:text-lg font-medium text-[#F4F4F5]">
                        {item.name}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-[#8B8F9A] leading-relaxed">
                      {item.detail}
                    </p>
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          </div>
        </section>

        {/* SECTION 4 — COMFORT (75%) */}
        <section className="halden-section md:justify-end">
          <div className="halden-section-inner max-w-lg">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <h2 className="halden-heading text-3xl sm:text-4xl md:text-5xl font-semibold text-[#F4F4F5] leading-[1.06]">
                COMFORT WITHOUT COMPROMISE.
              </h2>
              <p className="mt-5 text-sm sm:text-base text-[#8B8F9A] leading-relaxed">
                Balanced weight distribution meets a contoured headband and
                articulated metallic yokes that adapt naturally to your profile.
                Designed to disappear over hours of uninterrupted listening.
              </p>
            </motion.div>
          </div>
        </section>

        {/* SECTION 5 — CLOSING (100%) */}
        <section
          id="waitlist"
          className="halden-section flex-col justify-end md:justify-end pb-10 md:pb-14 text-center"
        >
          <div className="halden-section-inner mx-auto max-w-2xl w-full flex flex-col items-center">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center"
            >
              <h2 className="halden-heading text-3xl sm:text-5xl md:text-6xl font-semibold text-[#F4F4F5] leading-[1.04]">
                ENTER A DIFFERENT WORLD.
              </h2>

              <div className="mt-8 halden-interactive">
                {!waitlistOpen && !submitted && (
                  <button
                    type="button"
                    onClick={() => setWaitlistOpen(true)}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#F2A65A] px-8 py-3.5 text-sm font-medium text-[#0B0C10] transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
                  >
                    Join the Waitlist
                  </button>
                )}

                {waitlistOpen && !submitted && (
                  <form
                    onSubmit={handleWaitlistSubmit}
                    className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full max-w-md mx-auto"
                  >
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      aria-label="Email address for waitlist"
                      className="min-h-[48px] flex-1 rounded-full border border-[rgba(244,244,245,0.16)] bg-[#12141A]/90 px-5 text-sm text-[#F4F4F5] placeholder:text-[#8B8F9A] focus:border-[#F2A65A] focus:outline-none backdrop-blur-md"
                    />
                    <button
                      type="submit"
                      className="min-h-[48px] rounded-full bg-[#F2A65A] px-6 text-sm font-medium text-[#0B0C10] transition hover:opacity-90"
                    >
                      Request Access
                    </button>
                  </form>
                )}

                {submitted && (
                  <p className="rounded-full border border-[rgba(242,166,90,0.35)] bg-[#12141A]/85 px-6 py-3 text-sm text-[#F4F4F5] backdrop-blur-md">
                    You are on the list. We will reach out to{" "}
                    <span className="text-[#F2A65A]">{email}</span>.
                  </p>
                )}
              </div>
            </motion.div>

            {/* Minimal Footer */}
            <footer className="mt-14 pt-6 border-t border-[rgba(244,244,245,0.08)] w-full flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#8B8F9A]">
              <span className="halden-heading tracking-[0.16em] uppercase text-[#F4F4F5]">
                HALDEN ONE
              </span>
              <span>Crafted for quiet listening.</span>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
}
