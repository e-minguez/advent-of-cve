# UI & UX Guidelines — Advent of CVE

This document captures the finalized visual design system, layout architecture, and interaction rules for **Advent of CVE** so any fresh session or contributor can build and extend the UI consistently.

---

## 1. Visual Direction: Architectural SUSE × openSUSE × Holiday

- **Grounded in official brand tokens** (`brand.suse.com` + openSUSE Chameleon green).
- **Sharp & editorial, not "AI-template"**: Avoid blurry glassmorphism, neon glow soup, and scattered OS emojis in UI chrome.
- **Custom crisp inline SVGs** for UI icons (stars, locks, snowflakes, theme icon, arrows) and the **brand emblem**: a recognizable side-profile **openSUSE Geeko chameleon (`#73BA25`) wearing a Persimmon (`#FE7C3F`) Santa hat** with white trim and pom-pom.
- **Subtle holiday signature**:
  - Sticky 3px top brand ribbon: `linear-gradient(90deg, #73BA25 0%, #30BA78 55%, #FE7C3F 100%)`.
  - Subtle 40px architectural engineering grid backdrop.
  - Seamless, lightweight two-layer parallax SVG snowfall (see §4).
- **Where emojis ARE used**: Only inside the copyable Wordle-style **Share Card** (`Advent of CVE 🎄 Day 04 ⭐⭐ (200/200) | 🔍🟩 🛡️🟩 — https://adventofcve.com/`) for pasting into Slack, chat, or social media.

---

## 2. Theme System & Color Tokens (Auto / Dark / Light)

- **Default mode**: `data-theme="auto"` (follows OS `prefers-color-scheme`).
- **Control**: Top-bar button cycles `Theme: Auto` → `Theme: Dark` → `Theme: Light`, persisted in `localStorage`.
- **Every surface must adapt cleanly to Light & Dark mode**—including code frames, syntax highlighting tokens, diff choices, the share-result box, and snowflakes.

### Core Brand Palette
| Brand Name | Hex | Role |
| :--- | :--- | :--- |
| SUSE Pine | `#0C322C` | Core brand dark / light-mode primary ink |
| Deep Pine | `#071E1A` | Dark-mode page canvas |
| SUSE Jungle | `#30BA78` | Primary CTA, solved state, structural accents |
| SUSE Mint | `#90EBCD` | Dark-mode accent text & highlights |
| openSUSE Green | `#73BA25` | Geeko emblem, About-box left bar, Linux theme dot |
| SUSE Persimmon | `#FE7C3F` | Santa hat, "LIVE" indicator, error/miss feedback, Triage dot |
| SUSE Waterhole | `#2453FF` | AI Stack theme dot & syntax decorators |

### Semantic Surface & Text Tokens
| Token | Dark Mode | Light Mode (`auto` light / `light`) |
| :--- | :--- | :--- |
| `--bg-page` | `#071E1A` | `#F3F7F5` |
| `--bg-surface` | `#0B2B25` | `#FFFFFF` |
| `--bg-elevated` | `#113E36` | `#EAF3EF` |
| `--bg-locked` | `rgba(7, 30, 26, 0.55)` | `#EDF3F0` |
| `--bg-code` | `#041310` | `#EDF3F0` |
| `--bg-code-bar` | `rgba(12, 50, 44, 0.55)` | `#DFEAE4` |
| `--text-primary` | `#F2F5F4` | `#0C322C` |
| `--text-secondary` | `#C5D6D1` | `#284B44` |
| `--text-muted` | `#8EA9A1` | `#4C6E67` |
| `--text-accent` | `#90EBCD` | `#0F6B44` |
| `--text-persimmon` | `#FE7C3F` | `#C84B11` |
| `--text-code` | `#EFEFEF` | `#0C322C` |
| `--border-hairline` | `rgba(144, 235, 205, 0.20)` | `rgba(12, 50, 44, 0.16)` |
| `--border-strong` | `rgba(144, 235, 205, 0.40)` | `rgba(12, 50, 44, 0.34)` |

