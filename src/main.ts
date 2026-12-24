import './styles.css';
import rawBundle from './generated/doors.json';
import { decryptPayload, deriveLearnedKey, normalizeAnswer, resolveAnswerKey } from './crypto';
import { escapeHtml, highlightDiffCode, highlightLine, richText } from './highlight';

const optionLetter = (idx: number): string => String.fromCharCode(65 + idx);
import {
  calcAvailablePoints,
  exportProgress,
  getDayPoints,
  getDayProgress,
  getDayStars,
  getTotals,
  importProgress,
  loadState,
  saveState,
} from './storage';
import type {
  BlockType,
  Category,
  CompiledBundle,
  CompiledDoor,
  CompiledPart2,
  DebriefPayload,
  DecryptedPart2Payload,
  FilterCategory,
  LearnedPayload,
  PartProgress,
  PuzzleBlockBase,
  SavedState,
  ThemeMode,
} from './types';

const bundle = rawBundle as unknown as CompiledBundle;
const doorByDay = new Map<number, CompiledDoor>(bundle.doors.map((d) => [d.day, d]));
if (bundle.practiceDoor) {
  doorByDay.set(0, bundle.practiceDoor);
}

const THEME_KEY = 'advent-of-cve:theme';
const SNOW_KEY = 'advent-of-cve:snow';
const ABOUT_KEY = 'advent-of-cve:about';

const CAMPAIGN_END_UTC = Date.UTC(2026, 11, 25);

const THEME_MODES: ThemeMode[] = ['auto', 'dark', 'light'];
const THEME_LABELS: Record<ThemeMode, string> = {
  auto: 'Theme: Auto',
  dark: 'Theme: Dark',
  light: 'Theme: Light',
};

const CAT_CLASS: Record<Category, string> = {
  Linux: 'c-linux',
  'Cloud-Native': 'c-k8s',
  'AI Stack': 'c-ai',
  Triage: 'c-triage',
};

const BLOCK_BADGE: Record<BlockType, string> = {
  'spot-the-line': 'SPOT THE LINE',
  'signal-or-noise': 'SIGNAL OR NOISE?',
  'pick-the-fix': 'PICK THE FIX',
  forensics: 'FORENSICS',
};

const BLOCK_EMOJI: Record<BlockType, string> = {
  'spot-the-line': '🔍',
  'signal-or-noise': '📡',
  'pick-the-fix': '🛡️',
  forensics: '🧪',
};

const STAR_FILLED = `<svg class="star-icon" viewBox="0 0 24 24" fill="#30BA78" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z"/></svg>`;
const STAR_EMPTY = `<svg class="star-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" opacity="0.45" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z"/></svg>`;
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

let state: SavedState = loadState();
let activeFilter: FilterCategory = 'ALL';
let openDoorDay: number | null = null;
let learnedOpen = false;
let themeMode: ThemeMode = loadTheme();
let snowOn: boolean = loadSnow();

function loadTheme(): ThemeMode {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'auto' || saved === 'dark' || saved === 'light') return saved;
  return 'auto';
}

function applyTheme(mode: ThemeMode): void {
  document.documentElement.setAttribute('data-theme', mode);
  localStorage.setItem(THEME_KEY, mode);
}

