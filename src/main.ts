import './styles.css';

const TOTAL_DOORS = 24;
const SNOW_KEY = 'advent-of-cve:snow';

function isSnowEnabled(): boolean {
  const saved = localStorage.getItem(SNOW_KEY);
  if (saved !== null) {
    return saved === 'on';
  }
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function applySnow(enabled: boolean): void {
  document.body.classList.toggle('snow-off', !enabled);
  localStorage.setItem(SNOW_KEY, enabled ? 'on' : 'off');
}

function render(): void {
  const app = document.querySelector<HTMLDivElement>('#app');
  if (!app) return;

  let snowOn = isSnowEnabled();
  applySnow(snowOn);

  const doorsMarkup = Array.from({ length: TOTAL_DOORS }, (_, idx) => {
    const day = idx + 1;
    const label = String(day).padStart(2, '0');
    return `
      <button
        type="button"
        class="door"
        disabled
        aria-label="Door ${day}, locked until December ${day}, 2026"
      >
        <span class="door-num">${label}</span>
        <span class="door-meta">
          <span>Dec ${day}</span>
          <span class="door-tag">LOCKED</span>
        </span>
      </button>
    `;
  }).join('');

  app.innerHTML = `
    <div class="snow-layer" aria-hidden="true"></div>
    <main class="shell">
      <header class="topbar">
        <span class="badge">
          <span class="badge-dot" aria-hidden="true"></span>
          openSUSE Hack Week 2026
        </span>
        <button id="snow-toggle" type="button" class="btn-ghost" aria-pressed="${snowOn}">
          Snow: ${snowOn ? 'ON' : 'OFF'}
        </button>
      </header>

      <section class="hero">
        <h1>Advent of <span class="accent">CVE</span></h1>
        <p>
          24 daily security puzzles — Spot the Line, Signal vs. Noise, Pick the Fix,
          and Forensics — celebrating Linux, openSUSE, Cloud-Native, and AI infrastructure.
        </p>
        <div class="status-bar">
          <span>Status: <strong class="warn">Scaffold / Placeholder</strong></span>
          <span>•</span>
          <span>0 / 48 ⭐</span>
          <span>•</span>
          <span>Door 01 opens Dec 1, 2026 UTC</span>
        </div>
      </section>

      <section aria-label="24-day Advent calendar">
        <div class="calendar-grid">
          ${doorsMarkup}
        </div>
      </section>

      <footer class="footer">
        <span>Built for openSUSE Hack Week · 100% static</span>
        <a
          href="https://github.com/e-minguez/advent-of-cve-hackweek-2026"
          target="_blank"
          rel="noopener noreferrer"
        >
          github.com/e-minguez/advent-of-cve-hackweek-2026
        </a>
      </footer>
    </main>
  `;

  const snowBtn = document.querySelector<HTMLButtonElement>('#snow-toggle');
  snowBtn?.addEventListener('click', () => {
    snowOn = !snowOn;
    applySnow(snowOn);
    snowBtn.textContent = `Snow: ${snowOn ? 'ON' : 'OFF'}`;
    snowBtn.setAttribute('aria-pressed', String(snowOn));
  });
}

render();