### Syntax Highlighting Tokens (Theme-Aware)
| Token | Dark Mode | Light Mode |
| :--- | :--- | :--- |
| `--tok-kw` (keywords) | `#FE7C3F` | `#C0430B` |
| `--tok-fn` (functions) | `#90EBCD` | `#0E6E43` |
| `--tok-str` (strings) | `#9EE356` | `#3E7808` |
| `--tok-dec` (decorators/types) | `#85A6FF` | `#1D44C4` |
| `--tok-cm` (comments) | `#7FA098` | `#5C7A73` |
| `--diff-add` | `#90EBCD` | `#0E6E43` |

---

## 3. Typography & Code Formatting

- **UI & Headings**: `'SUSE', system-ui, -apple-system, sans-serif` (Google Fonts).
- **Code, Numerals, Metadata & Controls**: `'SUSE Mono', ui-monospace, SFMono-Regular, Menlo, monospace`.
- **Code blocks MUST preserve whitespace & indentation**:
  - `.code-line code { white-space: pre; tab-size: 4; }`
  - Inside horizontally scrollable `.code-frame`, lines should use `min-width: max-content` so hover/selection highlights extend across the full line width on mobile.
- **High-contrast controls**: Utility buttons (`.btn-control`, e.g., `Theme: Auto`, `Snow: ON`, `Esc · Close`) must use `--text-primary`, `--bg-surface`, `--border-strong`, `font-weight: 600`, and clear `:focus-visible` outlines.

---

## 4. Seamless Two-Layer Parallax Snowfall

- Rendered via two pure-CSS pseudo-elements (`.snow::before` and `.snow::after`) using inline SVG 6-point snowflake tiles (`background-image` data URIs)—zero JS timers, GPU-composited.
- **Co-prime tile sizes & durations** so the pattern feels organic and never visibly repeats:
  - Layer A: `260px × 260px` animating `0 0 → 260px 520px` over `19s linear infinite`.
  - Layer B: `370px × 370px` animating `0 0 → -370px 740px` over `31s linear infinite`.
- **Exact integer tile multiples** in `background-position` guarantee **zero jump** on loop.
- **Theme-aware flake colors**: Mint (`#90EBCD`) & Fog (`#EFEFEF`) in dark mode; Pine-slate (`#28695C` & `#0C322C`) in light mode so snow is clearly visible in both themes.
- Respects `@media (prefers-reduced-motion: reduce)` and provides a persisted `Snow: ON / OFF` toggle.

---

## 5. Page Layout & Information Architecture

Max page width: `1120px`, centered. Vertical flow:

1. **Top Navigation Bar**:
   - Left: Geeko + Santa hat emblem + `Advent of CVE` title + `openSUSE Hack Week · Dec 01–24, 2026`.
   - Right: `Theme: Auto/Dark/Light` button and `Snow: ON/OFF` button.
2. **About & Honor System Box (Permanent, Non-Dismissible)**:
   - Balanced **2-column split** (`1fr 1fr` on desktop with a vertical hairline divider; stacks to `1fr` below `760px`), openSUSE green (`#73BA25`) 3px left border, **no extra internal pill/badge clutter**.
   - Left column: **What is Advent of CVE?** (Dec 1–24, ~3–5 min/day, 2 parts / 200 pts / 2 ★, public patched CVEs across Linux, Cloud-Native, AI Stack, Signal vs. Noise).
   - Right column: **100% Static · Honor System** (no login, no backend, no public leaderboard, saved locally in `localStorage`, `-25 pts/miss`, copy-paste share card for Slack or chat).