function loadSnow(): boolean {
  const saved = localStorage.getItem(SNOW_KEY);
  if (saved !== null) return saved === 'on';
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function applySnow(enabled: boolean): void {
  document.body.classList.toggle('no-snow', !enabled);
  localStorage.setItem(SNOW_KEY, enabled ? 'on' : 'off');
}

function getLatestUnlockedDoor(): CompiledDoor | null {
  if (bundle.doors.length === 0) return null;
  return bundle.doors[bundle.doors.length - 1];
}

function buildShareString(door: CompiledDoor, part2Type: BlockType | null): string {
  const dp = getDayProgress(state, door.day);
  const total = getDayPoints(dp);
  const e1 = BLOCK_EMOJI[door.part1.type];
  const s1 = dp.part1.earned === 100 ? '🟩' : '🟨';
  const e2 = part2Type ? BLOCK_EMOJI[part2Type] : '🛡️';
  const s2 = dp.part2.earned === 100 ? '🟩' : '🟨';
  const dayLabel = String(door.day).padStart(2, '0');
  const suffix = door.day === 0 ? ' (Warm-Up)' : '';
  return `Advent of CVE 🎄 Day ${dayLabel}${suffix} ⭐⭐ (${total}/200) | ${e1}${s1} ${e2}${s2} — https://adventofcve.com/`;
}

function allDoorsOpen(): boolean {
  return bundle.doors.length === bundle.schedule.length;
}

// Checked against the visitor's clock, so the finale needs no redeploy
function isCampaignOver(): boolean {
  return allDoorsOpen() && Date.now() >= CAMPAIGN_END_UTC;
}

function isCampaignComplete(): boolean {
  return allDoorsOpen() && getTotals(state).completedDoors === bundle.schedule.length;
}

const formatPts = (n: number): string => n.toLocaleString('en-US');

function buildCampaignShareString(): string {
  const { stars, points } = getTotals(state);
  return `Advent of CVE 🎄 2026 complete ⭐ ${stars}/48 (${formatPts(points)}/4,800) — https://adventofcve.com/`;
}

function bindCopyButton(btn: HTMLButtonElement | null, text: string): void {
  btn?.addEventListener('click', () => {
    void navigator.clipboard?.writeText(text);
    btn.textContent = 'Copied ✓';
    setTimeout(() => {
      btn.textContent = 'Copy Result';
    }, 1600);
  });
}

function renderCampaignResult(): string {
  const totals = getTotals(state);
  const tracks = (Object.keys(CAT_CLASS) as Category[])
    .map((cat) => {
      const slots = bundle.schedule.filter((slot) => slot.category === cat);
      if (slots.length === 0) return '';
      const pts = slots.reduce((sum, slot) => sum + getDayPoints(state.days[slot.day]), 0);
      const label = cat === 'Triage' ? 'Signal vs. Noise' : cat;
      return `
        <li>
          <span class="cat-dot ${CAT_CLASS[cat]}"><i></i>${escapeHtml(label)}</span>
          <span><strong>${formatPts(pts)}</strong> / ${formatPts(slots.length * 200)}</span>
        </li>
      `;
    })
    .join('');

  return `
    <article class="spotlight">
      <div>
        <div class="meta-strip">
          <span class="live-pill"><span class="live-dot"></span>CAMPAIGN COMPLETE</span>
          <span>${totals.stars} / 48 ★</span>
        </div>
        <h1>All 24 doors solved: ${formatPts(totals.points)} / 4,800 pts</h1>
        <ul class="track-results" aria-label="Points per track">${tracks}</ul>
      </div>
      <div class="share-bar">
        <span>${escapeHtml(buildCampaignShareString())}</span>
        <button class="btn-primary" id="copy-campaign" type="button" style="padding:0.42rem 0.85rem; font-size:0.78rem;">Copy Result</button>
      </div>
      ${
        bundle.learnedPage
          ? '<a class="btn-control campaign-link" id="learned-link" href="#/learned">Unlocked: What we learned →</a>'
          : ''
      }
    </article>
  `;
}

function renderFinale(): string {
  const next = bundle.doors.find((door) => getDayStars(state.days[door.day]) < 2);
  if (!next) return renderCampaignResult();
  const { stars, completedDoors } = getTotals(state);
  const dayStr = String(next.day).padStart(2, '0');
  const verb = getDayStars(state.days[next.day]) === 1 ? 'Continue' : 'Open';
  const left = bundle.schedule.length - completedDoors;

  return `
    <article class="spotlight">
      <div>
        <div class="meta-strip">
          <span class="live-pill"><span class="live-dot"></span>ALL 24 DOORS OPEN</span>
          <span>PLAY ANYTIME</span>
        </div>
        <h1>That's a wrap for 2026</h1>
        <p>
          Every door is open and stays open, so you can play at your own pace and in any order.
          ${stars === 0 ? 'Start with Door 01.' : `You have ${left} ${left === 1 ? 'door' : 'doors'} left to solve.`}
          ${bundle.learnedPage ? 'Solve all 24 to unlock the bonus page, <strong>What we learned</strong>.' : ''}
        </p>
      </div>
      <div class="spotlight-footer">
        <button class="btn-primary" id="open-featured" type="button" data-day="${next.day}">
          ${verb} Door ${dayStr}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <path d="M5 12h14M13 5l7 7-7 7"/>
          </svg>
        </button>
        <span class="cwe-meta">24 doors · 48 stars · 4,800 pts</span>
      </div>
    </article>
  `;
}

function renderSpotlight(): string {
  if (isCampaignComplete()) return renderCampaignResult();
  if (isCampaignOver()) return renderFinale();

  const latest = getLatestUnlockedDoor();
  if (!latest) {
    if (bundle.practiceDoor) {
      const p = bundle.practiceDoor;
      const dp = state.days[0];
      const stars = getDayStars(dp);
      const ctaLabel =
        stars === 2 ? 'Review Day 00 (Warm-Up)' : stars === 1 ? 'Continue Day 00' : 'Try Day 00 (Warm-Up)';
      const metaTail = [p.cve, p.cwe].filter(Boolean).join(' · ') || 'Practice door · Unscored';
      return `
        <article class="spotlight">
          <div>
            <div class="meta-strip">
              <span class="live-pill"><span class="live-dot"></span>WARM-UP · ALWAYS OPEN</span>
              <span>DOOR 01 OPENS DEC 01 UTC</span>
              <span>·</span>
              <span>UNSCORED PRACTICE</span>
            </div>
            <h1>Day 00: ${escapeHtml(p.title)}</h1>
            <p>${richText(p.briefing)}</p>
          </div>
          <div class="spotlight-footer">
            <button class="btn-primary" id="open-featured" type="button" data-day="0">
              ${ctaLabel}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                <path d="M5 12h14M13 5l7 7-7 7"/>
              </svg>
            </button>
            <span class="cwe-meta">${escapeHtml(metaTail)}</span>
          </div>
        </article>
      `;
    }
    return `
      <article class="spotlight">
        <div>
          <div class="meta-strip">
            <span class="live-pill"><span class="live-dot"></span>DEC 01 · 00:00 UTC</span>
            <span>COUNTDOWN</span>
          </div>
          <h1>Door 01 Unlocks Tomorrow</h1>
          <p>
            The Advent of CVE calendar kicks off December 1, 2026 at 00:00 UTC.
            A new 2-part security puzzle unlocks automatically every day through December 24.
          </p>
        </div>
        <div class="spotlight-footer">
          <a
            class="btn-primary"
            style="text-decoration:none;"
            href="https://github.com/e-minguez/advent-of-cve/blob/main/CONTRIBUTING.md"
            target="_blank"
            rel="noopener noreferrer"
          >
            Contribute a Guest Door →
          </a>
          <span class="cwe-meta">24 doors · 48 stars · 4,800 pts</span>
        </div>
      </article>
    `;
  }

  const dp = state.days[latest.day];
  const stars = getDayStars(dp);
  const dayStr = String(latest.day).padStart(2, '0');
  const statusTag = bundle.previewMode ? `DEC ${dayStr} · PREVIEW` : `DEC ${dayStr} · LIVE`;
  const ctaLabel = stars === 2 ? `Review Door ${dayStr}` : stars === 1 ? `Continue Door ${dayStr}` : `Open Door ${dayStr}`;
  const metaTail = [latest.cve, latest.cwe].filter(Boolean).join(' · ') || '200 pts available';

  return `
    <article class="spotlight">
      <div>
        <div class="meta-strip">
          <span class="live-pill"><span class="live-dot"></span>${escapeHtml(statusTag)}</span>
          <span>${escapeHtml(latest.category.toUpperCase())}</span>
          <span>·</span>
          <span>${escapeHtml(latest.difficulty.toUpperCase())}</span>
          <span>·</span>
          <span>UP TO 200 PTS</span>
        </div>
        <h1>Day ${dayStr}: ${escapeHtml(latest.title)}</h1>
        <p>${richText(latest.briefing)}</p>
      </div>
      <div class="spotlight-footer">
        <button class="btn-primary" id="open-featured" type="button" data-day="${latest.day}">
          ${ctaLabel}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <path d="M5 12h14M13 5l7 7-7 7"/>
          </svg>
        </button>
        <span class="cwe-meta">${escapeHtml(metaTail)}</span>
      </div>
    </article>
  `;
}

function renderTelemetry(): string {
  const totals = getTotals(state);
  const latest = isCampaignOver() ? null : getLatestUnlockedDoor();
  const pips = bundle.schedule
    .map((slot) => {
      const stars = getDayStars(state.days[slot.day]);
      let cls = 'pip';
      if (stars === 2) cls += ' done';
      else if (stars === 1) cls += ' half';
      else if (latest && slot.day === latest.day) cls += ' today';
      return `<div class="${cls}" title="Dec ${slot.day}: ${slot.unlocked ? `${stars}/2 stars` : 'Locked'}"></div>`;
    })
    .join('');

  const streakText = totals.streak > 0 ? `${totals.streak}-day streak · ` : '';

  return `
    <aside class="telemetry">
      <div>
        <div class="telemetry-label">Campaign Telemetry</div>
        <div class="kpi-row">
          <div class="kpi-main">${totals.stars} <span>/ 48 ★</span></div>
          <div class="kpi-pts">${totals.points} pts</div>
        </div>
        <div class="kpi-sub">${streakText}100 pts/part (-25/miss, -15/hint)</div>
        <div class="pip-grid" aria-label="24-day completion overview">${pips}</div>
      </div>

      <div class="telemetry-foot">
        <span>${totals.completedDoors} of ${bundle.doors.length} unlocked solved</span>
        <a
          href="https://github.com/e-minguez/advent-of-cve/issues"
          target="_blank"
          rel="noopener noreferrer"
        >
          Suggest a CVE / feedback →
        </a>
      </div>
    </aside>
  `;
}

function renderCalendar(): void {
  const grid = document.querySelector<HTMLElement>('#calendar-grid');
  if (!grid) return;

  const latest = isCampaignOver() ? null : getLatestUnlockedDoor();
  grid.innerHTML = '';

  bundle.schedule
    .filter((slot) => activeFilter === 'ALL' || slot.category === activeFilter)
    .forEach((slot) => {
      const door = doorByDay.get(slot.day);
      const dp = state.days[slot.day];
      const stars = getDayStars(dp);
      const pts = getDayPoints(dp);
      const isSolved = stars === 2;
      const isToday = Boolean(door && latest && door.day === latest.day && !isSolved);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `door ${!door ? 'locked' : isSolved ? 'solved' : isToday ? 'today' : ''}`;
      btn.disabled = !door;

      const statusIcons = !door
        ? LOCK_ICON
        : `<span class="star-pair">${stars >= 1 ? STAR_FILLED : STAR_EMPTY}${stars >= 2 ? STAR_FILLED : STAR_EMPTY}</span>`;

      const title = door ? escapeHtml(door.title) : `Unlocks Dec ${String(slot.day).padStart(2, '0')}`;
      const authorLine = door
        ? `<div class="door-author">${escapeHtml(door.author)}${pts > 0 ? ` · ${pts} pts` : ''}</div>`
        : '';

      btn.setAttribute(
        'aria-label',
        door
          ? `Door ${slot.day}: ${door.title}, ${stars} of 2 stars`
          : `Door ${slot.day}, locked until December ${slot.day}, 2026`,
      );

      btn.innerHTML = `
        <div class="door-top">
          <span class="door-num">${String(slot.day).padStart(2, '0')}</span>
          ${statusIcons}
        </div>
        <div class="door-body">
          <div class="door-title">${title}</div>
          ${authorLine}
        </div>
        <div class="door-foot">
          <span class="cat-dot ${CAT_CLASS[slot.category]}"><i></i>${escapeHtml(slot.category)}</span>
          <span>Dec ${slot.day}</span>
        </div>
      `;

      if (door) {
        btn.addEventListener('click', () => openDoor(door.day));
      }
      grid.appendChild(btn);
    });
}

function refreshHeaderSections(): void {
  const hero = document.querySelector<HTMLElement>('#hero-grid');
  if (hero) {
    hero.innerHTML = renderSpotlight() + renderTelemetry();
    const featBtn = hero.querySelector<HTMLButtonElement>('#open-featured');
    featBtn?.addEventListener('click', () => {
      const day = Number(featBtn.dataset.day);
      if (!Number.isNaN(day)) openDoor(day);
    });
    bindCopyButton(hero.querySelector<HTMLButtonElement>('#copy-campaign'), buildCampaignShareString());
  }
  renderCalendar();
}

function renderBlockInteraction(
  container: HTMLElement,
  block: PuzzleBlockBase,
  progress: PartProgress,
  onAttempt: (answer: string) => Promise<void>,
): void {
  if (block.type === 'spot-the-line') {
    const frame = document.createElement('div');
    frame.className = 'code-frame';
    frame.innerHTML = `
      <div class="code-bar">
        <span>${escapeHtml(block.filename)}</span>
        <span>${escapeHtml(block.language)}</span>
      </div>
      <div class="code-scroll"><div class="code-lines"></div></div>
    `;
    const list = frame.querySelector<HTMLDivElement>('.code-lines')!;
    block.lines.forEach((line, idx) => {
      const lineNum = String(idx + 1);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'code-line';
      if (progress.solved && progress.solvedAnswer === lineNum) btn.classList.add('correct');
      else if (progress.wrongAttempts.includes(lineNum)) btn.classList.add('wrong');

      btn.innerHTML = `<span class="ln">${idx + 1}</span><code>${highlightLine(line, block.language)}</code>`;
      btn.addEventListener('click', () => {
        if (!progress.solved) void onAttempt(lineNum);
      });
      list.appendChild(btn);
    });
    container.appendChild(frame);
    return;
  }

  if (block.type === 'signal-or-noise') {
    const alert = document.createElement('div');
    alert.className = 'alert-card';
    alert.innerHTML = `
      <div class="alert-head">
        <span>${escapeHtml(block.alert.cve)}</span>
        <span class="alert-sev">${escapeHtml(block.alert.severity)}</span>
        <span>${escapeHtml(block.alert.package)}</span>
      </div>
      <div>${richText(block.alert.summary)}</div>
      <div class="alert-ctx"><strong>Context:</strong> ${richText(block.alert.context)}</div>
    `;
    container.appendChild(alert);

    const choices = document.createElement('div');
    choices.className = 'choices';
    block.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice';
      const norm = normalizeAnswer(opt.id);
      if (progress.solved && progress.solvedAnswer === norm) btn.classList.add('correct');
      else if (progress.wrongAttempts.includes(norm)) btn.classList.add('wrong');
      btn.innerHTML = `<span class="choice-key">${optionLetter(idx)}</span>${richText(opt.label)}`;
      btn.addEventListener('click', () => {
        if (!progress.solved) void onAttempt(opt.id);
      });
      choices.appendChild(btn);
    });
    container.appendChild(choices);
    return;
  }

  if (block.type === 'pick-the-fix') {
    const choices = document.createElement('div');
    choices.className = 'choices';
    block.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice';
      const norm = normalizeAnswer(opt.id);
      if (progress.solved && progress.solvedAnswer === norm) btn.classList.add('correct');
      else if (progress.wrongAttempts.includes(norm)) btn.classList.add('wrong');
      btn.innerHTML = `
        <span class="choice-label"><span class="choice-key">${optionLetter(idx)}</span>${opt.label ? richText(opt.label) : ''}</span>
        <pre class="choice-code">${highlightDiffCode(opt.code)}</pre>
      `;
      btn.addEventListener('click', () => {
        if (!progress.solved) void onAttempt(opt.id);
      });
      choices.appendChild(btn);
    });
    container.appendChild(choices);
    return;
  }

  // forensics
  const frame = document.createElement('div');
  frame.className = 'code-frame';
  frame.innerHTML = `
    <div class="code-bar">
      <span>${escapeHtml(block.artifactTitle)}</span>
      <span>Artifact</span>
    </div>
    <pre class="artifact-code" style="margin:0; padding:0.85rem 0.9rem; font-family:var(--font-mono); font-size:0.82rem; white-space:pre; overflow-x:auto;">${escapeHtml(block.artifact)}</pre>
  `;
  container.appendChild(frame);

  const form = document.createElement('form');
  form.className = 'forensics-form';
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'forensics-input';
  input.placeholder = block.placeholder;
  input.disabled = progress.solved;
  if (progress.solved && progress.solvedAnswer) {
    input.value = progress.solvedAnswer;
  }

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'btn-primary';
  submit.textContent = progress.solved ? 'Solved ✓' : 'Submit';
  submit.disabled = progress.solved;

  form.appendChild(input);
  form.appendChild(submit);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = input.value.trim();
    if (!progress.solved && val.length > 0) {
      void onAttempt(val);
    }
  });
  container.appendChild(form);
}

