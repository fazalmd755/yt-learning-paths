# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Watchlify serves two core learner audiences who share a need for distraction-free video study on YouTube:

1. **Everyday Casual Learners:** People turning saved YouTube tutorials, playlists, or topic explorations into clean, structured courses without falling into algorithmic home feeds, clickbait sidebars, comments, or Shorts.
2. **Serious Self-Learners:** College students, competitive exam candidates (e.g., GATE, CS, semester curricula), and working developers upskilling with multi-playlist roadmaps, daily study goals, streaks, timestamped notes, Pomodoro focus timers, and AI Tutor reinforcement.

## Product Purpose

Watchlify transforms unstructured YouTube playlists and individual educational videos into calm, trackable, distraction-free courses — helping learners consistently finish what they start.

## Positioning

Unlike regular YouTube (optimized for engagement loops, autoplay rabbit holes, and Shorts) or paid MOOC platforms (locked behind paywalls and static catalogs), Watchlify uses YouTube's official embed player to give learners a 100% free, creator-respecting study workspace with exact-second cross-device resume, timestamped cloud notes, AI-powered explanations and quizzes, curated roadmaps, study hubs, weekly planning, and verifiable completion certificates.

## Operating Context

- Learners sign in via Google OAuth (Supabase Auth) or try the interactive Guest Preview (`/watch/guest`) before signing in.
- Primary study happens across desktop split-pane workspaces (video player alongside Content, Notes, AI Tutor, and Quiz tabs) as well as mobile web sessions (`MobileBottomNav`) with light and dark theme switching.
- Progress is tracked automatically via actual watch time (`save_progress` RPC) and daily activity logs (`daily_activity`) against a user-configurable daily focus target (15–600 min) and timezone.

## Capabilities and Constraints

- **Course & Learning Path Management:** Import any public YouTube playlist or video URL; build multi-playlist/video Learning Paths with a collapsible tree structure; browse Curated Roadmaps (`/roadmaps`) and Exam/Subject Syllabi (`/syllabus`).
- **Distraction-Free Study Workspace:** Custom auto-hiding player controls (`Player.tsx`) with playback speed (`0.75×–2×`), closed captions toggle (`CC`), progress saving, timestamped notes (`VideoNotes.tsx`), and contextual AI Study Assist (`AiStudyAssist.tsx` / `AiLessonTutor.tsx`).
- **Consistency & Community:** Daily focus goal ring, GitHub/LeetCode-style 180-day streak heatmap (`StreakCalendar.tsx`), weekly/monthly Study Planner (`/planner`), collaborative Study Hubs (`/study-hubs`), public/private Study Leaderboard (`/leaderboard`), and course completion certificates (`CourseCertificate.tsx`).
- **Technical Constraints:** Relies on official YouTube Iframe Player embeds (`embeddable` flag honored with graceful YouTube fallback link when owners disable embedding), Next.js 15 App Router, Supabase Postgres/Auth, and strict zero-paywall free access.

## Brand Commitments

- **Name:** Watchlify (`watchlify.online`).
- **Pricing Commitment:** 100% free to use with no paywalls or ads.
- **YouTube Compliance:** Official YouTube embeds only; creators retain views without video hosting/downloading.
- **Visual Direction (User Confirmed):** Bold, high-contrast editorial aesthetic with distinct display typography, calm light and dark modes, clean vector iconography, and zero visual clutter.

## Evidence on Hand

- Live Next.js 15 App Router codebase (`app/`, `components/`, `lib/`) with real interactive modules: landing 3D scroll experience (`app/page.tsx`, `components/home/HomeScrollExperience.tsx`), dashboard (`app/dashboard/page.tsx`), watch workspace (`components/WatchWorkspace.tsx`), curated roadmaps (`lib/roadmaps.ts`), study hubs (`lib/hubs.ts`), leaderboard (`lib/leaderboard.ts`), and certificates.
- Do not fabricate user testimonials, paid tiers, or usage benchmarks not present in the database/codebase.

## Product Principles

1. **Focus Over Engagement:** Strip away every algorithmic distraction, noisy badge, or unnecessary control that competes with watching and understanding the lesson.
2. **Finish What You Start:** Make resuming at the exact second, tracking remaining lessons, and building daily momentum effortless for both casual and serious learners.
3. **Notes & Understanding First:** Treat timestamped notes, AI clarification, and quick comprehension checks as core learning tools, not secondary clutter.
4. **Accessible to Everyone:** Keep core workflows approachable for first-time casual visitors while giving power learners keyboard shortcuts, split-pane efficiency, and structured planning.

## Accessibility & Inclusion

- Support both light and dark modes with WCAG AA contrast (>= 4.5:1 body text, >= 3:1 UI/large text).
- Full keyboard navigation, visible `:focus-visible` indicators, `prefers-reduced-motion` support, and >= 44×44px touch targets on mobile navigation and primary actions.
