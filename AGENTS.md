# AGENTS.md — Advent of CVE

Instructions for AI coding agents and contributors working on **Advent of CVE**.

---

## 1. Project Overview

**Advent of CVE** is a 100% static, Advent-of-Code-style daily security puzzle calendar (Dec 1–24) built for openSUSE Hack Week and the openSUSE/SUSE community.

- **Hosting**: GitHub Pages (static build only — **no backend, no server-side runtime, no external API keys**).
- **Core Concept**: 24 daily doors, each with **Part 1 ⭐** and **Part 2 ⭐** built from 4 reusable interactive puzzle blocks (`spot-the-line`, `signal-or-noise`, `pick-the-fix`, `forensics`).
- **Audience**: Open to the public/openSUSE community; tailored to resonate with SUSE engineers, SEs, presales, cloud-native/Rancher, and AI-stack practitioners.

See [`PLAN.md`](./PLAN.md) for the full roadmap and architecture.

---

## 2. Non-Negotiable Constraints

1. **100% Static**: Everything must run cleanly in the browser from a static `dist/` build deployed to GitHub Pages (respecting relative/base paths).
2. **Data-Driven Content**: Never hardcode individual day puzzles in UI components. All door content lives in declarative data files (e.g., `content/days/01.yaml` … `24.yaml`) validated by a shared schema.
3. **Public-Safe & Defensive Only**:
   - Use **public, already-patched CVEs** only.
   - Never include embargoed vulnerabilities, 0-days, weaponized exploit payloads targeting real systems, or internal/confidential SUSE data.
   - Frame every door around root-cause understanding, realistic triage (*Signal vs. Noise*), detection, or remediation.
4. **Factual Accuracy**: When referencing a real CVE, verify the CVE ID, affected component, vulnerability class (CWE), and fix summary. Include authoritative reference links (NVD, upstream advisory/commit, or SUSE/openSUSE CVE tracker) in the debrief.
5. **Keep Dependencies Lean**: Avoid heavy UI frameworks or bloated libraries when clean TypeScript + CSS suffices.

---

## 3. Visual & Brand Guidelines

The aesthetic is **Geek × openSUSE × Christmas**, grounded in official **SUSE** (`brand.suse.com`) and **openSUSE** brand tokens:

- **Primary Dark Background (Pine)**: `#0C322C` (deep surfaces: `#07211D`)
- **Primary Accent (Jungle Green)**: `#30BA78`
- **Highlight / Frost (Mint)**: `#90EBCD`
- **openSUSE Accent**: `#73BA25`
- **Holiday / Critical Accent (Persimmon)**: `#FE7C3F`
- **Info / Cloud-Native Accent (Waterhole Blue)**: `#2453FF`
- **Night / Locked Accent (Midnight)**: `#192072`
- **Primary Light Text (Fog)**: `#EFEFEF`
- **Fonts**: `SUSE` for UI/headings and `SUSE Mono` for code, diffs, terminal labels, and calendar numbers (loaded from Google Fonts with clean system fallbacks).
- **Accessibility**:
  - Maintain WCAG AA contrast on all text and interactive elements.
  - Respect `prefers-reduced-motion` for snow/animations, and provide a manual toggle.
  - Support full keyboard navigation for calendar doors and puzzle controls.

---

## 4. Architecture Conventions

- **Engine vs. Content Separation**:
  - `src/` — Calendar UI, 4 reusable puzzle block components, state persistence (`localStorage`), date-unlock logic, share-card generator.
  - `content/days/` — Declarative door definitions (`01.yaml` … `24.yaml`).
  - `labs/` — Optional self-contained local Podman/Docker labs for "Boss Doors" (using openSUSE BCI / Tumbleweed base images where appropriate).
- **Date Unlocking**:
  - Doors unlock by date (`2026-12-01` through `2026-12-24` UTC).
  - Support a dev/preview flag (e.g., `import.meta.env.DEV` or `?preview=all` in dev builds) so upcoming doors can be tested locally without exposing unpublished spoilers in production.
- **Answer Checking**:
  - `forensics` text/flag answers must be verified against a **SHA-256 hash** (normalized lowercase/trimmed) rather than plaintext in the client bundle.
  - `spot-the-line`, `signal-or-noise`, and `pick-the-fix` use structured indices/IDs from the door schema.
- **Graceful Incomplete Calendar**:
  - If only Doors 1–5 exist in `content/days/`, Doors 6–24 must still render cleanly on the 24-door calendar as locked/upcoming.

---

## 5. Verification Checklist

Before finishing any implementation or content PR:
1. Validate all `content/days/*.yaml` files against the door schema.
2. Run typecheck and production build (`npm run build` or equivalent) and verify zero errors.
3. Verify the static build works under a GitHub Pages subpath (e.g., `/advent-of-cve/`).
4. Test both desktop and mobile viewports, keyboard navigation, and `localStorage` persistence.
5. Double-check all CVE IDs, code snippets, and reference links for accuracy and public safety.
