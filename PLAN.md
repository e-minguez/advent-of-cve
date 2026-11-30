# Advent of CVE — Project Plan

> **24 Days of Real-World Vulnerabilities, Triage & Fixes**  
> An openSUSE Hack Week project: an Advent-of-Code-style daily security calendar built for the openSUSE community and SUSE engineers, SEs, and cloud-native/AI practitioners.

---

## 1. Vision & Goals

- **Playable by everyone in the ecosystem**: Not just kernel C hackers—mixes Linux/openSUSE classics, container & Kubernetes security (Rancher, Kubewarden, NeuVector), AI infrastructure CVEs (vLLM, Ollama, Open WebUI, LiteLLM, MCP), and real-world scanner triage (*Signal vs. Noise*).
- **Zero-infrastructure hosting**: 100% static site deployed to **GitHub Pages** via GitHub Actions. No backend, no login, no database.
- **2-Star & Points Rhythm**: Every door (Dec 1–24) has **Part 1 ⭐ (100 pts)** and **Part 2 ⭐ (100 pts)** — **48 stars / 4,800 pts total**. To discourage blind clicking, each distinct wrong attempt deducts **-25 pts** (floor of 25 pts/part) and revealing an optional hint deducts **-15 pts**.
- **Honor System**: 100% static with no login, no backend, and no public leaderboard. Progress lives locally in `localStorage` and players share spoiler-free Wordle-style result cards in Slack/Matrix.
- **Incremental & community-friendly**: Built so Door 1 can go live on Dec 1, Days 2–7 during Hack Week, and the remaining doors added steadily—or contributed as guest doors via simple PRs.
- **Defensive & educational**: Focuses on understanding, detecting, mitigating, and triaging *public, patched* vulnerabilities—never weaponization.

---

## 2. Visual Vibe: Architectural SUSE × openSUSE × Holiday

An architectural, editorial holiday aesthetic grounded in official **SUSE** (`brand.suse.com`) and **openSUSE** brand tokens—supporting **Auto / Dark / Light** themes (`Auto` by default). See [`UI_GUIDELINES.md`](./UI_GUIDELINES.md) for the complete Light/Dark token tables, SVG Geeko + Santa hat emblem, layout spec, and mobile rules.

### Core Brand Tokens
| Token | Hex | Source | Usage |
| :--- | :--- | :--- | :--- |
| `--pine` | `#0C322C` | SUSE Primary | Core brand dark / light-mode primary ink |
| `--pine-deep` | `#071E1A` | Derived | Dark-mode canvas & deep surfaces |
| `--jungle` | `#30BA78` | SUSE Primary | Primary CTA, active doors, solved state, structural accents |
| `--mint` | `#90EBCD` | SUSE Secondary | Dark-mode accents, highlights, syntax functions |
| `--opensuse` | `#73BA25` | openSUSE Brand | Geeko + Santa hat emblem, About-box bar, Linux category dot |
| `--persimmon` | `#FE7C3F` | SUSE Secondary | Santa hat, "LIVE" badges, miss/error feedback, Triage dot |
| `--waterhole` | `#2453FF` | SUSE Secondary | AI Stack category dot & syntax decorators |

### Typography & Festive Touches
- **UI & Headings**: `SUSE` (Google Fonts, fallback `system-ui, sans-serif`)
- **Code, Diffs, Controls & Calendar Numerals**: `SUSE Mono` (`white-space: pre; tab-size: 4` on code blocks)
- **Snowfall**: Seamless two-layer parallax SVG snowflake pattern (co-prime tile sizes & durations, zero loop jump, theme-aware colors for both Light & Dark modes, `prefers-reduced-motion` aware, manual `Snow: ON/OFF` toggle).
- **Share Card**: Wordle-style spoiler-free summary on door completion (e.g., `Advent of CVE 🎄 Day 04 ⭐⭐ (200/200) | 🔍🟩 🛡️🟩`).

---

## 3. Technical Architecture

- **Framework**: Lightweight static web app (**Vite + TypeScript + vanilla CSS**—minimal dependencies, fast builds, subpath `/advent-of-cve-hackweek-2026/`).
- **Content-driven engine**: Each day lives in a single declarative file under `content/days/01.yaml` … `content/days/24.yaml` (validated at build time against a JSON Schema / Zod schema).
- **Date-gated unlocking**:
  - Doors unlock automatically at `00:00 UTC` on their December date (Dec 1–24, 2026).
  - Supports a `?preview=all` or dev-mode toggle so authors/reviewers can test upcoming doors locally before merge.
  - Future doors without content yet gracefully render as "Unlocks Dec XX" so the 24-door calendar looks complete from Day 1.
- **Client-side persistence (Honor System)**: Progress, earned stars, points (`0–200` per door), streaks, and settings (`Auto/Dark/Light` theme, snowfall toggle) stored in `localStorage`, with optional export/import if someone switches browsers.
- **Client-side answer checking**:
  - Interactive selections (line numbers, verdict choice, patch choice) checked locally.
  - Short text/flag answers (for Forensics / optional Podman labs) verified against a **SHA-256 hash** stored in the day file.
- **Optional Local Labs (`labs/day-XX/`)**:
  - For "Boss Doors", a self-contained `Containerfile` / `compose.yaml` using openSUSE BCI / Tumbleweed base images that players can run locally with `podman`—zero server hosting required.
