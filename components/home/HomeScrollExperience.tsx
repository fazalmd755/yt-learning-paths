"use client";

import React, { Suspense, lazy, useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion } from "motion/react";
import HeroUrlInput from "@/components/HeroUrlInput";
import LeaderboardHomePreview from "@/components/LeaderboardHomePreview";
import SiteFooter from "@/components/SiteFooter";
import { ArrowRightIcon, CheckIcon } from "@/components/Icons";
import type { WatchlifyScrollState } from "./WatchlifyPrismModel";
import WatchlifySvgFallback from "./WatchlifySvgFallback";

const LazyWatchlifyCanvas = lazy(() => import("./WatchlifyCanvas"));

interface HighlightItem {
  number: string;
  title: string;
  subtitle: string;
  description: string;
}

interface FaqItem {
  q: string;
  a: string;
}

interface HomeScrollExperienceProps {
  highlights: HighlightItem[];
  faqs: FaqItem[];
}

const ARCHITECTURE_LAYERS = [
  {
    name: "Zero-Distraction Player",
    detail: "No feeds, no shorts, no comments. Exact-second auto-resume across devices.",
  },
  {
    name: "Timestamped Notes",
    detail: "Anchor notes to the exact second. Click any timestamp to jump straight back.",
  },
  {
    name: "24/7 AI Study Tutor",
    detail: "Instant takeaways, practice quizzes, and contextual doubt resolution.",
  },
];

