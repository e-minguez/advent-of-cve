# Contributing a Guest Door to Advent of CVE 🎄

Want to share your favorite classic bug, cloud-native escape, AI-stack vulnerability, or "is this CVE even real?" triage story? Contributing a door is designed to take **15–20 minutes** via a single file PR!

---

## Guidelines for a Great Door

1. **Public & Patched Only**: Only use publicly disclosed, patched vulnerabilities (or clearly labeled educational recreations of well-known vulnerability classes). No embargoed or internal-only data.
2. **Defensive & Educational**: Focus on *why* the bug happened, *how* to spot it, and *how* to fix or triage it—not on weaponizing it.
3. **2-Part Structure (2 Stars ⭐ ⭐ · 200 pts)**:
   - **Part 1 (100 pts)**: Understand or spot the issue (`spot-the-line`, `signal-or-noise`, or `forensics`).
   - **Part 2 (100 pts)**: Fix, mitigate, or triage it (`pick-the-fix`, `signal-or-noise`, or `forensics`) — **hidden until Part 1 is solved** so there are no spoilers.
   - Include a concise optional `hint` (`-15 pts` when revealed) and brief wrong-answer explanations (`-25 pts` per distinct miss, floor `25 pts`).
4. **Short & Punchy**: Keep code/YAML snippets under ~25 lines and debriefs readable in ~1 minute, with links to the real CVE / advisory / commit.

---

## How to Submit a Door

1. Check which December dates are still open in `content/days/` (or check open GitHub Issues labeled `guest-door`).
2. Copy the template file (once scaffolded) to `content/days/XX.yaml`.
3. Fill in the metadata, Part 1, Part 2, and Debrief (include your name/handle in `author` so you get credit on the door!).
4. Run the schema validator & local preview (`npm run validate && npm run dev`) to test your door.
5. Open a Pull Request!

---

## Puzzle Block Reference

| Block Type | Best For | Player Action |
| :--- | :--- | :--- |
| `spot-the-line` | C/Go/Python bugs, Dockerfiles, K8s YAML, Ingress configs | Click the vulnerable line(s) |
| `signal-or-noise` | Trivy/OSV scanner alerts, disputed CVEs, unreachable deps | Pick the right triage verdict |
| `pick-the-fix` | Patches, Kubewarden/NeuVector rules, AppArmor/config fixes | Pick the working fix |
| `forensics` | Logs, SBOM diffs, or optional local `podman` Boss Labs | Enter a short answer/flag (SHA-256 verified) |
