"use client";

import React, { Suspense, lazy, useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion } from "motion/react";
import HeroUrlInput from "@/components/HeroUrlInput";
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
    detail:
      "Strips away recommended feeds, shorts, and comments — leaving only your video and exact-second auto-resume.",
  },
  {
    name: "Timestamped Notes",
    detail:
      "Rich study notes anchored to the exact second of the lecture. Click any timestamp to jump straight back.",
  },
  {
    name: "24/7 AI Study Tutor",
    detail:
      "Instant lesson takeaways, practice quizzes, and contextual doubt resolution synced to where you paused.",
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
        <section className="min-h-[62svh] lg:min-h-[100svh] flex items-start lg:items-center px-4 sm:px-6 lg:px-[5vw] pt-16 sm:pt-14 lg:pt-24 pb-24 lg:pb-12">
          <div className="w-full max-w-2xl lg:max-w-[44%] pointer-events-auto rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] lg:border-none bg-white/95 dark:bg-[#09090b]/92 lg:bg-transparent backdrop-blur-md lg:backdrop-blur-none p-5 sm:p-6 lg:p-0 lg:pr-4">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <h1 className="text-3xl sm:text-4xl lg:text-4xl xl:text-6xl font-bold tracking-tight text-neutral-900 dark:text-[#F4F4F5] leading-[1.06]">
                The world&apos;s best education is on YouTube.{" "}
                <span className="text-emerald-600 dark:text-emerald-400">
                  The worst distractions are too.
                </span>
              </h1>

              <p className="mt-5 text-sm sm:text-base md:text-lg text-neutral-600 dark:text-[#8B8F9A] leading-relaxed max-w-lg">
                Paste any YouTube playlist URL to turn it into a calm, ad-free
                course with exact-second auto-resume, timestamped notes, and
                daily study streaks.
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

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-neutral-500 dark:text-[#8B8F9A]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckIcon size={13} className="text-emerald-500" />
                  100% Free forever
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckIcon size={13} className="text-emerald-500" />
                  Zero algorithmic traps
                </span>
                <Link
                  href="/syllabus/select"
                  className="underline underline-offset-4 hover:text-emerald-400 transition"
                >
                  Explore playlists
                </Link>
                <Link
                  href="/planner"
                  className="underline underline-offset-4 hover:text-emerald-400 transition"
                >
                  Plan your week
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* SECTION 2 — DISTRACTION-FREE COMPARISON (25%) */}
        <section
          id="comparison"
          className="min-h-[62svh] lg:min-h-[100svh] flex items-start lg:items-center lg:justify-end px-4 sm:px-6 lg:px-[5vw] pt-8 lg:pt-24 pb-16 lg:pb-14"
        >
          <div className="w-full max-w-2xl lg:max-w-[45%] pointer-events-auto">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white/90 dark:bg-[#0B0C10]/85 p-6 md:p-8 backdrop-blur-md"
            >
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-neutral-900 dark:text-[#F4F4F5] leading-tight">
                Why learning on regular YouTube fails.
              </h2>
              <p className="mt-2.5 text-sm text-neutral-600 dark:text-[#8B8F9A]">
                YouTube is optimized to keep you watching random videos. Watchlify is built to help you finish courses.
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-neutral-200/70 dark:border-white/[0.08]">
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400 dark:text-[#8B8F9A]">
                    Regular YouTube
                  </p>
                  <ul className="space-y-2.5 text-xs text-neutral-600 dark:text-[#8B8F9A]">
                    <li>— Clickbait sidebars &amp; infinite shorts</li>
                    <li>— Loses your exact timestamp across devices</li>
                    <li>— No synced study notes</li>
                    <li>— Zero daily habit accountability</li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Watchlify Workspace
                  </p>
                  <ul className="space-y-2.5 text-xs text-neutral-800 dark:text-[#F4F4F5]">
                    <li className="flex items-start gap-2">
                      <CheckIcon size={13} className="text-emerald-500 mt-0.5 shrink-0" />
                      <span>Pure syllabus view with zero feeds</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckIcon size={13} className="text-emerald-500 mt-0.5 shrink-0" />
                      <span>Exact-second auto-resume everywhere</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckIcon size={13} className="text-emerald-500 mt-0.5 shrink-0" />
                      <span>Synced timestamp notes &amp; AI tutor</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckIcon size={13} className="text-emerald-500 mt-0.5 shrink-0" />
                      <span>Daily goals, streaks &amp; reminders</span>
                    </li>
                  </ul>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* SECTION 3 — EXPLODED ARCHITECTURE (50%) */}
        <section className="min-h-[62svh] lg:min-h-[100svh] flex items-start lg:items-center px-4 sm:px-6 lg:px-[5vw] pt-8 lg:pt-24 pb-16 lg:pb-14">
          <div className="w-full max-w-2xl lg:max-w-[44%] pointer-events-auto rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] lg:border-none bg-white/95 dark:bg-[#09090b]/92 lg:bg-transparent p-5 sm:p-6 lg:p-0 lg:pr-6 backdrop-blur-md lg:backdrop-blur-none">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-neutral-900 dark:text-[#F4F4F5]">
                Structured learning. Zero friction.
              </h2>

              <ul className="mt-7 space-y-5 border-l border-emerald-500/40 pl-5">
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
                      <h3 className="text-base font-semibold text-neutral-900 dark:text-[#F4F4F5]">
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
          className="min-h-[62svh] lg:min-h-[100svh] flex items-start lg:items-center lg:justify-end px-4 sm:px-6 lg:px-[5vw] pt-8 lg:pt-24 pb-16 lg:pb-14"
        >
          <div className="w-full max-w-2xl lg:max-w-[45%] pointer-events-auto">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white/90 dark:bg-[#0B0C10]/85 p-6 md:p-8 backdrop-blur-md space-y-6"
            >
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-[#F4F4F5]">
                  Built for serious self-directed learners
                </h2>
                <p className="mt-2 text-sm text-neutral-600 dark:text-[#8B8F9A]">
                  Whether you are preparing for competitive exams, mastering full-stack engineering, or organizing semester playlists.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-neutral-200/70 dark:border-white/[0.08]">
                {highlights.map((item) => (
                  <div key={item.number} className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-[#F4F4F5]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                      {item.subtitle}
                    </p>
                    <p className="text-xs text-neutral-600 dark:text-[#8B8F9A] leading-relaxed">
                      {item.description}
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
          className="px-4 sm:px-6 lg:px-[6vw] pt-10 lg:pt-[42svh] pb-20 lg:pb-10 pointer-events-auto bg-gradient-to-t from-slate-50 via-slate-50/95 dark:from-[#09090b] dark:via-[#09090b]/95 to-transparent"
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
                Join learners who study with intention on Watchlify. Free forever with your Google account.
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

            {/* Minimal FAQ Accordion */}
            <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white/90 dark:bg-[#0B0C10]/90 p-5 md:p-7 backdrop-blur-md">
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