export default function HomeScrollExperience({
  highlights,
  faqs,
}: HomeScrollExperienceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollStateRef = useRef<WatchlifyScrollState>({
    progress: 0,
    explode: 0,
  });

  const prefersReducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: prefersReducedMotion ? false : 0.6,
        onUpdate: (self) => {
          const p = self.progress;
          scrollStateRef.current.progress = p;

          const distFromExplode = Math.abs(p - 0.5);
          const explodeAmount = Math.max(0, 1 - distFromExplode / 0.18);
          scrollStateRef.current.explode =
            explodeAmount * explodeAmount * (3 - 2 * explodeAmount);
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Fixed Lazy-Loaded 3D Canvas */}
      <Suspense fallback={<WatchlifySvgFallback />}>
        <LazyWatchlifyCanvas
          scrollStateRef={scrollStateRef}
          reducedMotion={prefersReducedMotion}
        />
      </Suspense>

      {/* Foreground Content Layer */}
      <div className="relative z-10 pointer-events-none">
        {/* SECTION 1 — HERO (0%) */}
        <section className="min-h-[62svh] md:min-h-[100svh] flex items-start md:items-center px-5 sm:px-8 md:px-[5vw] pt-4 sm:pt-6 md:pt-24 pb-20 md:pb-12">
          <div className="w-full max-w-xl md:max-w-[46%] lg:max-w-[44%] mx-auto md:mx-0 pointer-events-auto rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] md:border-none bg-white dark:bg-[#09090b] md:bg-transparent shadow-[0_12px_36px_-12px_rgba(15,23,42,0.08)] md:shadow-none dark:shadow-none p-7 sm:p-9 md:p-0 md:pr-4">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <h1 className="text-[1.75rem] sm:text-4xl md:text-3xl lg:text-4xl xl:text-6xl font-bold tracking-tight text-neutral-900 dark:text-[#F4F4F5] leading-[1.12]">
                The world&apos;s best education is on YouTube.{" "}
                <span className="text-emerald-600 dark:text-emerald-400">
                  The worst distractions are too.
                </span>
              </h1>

              <p className="mt-4 text-sm sm:text-base text-neutral-600 dark:text-[#8B8F9A] leading-relaxed max-w-md">
                Turn any YouTube playlist into a calm, structured course with
                timestamped notes and daily study streaks.
              </p>

              {/* Frictionless Try-It-Now URL Input */}
              <div className="mt-6">
                <HeroUrlInput />
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-4">
                <Link
                  href="/login"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-zinc-200 px-6 py-3 text-sm font-semibold !text-white dark:!text-[#09090b] transition"
                >
                  <span>Start learning for free</span>
                  <ArrowRightIcon size={15} />
                </Link>
                <a
                  href="#comparison"
                  className="inline-flex min-h-[46px] items-center gap-1.5 text-sm font-medium text-neutral-600 dark:text-[#8B8F9A] hover:text-neutral-900 dark:hover:text-[#F4F4F5] transition"
                >
                  <span>See the difference</span>
                  <span aria-hidden="true">↓</span>
                </a>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-neutral-500 dark:text-[#8B8F9A]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckIcon size={13} className="text-emerald-500" />
                  Free forever
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckIcon size={13} className="text-emerald-500" />
                  Zero distractions
                </span>
                <Link
                  href="/syllabus/select"
                  className="underline underline-offset-4 hover:text-neutral-900 dark:hover:text-white transition"
                >
                  Explore playlists
                </Link>
                <Link
                  href="/planner"
                  className="underline underline-offset-4 hover:text-neutral-900 dark:hover:text-white transition"
                >
                  Plan your week
                </Link>
                <Link
                  href="/leaderboard"
                  className="underline underline-offset-4 hover:text-neutral-900 dark:hover:text-white transition"
                >
                  Leaderboard
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* SECTION 2 — DISTRACTION-FREE FOCUS (25%) */}
        <section
          id="comparison"
          className="min-h-[62svh] md:min-h-[100svh] flex items-start md:items-center md:justify-end px-5 sm:px-8 md:px-[5vw] pt-8 md:pt-24 pb-16 md:pb-14"
        >
          <div className="w-full max-w-xl md:max-w-[46%] lg:max-w-[44%] mx-auto md:mx-0 pointer-events-auto rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] md:border-none bg-white dark:bg-[#09090b] md:bg-transparent p-7 sm:p-9 md:p-0 md:pl-4">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <h2 className="text-2xl sm:text-3xl md:text-2xl lg:text-4xl font-bold tracking-tight text-neutral-900 dark:text-[#F4F4F5] leading-tight">
                Designed to finish courses, not feed algorithms.
              </h2>
              <p className="mt-3 text-sm text-neutral-600 dark:text-[#8B8F9A] leading-relaxed">
                Regular YouTube pulls you into shorts and sidebars. Watchlify leaves only your syllabus, your notes, and your progress.
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-5 pt-5 border-t border-neutral-200/70 dark:border-white/[0.08]">
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-zinc-500">
                    Regular YouTube
                  </p>
                  <ul className="space-y-1.5 text-xs text-neutral-600 dark:text-[#8B8F9A]">
                    <li>— Clickbait sidebars &amp; shorts</li>
                    <li>— Lost timestamps across devices</li>
                    <li>— Zero habit accountability</li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Watchlify
                  </p>
                  <ul className="space-y-1.5 text-xs text-neutral-800 dark:text-[#F4F4F5]">
                    <li className="flex items-start gap-2">
                      <CheckIcon size={13} className="text-emerald-500 mt-0.5 shrink-0" />
                      <span>Pure syllabus with zero feeds</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckIcon size={13} className="text-emerald-500 mt-0.5 shrink-0" />
                      <span>Exact-second auto-resume</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckIcon size={13} className="text-emerald-500 mt-0.5 shrink-0" />
                      <span>Daily streaks &amp; AI tutor</span>
                    </li>
                  </ul>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* SECTION 3 — EXPLODED ARCHITECTURE (50%) */}
        <section className="min-h-[62svh] md:min-h-[100svh] flex items-start md:items-center px-5 sm:px-8 md:px-[5vw] pt-8 md:pt-24 pb-16 md:pb-14">
          <div className="w-full max-w-xl md:max-w-[46%] lg:max-w-[44%] mx-auto md:mx-0 pointer-events-auto rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] md:border-none bg-white dark:bg-[#09090b] md:bg-transparent p-7 sm:p-9 md:p-0 md:pr-6">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <h2 className="text-2xl sm:text-3xl md:text-2xl lg:text-4xl font-bold tracking-tight text-neutral-900 dark:text-[#F4F4F5]">
                Structured learning. Zero friction.
              </h2>

              <ul className="mt-6 space-y-4 border-l border-emerald-500/40 pl-5">
                {ARCHITECTURE_LAYERS.map((layer, idx) => (
                  <motion.li
                    key={layer.name}
                    initial={prefersReducedMotion ? false : { opacity: 0, x: -12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{
                      duration: 0.5,
                      delay: idx * 0.08,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="space-y-1"
                  >
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      <h3 className="text-sm sm:text-base font-semibold text-neutral-900 dark:text-[#F4F4F5]">
                        {layer.name}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-neutral-600 dark:text-[#8B8F9A] leading-relaxed">
                      {layer.detail}
                    </p>
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          </div>
        </section>

        {/* SECTION 4 — CURATED WORKFLOWS & USE CASES (75%) */}
        <section
          id="features"
          className="min-h-[62svh] md:min-h-[100svh] flex items-start md:items-center md:justify-end px-5 sm:px-8 md:px-[5vw] pt-8 md:pt-24 pb-16 md:pb-14"
        >
          <div className="w-full max-w-xl md:max-w-[46%] lg:max-w-[44%] mx-auto md:mx-0 pointer-events-auto rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] md:border-none bg-white dark:bg-[#09090b] md:bg-transparent p-7 sm:p-9 md:p-0 md:pl-4 space-y-5">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-5"
            >
              <div>
                <h2 className="text-2xl sm:text-3xl md:text-2xl lg:text-4xl font-bold tracking-tight text-neutral-900 dark:text-[#F4F4F5]">
                  Built for serious self-directed learners.
                </h2>
                <p className="mt-2 text-sm text-neutral-600 dark:text-[#8B8F9A]">
                  From GATE &amp; CS crash courses to full-stack engineering roadmaps.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-neutral-200/70 dark:border-white/[0.08]">
                {highlights.map((item) => (
                  <div key={item.number} className="space-y-1">
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-[#F4F4F5]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-neutral-600 dark:text-[#8B8F9A] leading-relaxed">
                      {item.subtitle}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* SECTION 5 — FAQs & CLOSING CTA (100%) */}
        <section
          id="faqs"
          className="px-4 sm:px-6 md:px-[6vw] pt-10 md:pt-[48svh] pb-20 md:pb-10 pointer-events-auto bg-gradient-to-t from-slate-50 via-slate-50/95 dark:from-[#09090b] dark:via-[#09090b]/95 to-transparent"
        >
          <div className="mx-auto max-w-3xl space-y-14">
            {/* Closing CTA */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="text-center space-y-5 pt-8"
            >
              <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-neutral-900 dark:text-[#F4F4F5]">
                This time,{" "}
                <span className="text-emerald-600 dark:text-emerald-400">
                  you will finish the course.
                </span>
              </h2>
              <p className="text-sm sm:text-base text-neutral-600 dark:text-[#8B8F9A] max-w-lg mx-auto">
                Free forever with your Google account.
              </p>
              <div className="pt-2">
                <Link
                  href="/login"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-zinc-200 px-8 py-3.5 text-sm font-semibold !text-white dark:!text-[#09090b] transition"
                >
                  <span>Start learning for free with Google</span>
                  <ArrowRightIcon size={16} />
                </Link>
              </div>
            </motion.div>

            {/* Live Public Study Leaderboard Preview */}
            <LeaderboardHomePreview />

            {/* Minimal FAQ Accordion */}
            <div className="rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-white/95 dark:bg-[#09090b]/95 shadow-[0_12px_36px_-12px_rgba(15,23,42,0.07)] dark:shadow-none p-5 md:p-7">
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-[#F4F4F5] mb-4">
                Frequently Asked Questions
              </h3>
              <div className="divide-y divide-neutral-200/70 dark:divide-white/[0.06]">
                {faqs.map((faq, index) => (
                  <details key={index} className="py-3.5 group" open={index === 0}>
                    <summary className="flex cursor-pointer items-center justify-between text-sm font-medium text-neutral-900 dark:text-[#F4F4F5] list-none">
                      <span>{faq.q}</span>
                      <span
                        className="text-neutral-400 transition-transform group-open:rotate-180"
                        aria-hidden="true"
                      >
                        ⌄
                      </span>
                    </summary>
                    <p className="mt-2.5 text-xs sm:text-sm text-neutral-600 dark:text-[#8B8F9A] leading-relaxed">
                      {faq.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-16">
            <SiteFooter />
          </div>
        </section>
      </div>
    </div>
  );
}