async function renderDoorSheet(door: CompiledDoor): Promise<void> {
  const sheet = document.querySelector<HTMLDivElement>('#sheet-content');
  if (!sheet) return;

  const dp = getDayProgress(state, door.day);
  const dayStr = String(door.day).padStart(2, '0');

  let decryptedPart2: DecryptedPart2Payload | null = null;
  let decryptedDebrief: DebriefPayload | null = null;

  if (dp.part1.solved && dp.part1.solvedAnswer) {
    try {
      const keyBytes = await resolveAnswerKey(door.part1, dp.part1.solvedAnswer);
      if (!keyBytes) throw new Error('stale answer');
      decryptedPart2 = await decryptPayload<DecryptedPart2Payload>(door.part1.encryptedPart2, keyBytes);
    } catch {
      dp.part1.solved = false;
    }
  }

  if (decryptedPart2 && dp.part2.solved && dp.part2.solvedAnswer) {
    try {
      const keyBytes = await resolveAnswerKey(decryptedPart2.part2, dp.part2.solvedAnswer);
      if (!keyBytes) throw new Error('stale answer');
      decryptedDebrief = await decryptPayload<DebriefPayload>(
        decryptedPart2.part2.encryptedDebrief,
        keyBytes,
      );
    } catch {
      dp.part2.solved = false;
    }
  }

  const p1Avail = calcAvailablePoints(dp.part1);
  const p2Avail = calcAvailablePoints(dp.part2);
  const doorPts = getDayPoints(dp);

  const isPractice = door.day === 0;
  const doorLabel = isPractice ? 'WARM-UP (DAY 00)' : `DOOR ${dayStr}`;
  const scoreLabel = isPractice ? 'Practice Score (unscored)' : 'Door Score';

  sheet.innerHTML = `
    <div class="sheet-head">
      <div class="sheet-kicker">
        <span>${doorLabel}</span>
        <span>/</span>
        <span>${escapeHtml(door.category.toUpperCase())}</span>
        <span>/</span>
        <span>BY ${escapeHtml(door.author.toUpperCase())}</span>
      </div>
      <button class="btn-control" id="close-sheet" type="button">Esc · Close</button>
    </div>

    <div class="sheet-title">
      <h2 id="sheet-heading">${escapeHtml(door.title)}</h2>
      <p>${richText(door.briefing)}</p>
    </div>

    <div class="score-banner">
      <span>Scoring: <strong>100 pts</strong>/part · -25/miss · -15/hint (min 25)</span>
      <span>${scoreLabel}: <strong>${doorPts} / 200 pts</strong></span>
    </div>

    <section class="step-card ${dp.part1.solved ? 'solved' : ''}" id="part1-slot"></section>
    <div id="part2-slot"></div>
    <div id="debrief-slot"></div>
  `;

  sheet.querySelector<HTMLButtonElement>('#close-sheet')?.addEventListener('click', closeSheet);

  // Render Part 1
  const p1Slot = sheet.querySelector<HTMLElement>('#part1-slot')!;
  p1Slot.innerHTML = `
    <div class="step-head">
      <h3>Part 1 <span class="step-badge">${BLOCK_BADGE[door.part1.type]}</span></h3>
      <div style="display:flex; align-items:center; gap:0.6rem;">
        <span class="pts-pill ${!dp.part1.solved && p1Avail < 100 ? 'reduced' : ''}">
          ${dp.part1.solved ? `+${dp.part1.earned} pts earned` : `${p1Avail} pts available`}
        </span>
        ${
          door.part1.hint
            ? `<button class="btn-control" id="p1-hint-btn" type="button" style="padding:0.28rem 0.65rem; font-size:0.74rem;" ${dp.part1.hintUsed || dp.part1.solved ? 'disabled' : ''}>
                ${dp.part1.hintUsed ? 'Hint shown' : 'Hint (-15)'}
               </button>`
            : ''
        }
      </div>
    </div>
    <div style="font-size:0.9rem; color:var(--text-secondary);">${richText(door.part1.prompt)}</div>
    <div id="p1-body"></div>
    ${
      door.part1.hint
        ? `<div class="hint-box ${dp.part1.hintUsed ? '' : 'hidden'}" id="p1-hint-box">${richText(door.part1.hint)}</div>`
        : ''
    }
    <div class="feedback ${dp.part1.solved ? 'ok' : ''}" id="p1-fb">
      ${dp.part1.solved && decryptedPart2 ? richText(`Correct (+${dp.part1.earned} pts) — ${decryptedPart2.part1SuccessNote}`) : ''}
    </div>
  `;

  p1Slot.querySelector<HTMLButtonElement>('#p1-hint-btn')?.addEventListener('click', () => {
    if (!dp.part1.hintUsed && !dp.part1.solved) {
      dp.part1.hintUsed = true;
      saveState(state);
      void renderDoorSheet(door);
    }
  });

  renderBlockInteraction(p1Slot.querySelector('#p1-body')!, door.part1, dp.part1, async (rawAns) => {
    const norm = normalizeAnswer(rawAns);
    const keyBytes = await resolveAnswerKey(door.part1, rawAns).catch(() => null);
    if (keyBytes) {
      dp.part1.earned = calcAvailablePoints(dp.part1);
      dp.part1.solved = true;
      dp.part1.solvedAnswer = norm;
      saveState(state);
      refreshHeaderSections();
      await renderDoorSheet(door);
    } else {
      const isNewMiss = !dp.part1.wrongAttempts.includes(norm);
      if (isNewMiss) {
        dp.part1.wrongAttempts.push(norm);
        saveState(state);
      }
      await renderDoorSheet(door);
      const fb = document.querySelector<HTMLElement>('#p1-fb');
      if (fb) {
        fb.className = 'feedback err';
        fb.textContent = isNewMiss
          ? 'Not quite (-25 pts). Review the security boundary carefully and try again.'
          : 'Already tried that option — try a different answer.';
      }
    }
  });

  // Render Part 2 (strictly hidden until Part 1 solved)
  const p2Container = sheet.querySelector<HTMLElement>('#part2-slot')!;
  if (!decryptedPart2) {
    p2Container.innerHTML = `
      <div class="part2-locked-banner">
        <span>Part 2 is encrypted &amp; hidden until you solve Part 1</span>
        <span>+100 pts</span>
      </div>
    `;
    return;
  }

  const part2: CompiledPart2 = decryptedPart2.part2;
  const p2Card = document.createElement('section');
  p2Card.className = `step-card ${dp.part2.solved ? 'solved' : ''}`;
  p2Card.innerHTML = `
    <div class="step-head">
      <h3>Part 2 <span class="step-badge">${BLOCK_BADGE[part2.type]}</span></h3>
      <div style="display:flex; align-items:center; gap:0.6rem;">
        <span class="pts-pill ${!dp.part2.solved && p2Avail < 100 ? 'reduced' : ''}">
          ${dp.part2.solved ? `+${dp.part2.earned} pts earned` : `${p2Avail} pts available`}
        </span>
        ${
          part2.hint
            ? `<button class="btn-control" id="p2-hint-btn" type="button" style="padding:0.28rem 0.65rem; font-size:0.74rem;" ${dp.part2.hintUsed || dp.part2.solved ? 'disabled' : ''}>
                ${dp.part2.hintUsed ? 'Hint shown' : 'Hint (-15)'}
               </button>`
            : ''
        }
      </div>
    </div>
    <div style="font-size:0.9rem; color:var(--text-secondary);">${richText(part2.prompt)}</div>
    <div id="p2-body"></div>
    ${
      part2.hint
        ? `<div class="hint-box ${dp.part2.hintUsed ? '' : 'hidden'}" id="p2-hint-box">${richText(part2.hint)}</div>`
        : ''
    }
    <div class="feedback ${dp.part2.solved ? 'ok' : ''}" id="p2-fb">
      ${dp.part2.solved && decryptedDebrief ? richText(`Correct (+${dp.part2.earned} pts) — ${decryptedDebrief.part2SuccessNote}`) : ''}
    </div>
  `;
  p2Container.appendChild(p2Card);

  p2Card.querySelector<HTMLButtonElement>('#p2-hint-btn')?.addEventListener('click', () => {
    if (!dp.part2.hintUsed && !dp.part2.solved) {
      dp.part2.hintUsed = true;
      saveState(state);
      void renderDoorSheet(door);
    }
  });

  renderBlockInteraction(p2Card.querySelector('#p2-body')!, part2, dp.part2, async (rawAns) => {
    const norm = normalizeAnswer(rawAns);
    const keyBytes = await resolveAnswerKey(part2, rawAns).catch(() => null);
    if (keyBytes) {
      dp.part2.earned = calcAvailablePoints(dp.part2);
      dp.part2.solved = true;
      dp.part2.solvedAnswer = norm;
      saveState(state);
      refreshHeaderSections();
      await renderDoorSheet(door);
    } else {
      const isNewMiss = !dp.part2.wrongAttempts.includes(norm);
      if (isNewMiss) {
        dp.part2.wrongAttempts.push(norm);
        saveState(state);
      }
      await renderDoorSheet(door);
      const fb = document.querySelector<HTMLElement>('#p2-fb');
      if (fb) {
        fb.className = 'feedback err';
        fb.textContent = isNewMiss
          ? 'Not quite (-25 pts). Think about which defense actually closes the root cause.'
          : 'Already tried that option — try a different answer.';
      }
    }
  });

  // Render Debrief (only once both parts solved & decrypted)
  if (decryptedDebrief) {
    const debriefSlot = sheet.querySelector<HTMLElement>('#debrief-slot')!;
    const shareStr = buildShareString(door, part2.type);
    const refsHtml = decryptedDebrief.references
      .map(
        (r) =>
          `<a class="btn-control" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.label)} ↗</a>`,
      )
      .join('');

    debriefSlot.innerHTML = `
      <section class="debrief">
        <h3>Door ${dayStr} Complete — 2/2 Stars (${doorPts}/200 pts)</h3>
        <p>${richText(decryptedDebrief.summary)}</p>
        <div class="refs">${refsHtml}</div>
        <div class="share-bar">
          <span id="share-text">${escapeHtml(shareStr)}</span>
          <button class="btn-primary" id="copy-btn" type="button" style="padding:0.42rem 0.85rem; font-size:0.78rem;">Copy Result</button>
        </div>
        ${
          isCampaignComplete()
            ? '<button class="btn-control campaign-link" id="campaign-btn" type="button">All 24 doors solved! See your final result →</button>'
            : ''
        }
      </section>
    `;

    bindCopyButton(debriefSlot.querySelector<HTMLButtonElement>('#copy-btn'), shareStr);
    debriefSlot.querySelector<HTMLButtonElement>('#campaign-btn')?.addEventListener('click', () => {
      closeSheet();
      document.querySelector('#hero-grid')?.scrollIntoView();
      document.querySelector<HTMLButtonElement>('#copy-campaign')?.focus({ preventScroll: true });
    });
  }
}

