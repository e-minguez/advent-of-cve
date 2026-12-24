<div align="center">

<a href="https://adventofcve.com/">
  <img src="./public/favicon.svg" alt="Advent of CVE — Geeko in a Santa Hat" width="76" height="76" />
</a>

# Advent of CVE

**24 Days of Real-World Vulnerabilities, Triage & Fixes**  
*An Advent-of-Code-style security puzzle calendar built for the openSUSE & SUSE community. The 2026 edition is complete: all 24 doors are open, play anytime.*

[![Play Live](https://img.shields.io/badge/Play_Live-adventofcve.com-30BA78?style=for-the-badge&logo=shield&logoColor=071E1A)](https://adventofcve.com/)
[![Deploy to GitHub Pages](https://img.shields.io/github/actions/workflow/status/e-minguez/advent-of-cve/deploy.yml?branch=main&style=for-the-badge&label=Pages%20Deploy&color=0C322C)](https://github.com/e-minguez/advent-of-cve/actions/workflows/deploy.yml)
[![openSUSE Hack Week 26](https://img.shields.io/badge/openSUSE-Hack_Week_26-73BA25?style=for-the-badge&logo=opensuse&logoColor=white)](https://hackweek.opensuse.org/26/projects/advent-of-cve)
[![100% Static](https://img.shields.io/badge/Hosting-100%25_Static-FE7C3F?style=for-the-badge)](https://adventofcve.com/)

<br />

<a href="https://adventofcve.com/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/screenshot-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/screenshot.png" />
    <img alt="Advent of CVE 2026 — Live Calendar Preview" src="./docs/screenshot-dark.png" width="100%" />
  </picture>
</a>

<br />

https://github.com/user-attachments/assets/0820a4b0-2e44-4955-9ee9-fbbc1420d2c4

</div>

---

## What is Advent of CVE?

From **December 1 to December 24, 2026**, a new door unlocked every day at **[adventofcve.com](https://adventofcve.com/)**. All 24 are now open and stay open, so you can play at your own pace and in any order. Each door is a bite-sized (~3–5 minute) **2-part security puzzle** grounded in **real, publicly patched CVEs**.

Instead of only targeting kernel exploit devs, doors rotate across four tracks so Linux engineers, cloud-native/Rancher practitioners, AI-stack builders, and SEs/presales can all play together:

- **Linux & openSUSE** — Classic & modern OS/library flaws (Shellshock, Heartbleed, privilege escalations, supply-chain bugs).
- **Cloud-Native** — Container runtimes (`runc`), Kubernetes (`ingress-nginx`), pod hardening, Kubewarden & NeuVector defenses.
- **AI Stack** — Modern inference & gateway CVEs (Ollama, Open WebUI, vLLM, LiteLLM, SSRF, path traversal, unsafe loading).
- **Signal vs. Noise (Triage)** — Real-world scanner fatigue: enterprise RPM backports, Linux Kernel CNA noise, and reachability analysis.

> **New here?** Start with **[Day 00: Warm-Up](https://adventofcve.com/#/day/00)** — always open and unscored so you can try the 2-part flow anytime.

---

## Gameplay, Scoring & Honor System

- **48 Stars · 4,800 Points:** Each door has **Part 1 ⭐ (100 pts)** and **Part 2 ⭐ (100 pts)**.
- **Strict No-Spoilers Flow:** Part 2 is encrypted and hidden until you solve Part 1; the Debrief only unlocks once both parts are solved.
- **Anti-Guessing Scoring:** Each distinct wrong guess deducts **`-25 pts`** (floor `25 pts/part`), and revealing an optional hint deducts **`-15 pts`**.
- **100% Static · Honor System:** No login, no backend, no tracking, and no public leaderboard. Progress lives locally in `localStorage` (with one-click **Export / Import** for switching browsers).
- **Shareable Result Card:** Finishing a door generates a spoiler-free summary you can paste straight into Slack, chat, or social media:
  ```text
  Advent of CVE 🎄 Day 04 ⭐⭐ (200/200) | 🔍🟩 🛡️🟩 — https://adventofcve.com/
  ```
- **Campaign Result Card:** Solving all 24 doors replaces the hero with your final score, points per track, and a summary to share:
  ```text
  Advent of CVE 🎄 2026 complete ⭐ 48/48 (4,525/4,800) — https://adventofcve.com/
  ```

### The 4 Reusable Puzzle Blocks
| Block | What You Do |
| :--- | :--- |
| **`spot-the-line`** | Inspect a syntax-highlighted snippet (C, Python, Go, YAML, Dockerfile, HTTP) and click the vulnerable line. |
| **`signal-or-noise`** | Read a realistic scanner alert + deployment context and pick the right triage call. |
| **`pick-the-fix`** | Compare candidate patches, config diffs, or Kubewarden/NeuVector rules and pick the real fix. |
| **`forensics`** | Analyze a log, `rpm`/`lsmod` output, or SBOM snippet and submit a short hash-verified answer. |

---

## Spoiler-Free Static Architecture

How do you run an Advent calendar on **100% static GitHub Pages** without leaking tomorrow's doors—or today's answers—in a public repo?

1. **Decoupled Content:** Campaign doors (`01.yaml`–`24.yaml`) live in a private content repository checked out read-only during CI via Deploy Key (`CONTENT_DEPLOY_KEY`). Only the **Day 00 Warm-Up** ([`content/days/00.yaml`](./content/days/00.yaml)) lives in this public repo as a live working example.
2. **Automated Daily Unlock:** [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) runs on a daily cron (`00:07 UTC` plus a `00:37 UTC` backup, Dec 1–24) and only bundles doors where `day <= today (UTC)`. During the campaign, future doors literally did not exist in the deployed site.
3. **Build-Time Crypto Sealing:** [`scripts/prepare-content.mjs`](./scripts/prepare-content.mjs) strips every plaintext answer at build time:
   - Answers become salted **SHA-256** verification hashes.
   - **Part 2** is **AES-256-GCM** encrypted using a key derived from Part 1's answer (decrypted in-browser via native `crypto.subtle`).
   - **Debrief** is **AES-256-GCM** encrypted using a key derived from Part 2's answer.
   - Free-text answers can list `acceptedAnswers`; each alias gets its own key slot that unwraps the same key.
   - Multiple-choice options are shuffled at build time (deterministic per door), so the authoring order never gives away the answer.
4. **Sealed Bonus Page:** Solving all 24 doors unlocks "What we learned" (`#/learned`). It is AES-256-GCM encrypted with a key derived from every door's Part 2 key, which the browser rebuilds from the player's own saved answers. The source text stays in the private content repo.
5. **Anti-Spoiler, Not Anti-Cheat:** The sealing keeps answers from leaking in the page source, but it is not brute-force resistant. A determined player can try every line or option offline, so scoring is an **honor system** by design (hence no public leaderboard).

---

## Local Development

The public repo includes **Day 00** out of the box, so you can run and test everything locally with zero private keys:

```bash
npm install
npm run validate    # validate YAML door definitions against the schema
npm run dev         # preview locally with all local doors unlocked
```

Production checks:
```bash
npm run typecheck
npm run build
npm run preview
```

Content QA (runs in the private content repo's CI on every push, and weekly):
```bash
npm run check:links   # every debrief reference URL resolves
npm run check:nvd     # each door's cve/cwe matches NVD (set NVD_API_KEY to go faster)
```

---

## How the Doors Were Made & Reviewed

Advent of CVE was built with AI assistance, and every door went through several review passes before launch:

1. **Drafting:** Claude Opus 5.5 (Claude Code) wrote the doors from primary sources: NVD, vendor and upstream advisories, SUSE/openSUSE CVE pages, and the real upstream code and fix commits that the snippets are taken from.
2. **Independent reviews:** Days 02–24 were reviewed in batches by Gemini 4 Neon (via Antigravity) for factual accuracy, solvability, answer fairness, giveaway hints, and plausible wrong options.
3. **Final pre-launch review:** two more independent reviewers went over all 25 doors: a fresh Claude Opus 5.5 subagent (high effort) and Gemini 4 Carbon (high, via Antigravity).
4. **Verification:** reviewer findings were only applied after checking them against a source. Factual claims that couldn't be verified were left out rather than guessed. The `check:links` and `check:nvd` scripts plus schema validation guard against drift.
5. **Human in the loop:** the maintainer reviewed, steered and approved every change before it was committed.

AI-written content can still contain mistakes. If you spot one, please open an issue.

---

## Contributing & Documentation

All 24 doors of the 2026 edition are taken, but feedback, corrections and CVE suggestions are welcome: **[open an issue](https://github.com/e-minguez/advent-of-cve/issues)** (please keep answers out of it).

- **[PLAN.md](./PLAN.md)** — Project roadmap, architecture, and Hack Week schedule
- **[UI_GUIDELINES.md](./UI_GUIDELINES.md)** — Official SUSE/openSUSE Light/Dark/Auto tokens, typography (`SUSE` & `SUSE Mono`), seamless parallax snowfall, and UX spec
- **[CONTRIBUTING.md](./CONTRIBUTING.md)** — Door authoring guide and YAML format
- **[AGENTS.md](./AGENTS.md)** — Guardrails and conventions for AI coding agents & contributors

---

<div align="center">
  Built for <a href="https://hackweek.opensuse.org/26/projects/advent-of-cve">openSUSE Hack Week 2026</a> with AI tools (Gemini 4 Neon, Gemini 4 Carbon, Claude Opus 5.5) · Public, patched CVEs only · Defensive &amp; educational
</div>
