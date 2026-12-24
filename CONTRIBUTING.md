# Contributing a Guest Door to Advent of CVE 🎄

> **The 2026 edition is complete and all 24 doors are taken.** Feedback, corrections and CVE suggestions are welcome as [GitHub issues](https://github.com/e-minguez/advent-of-cve/issues) (please keep answers out of them). The guide below documents how doors were written and submitted.

Want to share your favorite classic bug, cloud-native escape, AI-stack vulnerability, or *"is this CVE even real?"* triage story? Contributing a door takes **15–20 minutes** using a single YAML file!

---

## Guidelines for a Great Door

1. **Public & Patched Only**: Only use publicly disclosed, already-patched vulnerabilities (or clearly labeled educational recreations of well-known vulnerability classes). No embargoed flaws or internal-only data.
2. **Defensive & Educational**: Focus on *why* the bug happened, *how* to spot it, and *how* to fix or triage it—not on weaponizing it.
3. **2-Part Structure (2 Stars ⭐ ⭐ · 200 pts)**:
   - **Part 1 (100 pts)**: Understand or spot the issue (`spot-the-line`, `signal-or-noise`, or `forensics`).
   - **Part 2 (100 pts)**: Fix, mitigate, or triage it (`pick-the-fix`, `signal-or-noise`, or `forensics`) — **encrypted & hidden until Part 1 is solved** so there are no spoilers.
   - Include a concise optional `hint` (`-15 pts` when revealed) and clear `successNote` explanations (`-25 pts` per distinct miss, floor `25 pts`).
4. **Short & Punchy**: Keep code/YAML snippets under ~25 lines and debriefs readable in ~1 minute, with authoritative reference links (SUSE CVE Tracker, NVD, upstream advisory, or MITRE CWE).

---

## How to Author & Test Locally

This public repo includes **Day 00** ([`content/days/00.yaml`](./content/days/00.yaml)) as a complete working example, plus a blank template ([`content/days/_template.yaml`](./content/days/_template.yaml)).

1. Clone this repository and install dependencies:
   ```bash
   npm install
   ```
2. Copy [`content/days/_template.yaml`](./content/days/_template.yaml) to a local file (e.g., `content/days/09.yaml`) and fill in your door (include your handle in `author` so you get credit on the door!).
3. Validate your YAML against the schema and preview it live in the browser:
   ```bash
   npm run validate
   npm run dev
   ```
   *(In dev mode, all local doors unlock immediately so you can play through Part 1 → Part 2 → Debrief.)*

---

## How to Submit Your Door (No Spoilers!)

Because upcoming campaign doors (`01.yaml`–`24.yaml`) are stored in a **private content repository** and unlocked automatically shortly after midnight UTC each day, **please do not commit your door YAML in a public Pull Request** (otherwise everyone can read the answers early!).

Instead:
1. Open a quick GitHub Issue (or reach out via [eduardominguez.es](https://eduardominguez.es/)) with the **day or topic** you'd like to claim.
2. Send your validated YAML file directly via any of the contact channels at [eduardominguez.es](https://eduardominguez.es/).
3. We'll add it to the private content repo so it unlocks automatically on its scheduled December date with your `@author` credit!

*(Code, UI, accessibility, and documentation improvements are always welcome via regular Pull Requests on this repository!)*

---

## Puzzle Block Reference

| Block Type | Best For | Player Action |
| :--- | :--- | :--- |
| `spot-the-line` | C/Go/Python bugs, Dockerfiles, K8s YAML, HTTP traces | Click the vulnerable line |
| `signal-or-noise` | Trivy/OSV scanner alerts, disputed CVEs, unreachable deps | Pick the right triage verdict |
| `pick-the-fix` | Patches, Kubewarden/NeuVector rules, AppArmor/config fixes | Pick the working fix |
| `forensics` | Logs, `rpm`/`lsmod` outputs, SBOM diffs, or local labs | Enter a short answer/flag (hash-verified) |