/** Rebuild the page key from the player's own saved answers. Returns the doors that no longer verify, if any. */
async function loadLearnedPage(): Promise<{ page: LearnedPayload } | { staleDays: number[] }> {
  const keys = await Promise.all(
    bundle.doors.map(async (door) => {
      const dp = state.days[door.day];
      if (!dp?.part1.solvedAnswer || !dp.part2.solvedAnswer) return null;
      try {
        const key1 = await resolveAnswerKey(door.part1, dp.part1.solvedAnswer);
        if (!key1) return null;
        const { part2 } = await decryptPayload<DecryptedPart2Payload>(door.part1.encryptedPart2, key1);
        return await resolveAnswerKey(part2, dp.part2.solvedAnswer);
      } catch {
        return null;
      }
    }),
  );
  const staleDays = bundle.doors.filter((_, i) => !keys[i]).map((door) => door.day);
  if (staleDays.length > 0) return { staleDays };
  const key = await deriveLearnedKey(keys as ArrayBuffer[]);
  return { page: await decryptPayload<LearnedPayload>(bundle.learnedPage!, key) };
}

async function renderLearnedSheet(): Promise<void> {
  const sheet = document.querySelector<HTMLDivElement>('#sheet-content');
  if (!sheet) return;

  let title = 'What we learned';
  let body: string;
  if (!isCampaignComplete()) {
    const { completedDoors } = getTotals(state);
    const next = bundle.doors.find((door) => getDayStars(state.days[door.day]) < 2)!;
    const dayStr = String(next.day).padStart(2, '0');
    body = `
      <p>This page talks about the answers, so it stays sealed until you solve all 24 doors. You have solved ${completedDoors} so far.</p>
      <p><a class="btn-control" href="#/day/${dayStr}">Go to Door ${dayStr} →</a></p>
    `;
  } else {
    try {
      const result = await loadLearnedPage();
      if ('page' in result) {
        title = result.page.title;
        body = result.page.html; // our own build output, authenticated by AES-GCM
      } else {
        const links = result.staleDays
          .map((day) => String(day).padStart(2, '0'))
          .map((dayStr) => `<a class="btn-control" href="#/day/${dayStr}">Door ${dayStr} →</a>`)
          .join('');
        body = `
          <p>Your saved answers for these doors no longer match, probably because the door was corrected after you solved it. Solve them again to open this page:</p>
          <div class="refs">${links}</div>
        `;
      }
    } catch {
      body = '<p>This page could not be opened. Reload and try again.</p>';
    }
  }
  if (!learnedOpen) return; // closed or navigated away while decrypting

  sheet.innerHTML = `
    <div class="sheet-head">
      <div class="sheet-kicker"><span>BONUS</span><span>/</span><span>ALL 24 DOORS</span></div>
      <button class="btn-control" id="close-sheet" type="button">Esc · Close</button>
    </div>
    <div class="sheet-title"><h2 id="sheet-heading">${escapeHtml(title)}</h2></div>
    <div class="learned">${body}</div>
  `;
  sheet.scrollTop = 0;
  sheet.querySelector<HTMLButtonElement>('#close-sheet')?.addEventListener('click', closeSheet);
}

