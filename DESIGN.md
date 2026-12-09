---
name: Watchlify
description: High-contrast editorial learning workspace turning YouTube playlists into calm, distraction-free courses.
colors:
  obsidian-canvas: "#09090b"
  obsidian-surface: "#111114"
  obsidian-raised: "#16161a"
  archival-paper: "#faf9f5"
  pure-sheet: "#ffffff"
  chalk-ink: "#f4f4f5"
  ash-muted: "#a1a1aa"
  charcoal-ink: "#121815"
  botanical-emerald: "#10b981"
  emerald-ink: "#34d399"
  forest-emerald: "#059669"
  deep-jade: "#1e3f2d"
typography:
  display:
    fontFamily: "Bricolage Grotesque, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(2rem, 4.5vw, 3.75rem)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Bricolage Grotesque, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(1.5rem, 3vw, 2.25rem)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Public Sans, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Public Sans, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.02em"
rounded:
  sm: "8px"
  md: "14px"
  lg: "22px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.chalk-ink}"
    textColor: "{colors.obsidian-canvas}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "#e4e4e7"
  button-primary-light:
    backgroundColor: "{colors.deep-jade}"
    textColor: "{colors.pure-sheet}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  card-surface:
    backgroundColor: "{colors.obsidian-surface}"
    textColor: "{colors.chalk-ink}"
    rounded: "{rounded.lg}"
    padding: "20px"
  input-field:
    backgroundColor: "{colors.obsidian-raised}"
    textColor: "{colors.chalk-ink}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
  filter-chip:
    backgroundColor: "{colors.obsidian-raised}"
    textColor: "{colors.ash-muted}"
    rounded: "{rounded.pill}"
    padding: "6px 14px"
  filter-chip-active:
    backgroundColor: "{colors.botanical-emerald}"
    textColor: "{colors.obsidian-canvas}"
    rounded: "{rounded.pill}"
    padding: "6px 14px"
---

# Design System: Watchlify

## Overview

**Creative North Star: "The Editorial Study Room"**

Watchlify pairs authoritative editorial display typography with a quiet, high-contrast study surface designed to keep attention on the video lesson and the learner's notes rather than decorative chrome. In dark mode, pure obsidian surfaces absorb visual noise during long study sessions; in light mode, warm archival paper and deep botanical ink recall a well-printed syllabus.

Rather than chasing noisy SaaS dashboards or neon gradients, visual authority comes from sharp typographic contrast between editorial display headlines, clean workhorse UI sans-serif controls, and tabular monospace telemetry for timestamps, durations, and streaks.

**Key Characteristics:**
- High-contrast Obsidian dark theme and Warm Archival Paper light theme tuned for extended reading and video focus.
- Editorial Didone serif display headings paired with crisp geometric-neutral sans UI controls and tabular monospace timekeeping.
- Disciplined Botanical Emerald reserved strictly for progress, active learning state, and completion feedback.
- Zero decorative grid meshes, gradient text fills, bounce easings, or emoji-as-icon clutter.

## Colors

The palette contrasts deep monochrome neutrals with one restrained botanical accent so progress, completion, and primary CTAs read immediately without competing with video content.

### Primary
- **Botanical Emerald** (`botanical-emerald` / `emerald-ink` / `forest-emerald`): Used for active completion states, progress fills, focus rings, streak highlights, and the primary editorial wordmark accent.

### Neutral
- **Obsidian Canvas & Surfaces** (`obsidian-canvas`, `obsidian-surface`, `obsidian-raised`): Step dark backgrounds through subtle tonal luminance shifts (`#09090b` to `#16161a`) separated by hairline borders.
- **Archival Paper & Pure Sheet** (`archival-paper`, `pure-sheet`): Warm paper ground (`#faf9f5`) beneath crisp white study cards (`#ffffff`) in light mode.
- **Ink Hierarchy** (`chalk-ink`, `ash-muted`, `charcoal-ink`): High-contrast primary copy (>= 4.5:1) paired with muted metadata ink.

### Named Rules
**The Restrained Signal Rule.** Botanical Emerald appears only to communicate progress, active selection, completion, or primary study action—never as decorative background wash or multi-hue gradient text.
**The Dual-Ground Parity Rule.** Every interactive state, border hairline, and focus ring must read with equal clarity on both Obsidian dark surfaces and Archival Paper light surfaces.

## Typography

**Display Font:** Bricolage Grotesque (with system sans-serif fallback)
**Body Font:** Public Sans (with system sans-serif fallback)
**Label/Mono Font:** JetBrains Mono (with ui-monospace fallback)

**Character:** Bold, sharp optical-grotesque display presence paired with calm, effortless UI legibility across dense study lists, video overlays, and forms.

### Hierarchy
- **Display** (`display`): Reserved for hero headlines and primary page titles (`h1`, `.hero-title`, `.dashboard-heading`), setting a punchy modern-editorial voice with botanical emerald contrast.
- **Headline** (`headline`): Section-level `h2` headings with balanced line wrapping (`text-wrap: balance`).
- **Title** (`title`): Card, modal, and panel headings (`h3`–`h6`) rendered in the UI sans-serif face so compact headers stay razor-sharp.
- **Body** (`body`): Course descriptions, notes, AI explanations, and paragraphs constrained to comfortable reading measures (`65–75ch`).
- **Label** (`label`): Timestamps (`01:05 / 1:23:16`), duration badges, streak counts, and tabular metrics using `font-variant-numeric: tabular-nums`.

