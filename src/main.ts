import './styles.css';

type ThemeMode = 'auto' | 'dark' | 'light';
type Category = 'ALL' | 'Linux' | 'Cloud-Native' | 'AI Stack' | 'Triage';

interface PlaceholderDoor {
  day: number;
  category: Exclude<Category, 'ALL'>;
  catClass: string;
}

const TOTAL_DOORS = 24;
const THEME_KEY = 'advent-of-cve:theme';
const SNOW_KEY = 'advent-of-cve:snow';

const THEME_MODES: ThemeMode[] = ['auto', 'dark', 'light'];
const THEME_LABELS: Record<ThemeMode, string> = {
  auto: 'Theme: Auto',
  dark: 'Theme: Dark',
  light: 'Theme: Light',
};

const THEME_CYCLE: Array<{ category: Exclude<Category, 'ALL'>; catClass: string }> = [
  { category: 'Linux', catClass: 'c-linux' },
  { category: 'Triage', catClass: 'c-triage' },
  { category: 'Cloud-Native', catClass: 'c-k8s' },
  { category: 'AI Stack', catClass: 'c-ai' },
];

const PLACEHOLDER_DOORS: PlaceholderDoor[] = Array.from({ length: TOTAL_DOORS }, (_, idx) => {
  const theme = THEME_CYCLE[idx % THEME_CYCLE.length];
  return {
    day: idx + 1,
    category: theme.category,
    catClass: theme.catClass,
  };
});

const LOCK_ICON = `<svg class="star-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" opacity="0.55" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;

const GEEKO_SANTA_SVG = `
<svg width="36" height="36" viewBox="0 0 64 64" fill="none" aria-hidden="true">
  <path
    d="M14 45 C8 45, 7 36, 13 34 C17 33, 19 37, 16 40 C14 41, 12 39, 13 37"
    stroke="#73BA25"
    stroke-width="3.6"
    stroke-linecap="round"
    fill="none"
  />
  <path
    d="M14 45 C18 33, 28 28, 39 29 C45 29.5, 51 32, 55 36 C56 37.5, 55 40, 52 41 L43 42 C41 44, 37 45, 31 45 Z"
    fill="#73BA25"
  />
  <path d="M24 44 L22 51 M26 44 L27 51 M39 43 L38 51 M41 43 L44 50" stroke="#73BA25" stroke-width="3" stroke-linecap="round"/>
  <circle cx="46" cy="34.5" r="4.2" fill="#EFEFEF"/>
  <circle cx="47.2" cy="34.5" r="2.1" fill="#071E1A"/>
  <path d="M47 39.5 Q51 40.5 54 38.5" stroke="#071E1A" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M36 28 C37 18, 44 13, 52 16 C49 20, 50 25, 51 28 Z" fill="#FE7C3F"/>
  <rect x="34.5" y="26" width="18" height="4.2" rx="2.1" fill="#EFEFEF"/>
  <circle cx="53.5" cy="16.5" r="3.2" fill="#EFEFEF"/>