- **CI/CD**: GitHub Actions workflow validates all door schemas + builds + deploys to **GitHub Pages** on push to `main`.

---

## 4. The 4 Reusable Puzzle Blocks

Every door's Part 1 and Part 2 can use any combination of these 4 engine blocks:

1. **`spot-the-line`** (*Code / Config Detective*)
   - Displays a short syntax-highlighted snippet (C, Python, Go, Dockerfile, Kubernetes YAML, Helm, nginx/Ingress config).
   - Player clicks the vulnerable line(s) (with optional hint).
2. **`signal-or-noise`** (*Real-World Triage*)
   - Displays a realistic CVE / Trivy / OSV alert card **plus** deployment context (e.g., openSUSE BCI image, non-root container, specific flag disabled, unreachable dependency).
   - Player picks the right triage call: *Patch Immediately*, *Mitigate via Policy/Config*, *Not Exploitable Here*, or *Disputed / Noise*.
3. **`pick-the-fix`** (*Patch & Mitigation*)
   - Displays 3–4 candidate patches, config changes, or NeuVector / Kubewarden / AppArmor rules.
   - Player selects the option that genuinely closes the vulnerability without breaking expected behavior.
4. **`forensics`** (*Investigation / Optional Local Lab*)
   - Displays a log excerpt, SBOM diff, advisory clue, or instructions to run a tiny local `podman` lab.
   - Player submits a short answer (CVE ID, package version, or lab flag) verified via SHA-256 hash.

### Door Structure (Every Day)
- **Container**: Slide-over puzzle sheet (`#/day/XX` hash-routed, `Esc` / backdrop click to close).
- **Header**: Day number, title, category (`Linux`, `Cloud-Native`, `AI Stack`, `Triage`), difficulty, author credit, and live score banner (`Door Score: X / 200 pts`).
- **Briefing**: 2–4 sentences setting the scene.
- **Part 1 ⭐ (100 pts)**: First interactive block, with optional `Hint (-15 pts)` and `-25 pts` per distinct wrong attempt (floor `25 pts`).
- **Part 2 ⭐ (100 pts)**: **Strictly hidden** behind a locked placeholder banner until Part 1 is solved (no spoilers!), with the same scoring rules.
- **Debrief (Post-Solve)**: Crisp 1-minute explanation of what actually went wrong, why the fix/triage works, and links to the real CVE, upstream commit, and SUSE/openSUSE security advisory where applicable.
- **Share Button**: Copies a spoiler-free result card with score to clipboard (`Advent of CVE 🎄 Day 04 ⭐⭐ (200/200) | 🔍🟩 🛡️🟩`).

---

## 5. Draft Content Cadence (24 Doors)

To keep authoring sustainable and variety high, rotate through themes across the week:

- **Classics & Linux/openSUSE**: Shellshock, Heartbleed, Dirty COW, Dirty Pipe, PwnKit, sudo Baron Samedit, glibc Looney Tunables, regreSSHion, XZ Utils backdoor.
- **Cloud-Native & Containers**: `runc` Leaky Vessels, `ingress-nginx` IngressNightmare, Kubernetes RBAC/privileged pod escapes, container image supply-chain bugs, Kubewarden/NeuVector mitigation scenarios.
- **AI Stack (Fresh & Timely)**: vLLM / Ollama / Open WebUI / LiteLLM / MCP server vulnerabilities (SSRF, unsafe deserialization, prompt/tool injection, exposed APIs, path traversal).
- **Signal vs. Noise (Triage)**: Kernel CNA noise, disputed CVEs, unreachable transitive dependencies in scanner reports, distro-backported fixes that trip naive version scanners.
- **Boss Doors (Fridays / Milestones)**: Optional local `podman` reproducer + fix verification.

---

## 6. Hack Week Execution Plan (Nov 30 – Dec 4, 2026)

| Day | Focus | Deliverable |
| :--- | :--- | :--- |
| **Day 1 (Mon Nov 30)** | Planning & Foundation | `PLAN.md`, `AGENTS.md`, `CONTRIBUTING.md`, Hack Week page updated, scaffold static app + SUSE/Christmas theme + door schema. |
| **Day 2 (Tue Dec 1)** | Launch MVP | Implement all 4 puzzle blocks, `localStorage` progress, share card, GitHub Pages CI/CD, and **ship Door 1 live**. |
| **Day 3 (Wed Dec 2)** | Content Sprint #1 | Author **Doors 2–5** (one of each theme: Classic, Signal vs. Noise, Cloud-Native, AI Stack) + schema validator tests. |
| **Day 4 (Thu Dec 3)** | Boss Door & Polish | Add first optional local Podman **Boss Door**, polish mobile responsiveness, accessibility, keyboard navigation, and snow toggle. |
| **Day 5 (Fri Dec 4)** | Buffer & Demo | Author **Doors 6–8** (weekend/early-week buffer), invite colleagues to submit guest-door PRs, publish Hack Week demo & blog/chat post. |

---

## 7. Guardrails & Ethics

- **Public, patched CVEs only**: Never include 0-days, unpatched flaws, or confidential/internal SUSE customer or security-embargo information.
- **Defensive framing**: Every door teaches detection, root-cause understanding, triage, or remediation—not offensive weaponization.
- **Safe local labs**: Any optional container lab must run fully isolated locally with no external network targets.