3. **Hero Bento (`1.65fr 1fr`, stacks below `820px`)**:
   - **Left — Featured / Today's Door Spotlight**: `4px` Jungle Green left bar, `DEC XX · LIVE` Persimmon pill + theme/difficulty/points metadata, title, 2-sentence hook, primary `Open Door XX →` CTA, and CWE/CVE footer note.
     - **Finale** (from Dec 25, 2026 UTC, browser clock): `ALL 24 DOORS OPEN` pill and a CTA to the player's first unsolved door. The calendar and pip bar no longer mark a "today" door.
     - **Campaign result** (as soon as all 24 doors are solved): total points, points per track, and a **Copy Result** bar, plus a link to the bonus page.
     - **Bonus page** (`#/learned`): opens in the puzzle sheet drawer. Shows a sealed notice with progress until all 24 doors are solved.
   - **Right — Campaign Telemetry**: Total stars (`X / 48 ★`), total points (`XXX pts`), streak & scoring rule summary, **24-day segmented pip bar** (shows locked / today / 1-star half / 2-star full per day), and footer link to GitHub issues for CVE suggestions and feedback.
4. **Calendar Toolbar & 24-Door Grid**:
   - Toolbar: `DECEMBER 2026 CALENDAR` heading + theme filter tabs (`All (24)`, `Linux`, `Cloud-Native`, `AI Stack`, `Signal vs. Noise`).
   - Grid: `6` columns (`>1000px`), `4` columns (`≤1000px`), `2` columns (`≤680px`).
   - **Door Visual States**:
     - **Solved**: Subtle Jungle Green top wash, solid border, filled star SVGs, author + earned points.
     - **Today / Active**: Solid Jungle Green border + 3px Persimmon top inset accent.
     - **Locked**: Dashed wireframe border on `--bg-locked` with muted numeral and lock SVG so unlocked doors stand out immediately.

---

## 6. Puzzle Sheet UX, Progression & Scoring

- **Container**: Slide-over drawer (`width: min(660px, 100%)`, `height: 100dvh`), backdrop blur overlay, closes on `Esc`, close button, or backdrop click. Lock `body` scroll while open on mobile.
- **URL Routing**: Hash-routed (`#/day/01` … `#/day/24`) so players can share direct links to a door on GitHub Pages without 404s.
- **No Spoilers (Strict Sequential Reveal)**:
  - **Part 1** is shown immediately.
  - **Part 2** is **completely hidden** behind a compact locked placeholder (`Part 2 is hidden until you solve Part 1 · +100 pts`) and only revealed once Part 1 is solved.
  - **Debrief** only appears once both parts are solved.
- **Point System (Anti-Guessing)**:
  - Each part starts at **100 pts** (**200 pts/door**, **4,800 pts** total).
  - **-25 pts** per distinct wrong guess (floor of **25 pts** per part so finishing always rewards points + the ⭐).
  - **-15 pts** if the player clicks the optional `Hint (-15)` button.
  - Live score banner inside the door (`Door Score: X / 200 pts`) and per-part badge (`100 pts available` → turns Persimmon if reduced).
- **Debrief & Share Card**:
  - Concise explanation of root cause & real-world defense/triage, authoritative external reference links (NVD, MITRE CWE, SUSE CVE tracker, upstream advisory), and a theme-aware **Copy Result** bar.
- **Persistence (`localStorage`)**:
  - Stores per-day stars, points, attempts, hints used, streak, theme preference, and snow preference.
  - Optional lightweight Export/Import progress code in the footer for switching browsers.

---

## 7. Mobile & Accessibility Checklist

- **Breakpoints**: `1000px` (4-col grid), `820px` (stacked hero bento), `760px` (stacked About box), `680px` (2-col grid), `480px` (tighter padding + `12×2` pip grid).
- **Keyboard & ARIA**: Full keyboard navigation (`Tab`, `Enter`/`Space`, `Esc` to close sheet), `role="dialog"` + `aria-modal="true"`, `aria-pressed` / `aria-selected` on toggles and filter tabs.
- **Contrast**: WCAG AA contrast on all text, borders, buttons, and code tokens in both Light and Dark themes.