### Named Rules
**The Editorial Split Rule.** Use Bricolage Grotesque strictly for `h1`, `h2`, and `.font-display` hero/page lockups; keep `h3`–`h6`, buttons, navigation, and dense lists in Public Sans for crisp small-size legibility.

## Layout

Watchlify separates marketing storytelling from daily study workspaces:
- **Public Landing (`/`):** Full-viewport editorial scroll narrative anchored by a centered/asymmetric 3D visual centerpiece (`max-w-xl` foreground blocks over a clean canvas).
- **Dashboard (`/dashboard`):** Centered studio container (`dashboard-shell`) prioritizing quick resume, activity heatmap + certificates, quick URL import, and a filterable course grid/list.
- **Watch Workspace (`/watch/...`):** Desktop split-scroll layout (`1.72fr` video + metadata column beside a `340px+` tabbed Study Panel for Content, Notes, AI Tutor, and Quiz) collapsing cleanly to stacked single-column flow on mobile with bottom navigation clearance.

## Elevation & Depth

Surfaces rely primarily on subtle tonal stepping and 1px hairline borders rather than heavy drop shadows. Shadows appear softly to separate floating overlays (header popovers, Pomodoro pill, modals, and card hover lift).

### Named Rules
**The Hairline First Rule.** Separate cards and panels with crisp 1px translucent hairline borders (`1px solid var(--line)`) before adding blur or shadow; avoid thick colored side-stripe borders on cards or list rows.

## Shapes

- **Large Containers & Study Cards (`22px`):** Course cards, study hub cards, and main workspace panels share a cohesive `22px` outer radius (`--card-radius`).
- **Controls & Nested Elements (`8px`–`14px`):** Video frames, inner note cards, and inputs step down cleanly (`14px` / `8px`) inside `22px` outer containers.
- **Action Pills (`9999px`):** Primary CTAs, filter chips, status badges, and completion pills use full capsule radii.

## Components

### Buttons
- **Shape:** Full capsule (`9999px`) for primary CTAs and status pills; compact `8px` radius inside dense toolbars and the video player overlay.
- **Primary:** High-contrast monochrome inversion (`#f4f4f5` on `#09090b` in dark mode; `#1e3f2d` deep jade with `#ffffff` ink in light mode).
- **Hover / Focus:** Subtle opacity/surface shift (`160ms` ease-out) and high-visibility `:focus-visible` ring (`2px` outline offset).

### Chips
- **Style:** Pill containers (`6px 14px`) with `1px` border and tabular count badges.
- **State:** Active filters switch cleanly to solid emerald accent (`#10b981`) or high-contrast surface fill.

### Cards / Containers
- **Corner Style:** `22px` outer card radius (`--card-radius`).
- **Background:** Tonal Obsidian (`#111114`) in dark mode; crisp white (`#ffffff`) over warm paper (`#faf9f5`) in light mode.
- **Border:** `1px` subtle hairline (`rgba(255,255,255,0.08)` dark / `rgba(18,24,21,0.08)` light).
- **Internal Padding:** `16px`–`24px` depending on density.

### Inputs / Fields
- **Style:** `14px` radius (`8px` compact), `1px` hairline stroke, high-contrast placeholder ink.
- **Focus:** Border shifts to emerald/primary focus ring without layout jump.

### Navigation
- **Desktop Header:** Sticky translucent bar (`76px` height) housing brand wordmark, compact route links, theme toggle, search trigger, notification popover, interactive circular daily goal ring, streak counter, and account menu.
- **Mobile Bottom Bar:** Floating 5-item navigation bar with `>= 44x44px` hit targets and clear active state fill.

### Distraction-Free Video Player (`Player`)
- Auto-hiding bottom control bar (`2.2s` pointer inactivity timeout during playback; cursor hides cleanly), emerald seek scrubber, play/pause, mute/volume, clock (`tabular-nums`), lesson completion pill, playback speed (`0.75x–2x`), closed captions (`CC`) toggle, and fullscreen toggle.

## Do's and Don'ts

### Do:
- **Do** use consistent vector SVG icons (`1.8px–2px` stroke) across navigation, category filters, and player controls.
- **Do** use `font-variant-numeric: tabular-nums` (`JetBrains Mono`) for all timestamps, durations, percentages, and streak counts.
- **Do** preserve `>= 4.5:1` text contrast and visible `:focus-visible` rings in both dark and light themes.
- **Do** respect `prefers-reduced-motion` across CSS transitions and motion components.

### Don't:
- **Don't** use gradient text fills (`background-clip: text`), neon glow halos, or thick `3px` colored left borders on cards.
- **Don't** use emojis (`🌐`, `🎓`, `🔥` text glyphs) or raw Unicode symbols (`✕`, `⌄`) in place of proper UI icons.
- **Don't** use bounce/elastic easing (`cubic-bezier(0.34, 1.56, ...)`) or persistent decorative grid-line wallpapers behind content.
- **Don't** set UI body or metadata labels below readable contrast or size floors (`< 12px` for actionable controls/links).