</svg>
`;

function loadTheme(): ThemeMode {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'auto' || saved === 'dark' || saved === 'light') {
    return saved;
  }
  return 'auto';
}

function applyTheme(mode: ThemeMode): void {
  document.documentElement.setAttribute('data-theme', mode);
  localStorage.setItem(THEME_KEY, mode);
}

function loadSnow(): boolean {
  const saved = localStorage.getItem(SNOW_KEY);
  if (saved !== null) {
    return saved === 'on';
  }
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function applySnow(enabled: boolean): void {
  document.body.classList.toggle('no-snow', !enabled);
  localStorage.setItem(SNOW_KEY, enabled ? 'on' : 'off');
}

function initApp(): void {
  const app = document.querySelector<HTMLDivElement>('#app');
  if (!app) return;

  let themeMode = loadTheme();
  let snowOn = loadSnow();
  let activeFilter: Category = 'ALL';

  applyTheme(themeMode);
  applySnow(snowOn);

  const pipsMarkup = Array.from({ length: TOTAL_DOORS }, (_, idx) => {
    const day = idx + 1;
    return `<div class="pip" title="Dec ${day}: Locked"></div>`;
  }).join('');

  app.innerHTML = `
    <div class="brand-ribbon" aria-hidden="true"></div>
    <div class="snow" aria-hidden="true"></div>

    <main class="page">
      <header class="nav">
        <div class="brand-lockup">
          <div class="emblem">${GEEKO_SANTA_SVG}</div>
          <div>
            <div class="brand-title">Advent of <span>CVE</span></div>
            <div class="brand-sub">openSUSE Hack Week · Dec 01–24, 2026</div>
          </div>
        </div>

        <div class="nav-controls">
          <button class="btn-control" id="theme-btn" type="button" title="Cycle Auto / Dark / Light theme">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="12" r="4"/>
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
            </svg>
            <span id="theme-label">${THEME_LABELS[themeMode]}</span>
          </button>
          <button class="btn-control" id="snow-btn" type="button" aria-pressed="${snowOn}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"/>
            </svg>
            <span id="snow-label">Snow: ${snowOn ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </header>

      <section class="about-box" aria-label="About Advent of CVE">
        <div class="about-col">
          <h2>What is Advent of CVE?</h2>
          <p>
            An Advent-of-Code-style daily security calendar (Dec 1–24) for the openSUSE &amp; SUSE community.
            Each door takes ~3–5 minutes with two parts (<strong>200 pts / 2 ★</strong>) covering real, publicly patched vulnerabilities across Linux, Cloud-Native, AI infrastructure, and <em>Signal vs. Noise</em> triage.
          </p>
        </div>
        <div class="about-col">
          <h2>100% Static · Honor System</h2>
          <p>
            There is no login, no backend, and no public leaderboard. Your stars and points are saved locally in this browser — play to learn, avoid blind guessing (<strong>-25 pts/miss</strong>), and paste your spoiler-free result card into Slack/Matrix to compare with teammates.
          </p>
        </div>
      </section>

      <section class="hero-grid" aria-label="Campaign launch and progress">
        <article class="spotlight">
          <div>
            <div class="meta-strip">
              <span class="live-pill"><span class="live-dot"></span>PREVIEW · DOOR 01 OPENS DEC 01 UTC</span>
              <span>UX SANDBOX</span>
            </div>
            <h1>Door 01 Unlocks Tomorrow</h1>
            <p>
              The Advent of CVE calendar kicks off December 1, 2026 at 00:00 UTC. While the doors are still sealed, try the interactive demo door below to preview the 2-part puzzle flow, scoring, and share card.
            </p>
          </div>

          <div class="spotlight-footer">
            <button class="btn-primary" id="open-demo" type="button">
              Try Demo Door
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                <path d="M5 12h14M13 5l7 7-7 7"/>
              </svg>
            </button>
            <span class="cwe-meta">Demo only · Scores reset when real doors open</span>
          </div>
        </article>

        <aside class="telemetry">
          <div>
            <div class="telemetry-label">Campaign Telemetry</div>
            <div class="kpi-row">
              <div class="kpi-main">0 <span>/ 48 ★</span></div>
              <div class="kpi-pts">0 pts</div>
            </div>
            <div class="kpi-sub">100 pts/part (-25/miss, -15/hint)</div>
            <div class="pip-grid" aria-label="24-day completion overview">${pipsMarkup}</div>
          </div>

          <div class="telemetry-foot">
            <span>0 of 24 doors unlocked</span>
            <a
              href="https://github.com/e-minguez/advent-of-cve-hackweek-2026/blob/main/CONTRIBUTING.md"
              target="_blank"
              rel="noopener noreferrer"
            >
              Submit a guest door →
            </a>
          </div>
        </aside>
      </section>

      <div class="toolbar">
        <span class="section-heading">December 2026 Calendar</span>
        <div class="filters" id="filters" role="tablist" aria-label="Filter doors by theme">
          <button class="filter-tab active" data-cat="ALL" role="tab" aria-selected="true">All (24)</button>
          <button class="filter-tab" data-cat="Linux" role="tab" aria-selected="false">Linux</button>
          <button class="filter-tab" data-cat="Cloud-Native" role="tab" aria-selected="false">Cloud-Native</button>
          <button class="filter-tab" data-cat="AI Stack" role="tab" aria-selected="false">AI Stack</button>
          <button class="filter-tab" data-cat="Triage" role="tab" aria-selected="false">Signal vs. Noise</button>
        </div>
      </div>

      <section class="calendar-grid" id="calendar-grid" aria-label="24 advent doors"></section>

      <footer class="footer">
        <span>Built for openSUSE Hack Week 2026 · 100% static</span>
        <a
          href="https://github.com/e-minguez/advent-of-cve-hackweek-2026"
          target="_blank"
          rel="noopener noreferrer"
        >
          github.com/e-minguez/advent-of-cve-hackweek-2026
        </a>
      </footer>
    </main>

    <!-- Interactive Demo Slide-Over Sheet -->
    <div class="overlay hidden" id="overlay" role="dialog" aria-modal="true" aria-labelledby="sheet-heading">
      <div class="sheet">
        <div class="sheet-head">
          <div class="sheet-kicker">
            <span>DEMO DOOR</span>
            <span>/</span>
            <span>AI STACK</span>
            <span>/</span>
            <span>PREVIEW</span>
          </div>
          <button class="btn-control" id="close-sheet" type="button">Esc · Close</button>
        </div>

        <div class="sheet-title">
          <h2 id="sheet-heading">The Exposed Model Proxy (Demo)</h2>
          <p>
            A teammate added a quick <code>/api/fetch-doc</code> route so users can attach web pages to their RAG prompt.
            In Kubernetes, this pod can reach internal services and cloud metadata endpoints.
          </p>
        </div>

        <div class="score-banner">
          <span>Scoring: <strong>100 pts</strong> per part · -25 per miss · -15 for hint (min 25)</span>
          <span>Demo Score: <strong id="door-score">0 / 200 pts</strong></span>
        </div>

        <section class="step-card" id="part1-card">
          <div class="step-head">
            <h3>Part 1 <span class="step-badge">SPOT THE LINE</span></h3>
            <div style="display:flex; align-items:center; gap:0.6rem;">
              <span class="pts-pill" id="p1-pts">100 pts available</span>
              <button class="btn-control" id="hint-btn" type="button" style="padding: 0.28rem 0.65rem; font-size: 0.74rem;">
                Hint (-15)
              </button>
            </div>
          </div>
          <div style="font-size: 0.9rem; color: var(--text-secondary);">
            Click the line that introduces the Server-Side Request Forgery (SSRF) vulnerability:
          </div>

          <div class="code-frame">
            <div class="code-bar">
              <span>proxy/routes/fetch.py</span>
              <span>Python 3.12</span>
            </div>
            <div class="code-lines" id="code-lines"></div>
          </div>

          <div class="hint-box hidden" id="hint-box">
            Look for where user-supplied input flows directly into an outbound HTTP client call without scheme, hostname, or IP-range validation.
          </div>
          <div class="feedback" id="fb1"></div>
        </section>

        <div class="part2-locked-banner" id="part2-locked">
          <span>Part 2 is hidden until you solve Part 1</span>
          <span>+100 pts</span>
        </div>

        <section class="step-card hidden" id="part2-card">
          <div class="step-head">
            <h3>Part 2 <span class="step-badge">PICK THE FIX</span></h3>
            <span class="pts-pill" id="p2-pts">100 pts available</span>
          </div>
          <div style="font-size: 0.9rem; color: var(--text-secondary);">
            Users legitimately need to fetch public HTTPS docs, but never loopback, RFC1918, link-local (<code>169.254.169.254</code>), or cluster-internal IPs. Which fix prevents SSRF (including DNS rebinding / redirects)?
          </div>
          <div class="choices" id="choices"></div>
          <div class="feedback" id="fb2"></div>
        </section>

        <section class="debrief hidden" id="debrief">
          <h3 id="debrief-title">Demo Complete — 2/2 Stars</h3>
          <p>
            Checking only the URL string (e.g. <code>startswith("https://")</code>) is trivially bypassed via DNS pointing to
            <code>169.254.169.254</code> or a 302 redirect to an internal Kubernetes service. Resolving the IP, rejecting private/link-local
            ranges, disabling unvalidated redirects, and pairing it with a Kubernetes <strong>NetworkPolicy</strong> / <strong>NeuVector</strong>
            egress rule gives real defense in depth.
          </p>
          <div class="refs">
            <a class="btn-control" href="https://cwe.mitre.org/data/definitions/918.html" target="_blank" rel="noopener noreferrer">CWE-918 (MITRE) ↗</a>
            <a class="btn-control" href="https://owasp.org/Top10/A10_2021-Server-Side_Request_Forgery_%28SSRF%29/" target="_blank" rel="noopener noreferrer">OWASP SSRF Guide ↗</a>
          </div>
          <div class="share-bar">
            <span id="share-text">Advent of CVE 🎄 Demo ⭐⭐ (200/200) | 🔍🟩 🛡️🟩</span>
            <button class="btn-primary" id="copy-btn" type="button" style="padding: 0.42rem 0.85rem; font-size: 0.78rem;">Copy Result</button>
          </div>
        </section>
      </div>
    </div>
  `;

  // Render locked 24-door calendar
  const grid = document.querySelector<HTMLElement>('#calendar-grid');
  function renderCalendar(): void {
    if (!grid) return;
    grid.innerHTML = '';
    PLACEHOLDER_DOORS.filter((d) => activeFilter === 'ALL' || d.category === activeFilter).forEach((d) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'door locked';
      btn.disabled = true;
      btn.setAttribute('aria-label', `Door ${d.day}, locked until December ${d.day}, 2026`);
      btn.innerHTML = `
        <div class="door-top">
          <span class="door-num">${String(d.day).padStart(2, '0')}</span>
          ${LOCK_ICON}
        </div>
        <div class="door-body">
          <div class="door-title">Unlocks Dec ${String(d.day).padStart(2, '0')}</div>
        </div>
        <div class="door-foot">
          <span class="cat-dot ${d.catClass}"><i></i>${d.category}</span>
          <span>Dec ${d.day}</span>
        </div>
      `;
      grid.appendChild(btn);
    });
  }

  // Filter tabs
  document.querySelectorAll<HTMLButtonElement>('.filter-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll<HTMLButtonElement>('.filter-tab').forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      activeFilter = (tab.dataset.cat as Category) || 'ALL';
      renderCalendar();
    });
  });

  // Theme toggle
  const themeBtn = document.querySelector<HTMLButtonElement>('#theme-btn');
  const themeLabel = document.querySelector<HTMLSpanElement>('#theme-label');
  themeBtn?.addEventListener('click', () => {
    const nextIdx = (THEME_MODES.indexOf(themeMode) + 1) % THEME_MODES.length;
    themeMode = THEME_MODES[nextIdx];
    applyTheme(themeMode);
    if (themeLabel) themeLabel.textContent = THEME_LABELS[themeMode];
  });

  // Snow toggle
  const snowBtn = document.querySelector<HTMLButtonElement>('#snow-btn');
  const snowLabel = document.querySelector<HTMLSpanElement>('#snow-label');
  snowBtn?.addEventListener('click', () => {
    snowOn = !snowOn;
    applySnow(snowOn);
    snowBtn.setAttribute('aria-pressed', String(snowOn));
    if (snowLabel) snowLabel.textContent = `Snow: ${snowOn ? 'ON' : 'OFF'}`;
  });

  // Slide-over sheet open/close with body scroll-lock
  const overlay = document.querySelector<HTMLDivElement>('#overlay');
  function openSheet(): void {
    overlay?.classList.remove('hidden');
    document.body.classList.add('sheet-open');
  }
  function closeSheet(): void {
    overlay?.classList.add('hidden');
    document.body.classList.remove('sheet-open');
  }
  document.querySelector<HTMLButtonElement>('#open-demo')?.addEventListener('click', openSheet);
  document.querySelector<HTMLButtonElement>('#close-sheet')?.addEventListener('click', closeSheet);
  overlay?.addEventListener('click', (e) => {
    if (e.target === overlay) closeSheet();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay && !overlay.classList.contains('hidden')) {
      closeSheet();
    }
  });

  // Interactive Demo Puzzle State
  let p1Available = 100;
  let p2Available = 100;
  let p1Earned = 0;
  let p2Earned = 0;
  let p1Solved = false;
  let p2Solved = false;
  let p1HintUsed = false;
  const p1Tried = new Set<number>();
  const p2Tried = new Set<number>();

  const doorScoreEl = document.querySelector<HTMLElement>('#door-score');
  const p1PtsEl = document.querySelector<HTMLElement>('#p1-pts');
  const p2PtsEl = document.querySelector<HTMLElement>('#p2-pts');

  function refreshScoreUI(): void {
    if (doorScoreEl) doorScoreEl.textContent = `${p1Earned + p2Earned} / 200 pts`;
    if (p1PtsEl) {
      p1PtsEl.textContent = p1Solved ? `+${p1Earned} pts earned` : `${p1Available} pts available`;
      p1PtsEl.classList.toggle('reduced', !p1Solved && p1Available < 100);
    }
    if (p2PtsEl) {
      p2PtsEl.textContent = p2Solved ? `+${p2Earned} pts earned` : `${p2Available} pts available`;
      p2PtsEl.classList.toggle('reduced', !p2Solved && p2Available < 100);
    }
  }

  const demoCodeLines: Array<{ html: string; ok?: boolean; err?: string }> = [
    { html: `<span class="tok-dec">@app.post</span>(<span class="tok-str">"/api/fetch-doc"</span>)`, err: 'Route declaration only — the bug happens when handling the URL.' },
    { html: `<span class="tok-kw">def</span> <span class="tok-fn">fetch_doc</span>(req: DocRequest):`, err: 'Function signature looks standard.' },
    { html: `    url = req.url.strip()`, err: 'Stripping whitespace is harmless, though it does not validate the destination.' },
    { html: `    <span class="tok-cm"># Fetch remote context for RAG prompt</span>`, err: 'Just a comment!' },
    { html: `    resp = requests.<span class="tok-fn">get</span>(url, timeout=5)`, ok: true },
    { html: `    <span class="tok-kw">return</span> {<span class="tok-str">"content"</span>: resp.text[:4000]}`, err: 'Returning truncated text is fine — the dangerous side-effect already occurred above.' },
  ];

  const codeContainer = document.querySelector<HTMLDivElement>('#code-lines');
  const fb1 = document.querySelector<HTMLDivElement>('#fb1');
  demoCodeLines.forEach((item, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-line';
    btn.innerHTML = `<span class="ln">${idx + 1}</span><code>${item.html}</code>`;
    btn.addEventListener('click', () => {
      if (p1Solved) return;
      if (item.ok) {
        p1Solved = true;
        p1Earned = p1Available;
        btn.classList.add('correct');
        document.querySelector('#part1-card')?.classList.add('solved');
        if (fb1) {
          fb1.className = 'feedback ok';
          fb1.textContent = `Correct (+${p1Earned} pts) — Line 5 passes an unvalidated user URL directly to requests.get(). Part 2 unlocked below!`;
        }
        document.querySelector('#part2-locked')?.classList.add('hidden');
        document.querySelector('#part2-card')?.classList.remove('hidden');
        refreshScoreUI();
      } else {
        btn.classList.add('wrong');
        if (!p1Tried.has(idx)) {
          p1Tried.add(idx);
          p1Available = Math.max(25, p1Available - 25);
          refreshScoreUI();
        }
        if (fb1) {
          fb1.className = 'feedback err';
          fb1.textContent = `Line ${idx + 1} (-25 pts): ${item.err ?? ''}`;
        }
      }
    });
    codeContainer?.appendChild(btn);
  });

  const hintBtn = document.querySelector<HTMLButtonElement>('#hint-btn');
  hintBtn?.addEventListener('click', () => {
    document.querySelector('#hint-box')?.classList.remove('hidden');
    if (!p1HintUsed && !p1Solved) {
      p1HintUsed = true;
      p1Available = Math.max(25, p1Available - 15);
      refreshScoreUI();
      hintBtn.textContent = 'Hint shown';
      hintBtn.disabled = true;
    }
  });

  const fixOptions: Array<{ html: string; ok: boolean; why: string }> = [
    {
      html: `<span class="diff-add">+ if not url.startswith("https://"): raise HTTPException(400)</span>\n  resp = requests.get(url, timeout=5)`,
      ok: false,
      why: 'Scheme-only check still allows HTTPS to internal services or a 302 redirect to http://169.254.169.254.',
    },
    {
      html: `<span class="diff-add">+ ip = resolve_and_validate_public_ip(url)  # reject RFC1918/loopback/link-local</span>\n<span class="diff-add">+ resp = safe_get(url, pinned_ip=ip, allow_redirects=False, timeout=5)</span>`,
      ok: true,
      why: 'Validating resolved IPs, pinning the connection (preventing DNS rebinding), and disabling open redirects closes the SSRF.',
    },
    {
      html: `<span class="diff-add">+ if "169.254" in url or "localhost" in url: raise HTTPException(400)</span>\n  resp = requests.get(url, timeout=5)`,
      ok: false,
      why: 'String blocklists are trivially bypassed with IPv6 (::1), decimal/hex IPs, or a custom DNS A record.',
    },
  ];

  const choicesEl = document.querySelector<HTMLDivElement>('#choices');
  const fb2 = document.querySelector<HTMLDivElement>('#fb2');
  fixOptions.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice';
    btn.innerHTML = `<pre style="margin:0; font:inherit; white-space:pre-wrap;">${opt.html}</pre>`;
    btn.addEventListener('click', () => {
      if (p2Solved) return;
      if (opt.ok) {
        p2Solved = true;
        p2Earned = p2Available;
        btn.classList.add('correct');
        document.querySelector('#part2-card')?.classList.add('solved');
        if (fb2) {
          fb2.className = 'feedback ok';
          fb2.textContent = `Correct (+${p2Earned} pts) — ${opt.why}`;
        }
        refreshScoreUI();
        const total = p1Earned + p2Earned;
        const s1 = p1Earned === 100 ? '🟩' : '🟨';
        const s2 = p2Earned === 100 ? '🟩' : '🟨';
        const titleEl = document.querySelector('#debrief-title');
        const shareEl = document.querySelector('#share-text');
        if (titleEl) titleEl.textContent = `Demo Complete — 2/2 Stars (${total}/200 pts)`;
        if (shareEl) shareEl.textContent = `Advent of CVE 🎄 Demo ⭐⭐ (${total}/200) | 🔍${s1} 🛡️${s2}`;
        document.querySelector('#debrief')?.classList.remove('hidden');
      } else {
        btn.classList.add('wrong');
        if (!p2Tried.has(idx)) {
          p2Tried.add(idx);
          p2Available = Math.max(25, p2Available - 25);
          refreshScoreUI();
        }
        if (fb2) {
          fb2.className = 'feedback err';
          fb2.textContent = `Not quite (-25 pts): ${opt.why}`;
        }
      }
    });
    choicesEl?.appendChild(btn);
  });

  const copyBtn = document.querySelector<HTMLButtonElement>('#copy-btn');
  copyBtn?.addEventListener('click', () => {
    const text = document.querySelector('#share-text')?.textContent ?? '';
    navigator.clipboard?.writeText(text);
    copyBtn.textContent = 'Copied ✓';
    setTimeout(() => {
      copyBtn.textContent = 'Copy Result';
    }, 1600);
  });

  renderCalendar();
}

initApp();