function openLearned(): void {
  openDoorDay = null;
  learnedOpen = true;
  document.querySelector<HTMLDivElement>('#overlay')?.classList.remove('hidden');
  document.body.classList.add('sheet-open');
  void renderLearnedSheet();
}

function openDoor(day: number, updateHash = true): void {
  const door = doorByDay.get(day);
  if (!door) return;
  openDoorDay = day;
  if (learnedOpen) {
    learnedOpen = false;
    document.querySelector<HTMLDivElement>('#sheet-content')!.scrollTop = 0;
  }
  if (updateHash) {
    const targetHash = `#/day/${String(day).padStart(2, '0')}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }
  const overlay = document.querySelector<HTMLDivElement>('#overlay');
  overlay?.classList.remove('hidden');
  document.body.classList.add('sheet-open');
  void renderDoorSheet(door);
}

function closeSheet(): void {
  openDoorDay = null;
  learnedOpen = false;
  document.querySelector<HTMLDivElement>('#overlay')?.classList.add('hidden');
  document.body.classList.remove('sheet-open');
  if (/^#\/(day\/|learned$)/.test(window.location.hash)) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}

function handleHashRoute(): void {
  if (window.location.hash === '#/learned' && bundle.learnedPage) {
    openLearned();
    return;
  }
  const match = window.location.hash.match(/^#\/day\/(\d{1,2})$/);
  if (match) {
    const day = Number(match[1]);
    if (doorByDay.has(day)) {
      openDoor(day, false);
      return;
    }
  }
  if (openDoorDay !== null || learnedOpen) {
    closeSheet();
  }
}

function initApp(): void {
  const app = document.querySelector<HTMLDivElement>('#app');
  if (!app) return;

  applyTheme(themeMode);
  applySnow(snowOn);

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

      <details class="about-box" id="about-box" ${localStorage.getItem(ABOUT_KEY) === 'closed' ? '' : 'open'}>
        <summary class="about-summary">About Advent of CVE<span class="about-extra">&nbsp;· how it works</span></summary>
        <div class="about-body">
        <div class="about-col">
          <h2>What is Advent of CVE?</h2>
          <p>
            An Advent-of-Code-style security calendar for the openSUSE &amp; SUSE community.
            All 24 doors from December 2026 are open: play anytime, in any order. Each door takes ~3–5 minutes with two parts (<strong>200 pts / 2 ★</strong>) covering real, publicly patched vulnerabilities across Linux, Cloud-Native, AI infrastructure, and <em>Signal vs. Noise</em> triage.
          </p>
        </div>
        <div class="about-col">
          <h2>100% Static · Honor System</h2>
          <p>
            There is no login, no backend, and no public leaderboard. Your stars and points are saved locally in this browser — play to learn, avoid blind guessing (<strong>-25 pts/miss</strong>), and paste your spoiler-free result card into Slack or chat to compare with teammates.
          </p>
        </div>
        </div>
      </details>

      <section class="hero-grid" id="hero-grid" aria-label="Featured challenge and progress"></section>

      <div class="toolbar">
        <div style="display:flex; align-items:center; gap:0.75rem; flex-wrap:wrap;">
          <span class="section-heading">December 2026 Calendar</span>
          ${
            bundle.practiceDoor
              ? `<button class="btn-control" id="open-warmup-btn" type="button" style="padding:0.28rem 0.65rem; font-size:0.74rem;">Warm-Up (Day 00)</button>`
              : ''
          }
        </div>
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
        <span>
          Built for
          <a
            href="https://hackweek.opensuse.org/26/projects/advent-of-cve"
            target="_blank"
            rel="noopener noreferrer"
          >
            openSUSE Hack Week 2026
          </a>
          · AI: Gemini 4 Neon &amp; Carbon, Claude Opus 5.5
          <span class="footer-love">
            Made with <span role="img" aria-label="love">❤️</span> from Spain ·
            <a href="https://eduardominguez.es" target="_blank" rel="noopener">eduardominguez.es</a>
          </span>
        </span>
        <div class="footer-actions">
          <button class="link-btn" id="export-btn" type="button">Export Progress</button>
          <span>·</span>
          <button class="link-btn" id="import-btn" type="button">Import Progress</button>
          <span>·</span>
          <a
            href="https://github.com/e-minguez/advent-of-cve"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          <span>·</span>
          <a
            href="https://librecounter.org/referer/show"
            target="_blank"
            rel="noopener"
            class="counter-link"
            title="Public visitor counter via LibreCounter"
          >
            <img
              src="https://librecounter.org/oldStyle.svg"
              referrerpolicy="unsafe-url"
              alt="LibreCounter visitor count"
              height="20"
            />
          </a>
        </div>
      </footer>
    </main>

    <div class="overlay hidden" id="overlay" role="dialog" aria-modal="true" aria-labelledby="sheet-heading">
      <div class="sheet" id="sheet-content"></div>
    </div>
  `;

  // Warm-up button in toolbar
  document.querySelector<HTMLButtonElement>('#open-warmup-btn')?.addEventListener('click', () => {
    openDoor(0);
  });

  // Filters
  document.querySelectorAll<HTMLButtonElement>('.filter-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll<HTMLButtonElement>('.filter-tab').forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      activeFilter = (tab.dataset.cat as FilterCategory) || 'ALL';
      renderCalendar();
    });
  });

  // Theme toggle
  document.querySelector<HTMLButtonElement>('#theme-btn')?.addEventListener('click', () => {
    const nextIdx = (THEME_MODES.indexOf(themeMode) + 1) % THEME_MODES.length;
    themeMode = THEME_MODES[nextIdx];
    applyTheme(themeMode);
    const label = document.querySelector<HTMLSpanElement>('#theme-label');
    if (label) label.textContent = THEME_LABELS[themeMode];
  });

  // About box: remember collapsed/expanded
  document.querySelector<HTMLDetailsElement>('#about-box')?.addEventListener('toggle', (e) => {
    localStorage.setItem(ABOUT_KEY, (e.currentTarget as HTMLDetailsElement).open ? 'open' : 'closed');
  });

  // Snow toggle
  document.querySelector<HTMLButtonElement>('#snow-btn')?.addEventListener('click', (e) => {
    snowOn = !snowOn;
    applySnow(snowOn);
    (e.currentTarget as HTMLButtonElement).setAttribute('aria-pressed', String(snowOn));
    const label = document.querySelector<HTMLSpanElement>('#snow-label');
    if (label) label.textContent = `Snow: ${snowOn ? 'ON' : 'OFF'}`;
  });

  // Export / Import progress
  document.querySelector<HTMLButtonElement>('#export-btn')?.addEventListener('click', () => {
    const code = exportProgress(state);
    void navigator.clipboard?.writeText(code);
    window.prompt('Copy your progress code (also copied to clipboard):', code);
  });

  document.querySelector<HTMLButtonElement>('#import-btn')?.addEventListener('click', () => {
    const code = window.prompt('Paste your exported progress code:');
    if (!code) return;
    const restored = importProgress(code);
    if (restored) {
      state = restored;
      refreshHeaderSections();
      window.alert('Progress imported successfully!');
    } else {
      window.alert('Invalid progress code.');
    }
  });

  // Overlay backdrop + Esc
  const overlay = document.querySelector<HTMLDivElement>('#overlay');
  overlay?.addEventListener('click', (e) => {
    if (e.target === overlay) closeSheet();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (openDoorDay !== null || learnedOpen)) closeSheet();
  });
  window.addEventListener('hashchange', handleHashRoute);

  refreshHeaderSections();
  handleHashRoute();
}

initApp();
