# Advent of CVE 🎄

> **24 Days of Real-World Vulnerabilities, Triage & Fixes**  
> An openSUSE Hack Week project: an Advent-of-Code-style daily security puzzle calendar (Dec 1–24, 2026).

- **Live Site:** https://eduardominguez.es/advent-of-cve-hackweek-2026/
- **Project Plan:** [`PLAN.md`](./PLAN.md)
- **UI & UX Guidelines:** [`UI_GUIDELINES.md`](./UI_GUIDELINES.md)
- **Contributing a Guest Door:** [`CONTRIBUTING.md`](./CONTRIBUTING.md)
- **Agent / Architecture Guidelines:** [`AGENTS.md`](./AGENTS.md)

## Local Development

```bash
npm install
npm run dev
```

## Build & Typecheck

```bash
npm run typecheck
npm run build
npm run preview
```

## Deployment

Pushing to `main` automatically runs typechecking, builds the static site, and deploys `dist/` to GitHub Pages via [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml).
