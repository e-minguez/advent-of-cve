import type { DayProgress, PartProgress, SavedState } from './types';

const STATE_KEY = 'advent-of-cve:progress:v1';

export const MAX_PART_POINTS = 100;
export const MISS_PENALTY = 25;
export const HINT_PENALTY = 15;
export const MIN_PART_POINTS = 25;

export function createEmptyPart(): PartProgress {
  return {
    solved: false,
    earned: 0,
    hintUsed: false,
    wrongAttempts: [],
  };
}

export function createEmptyDay(): DayProgress {
  return {
    part1: createEmptyPart(),
    part2: createEmptyPart(),
  };
}

export function calcAvailablePoints(part: PartProgress): number {
  if (part.solved) return part.earned;
  const raw =
    MAX_PART_POINTS -
    part.wrongAttempts.length * MISS_PENALTY -
    (part.hintUsed ? HINT_PENALTY : 0);
  return Math.max(MIN_PART_POINTS, raw);
}

function sanitizePart(raw: unknown): PartProgress {
  const part = createEmptyPart();
  if (!raw || typeof raw !== 'object') return part;
  const src = raw as Record<string, unknown>;
  part.solved = src.solved === true;
  if (typeof src.earned === 'number' && Number.isFinite(src.earned)) {
    part.earned = Math.min(MAX_PART_POINTS, Math.max(0, src.earned));
  }
  part.hintUsed = src.hintUsed === true;
  if (Array.isArray(src.wrongAttempts)) {
    part.wrongAttempts = src.wrongAttempts.filter((a): a is string => typeof a === 'string');
  }
  if (typeof src.solvedAnswer === 'string') part.solvedAnswer = src.solvedAnswer;
  return part;
}

// Progress codes are shared text and points end up in innerHTML, so rebuild
// the state from known fields and types instead of trusting the parsed JSON.
function sanitizeState(raw: unknown): SavedState | null {
  if (!raw || typeof raw !== 'object') return null;
  const { version, days } = raw as { version?: unknown; days?: unknown };
  if (version !== 1 || !days || typeof days !== 'object') return null;
  const state: SavedState = { version: 1, days: {} };
  for (let d = 0; d <= 24; d++) {
    const day = (days as Record<number, unknown>)[d];
    if (!day || typeof day !== 'object') continue;
    const { part1, part2 } = day as { part1?: unknown; part2?: unknown };
    state.days[d] = { part1: sanitizePart(part1), part2: sanitizePart(part2) };
  }
  return state;
}

export function loadState(): SavedState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return { version: 1, days: {} };
    const restored = sanitizeState(JSON.parse(raw));
    if (restored) return restored;
  } catch {
    // Ignore corrupted storage
  }
  return { version: 1, days: {} };
}

export function saveState(state: SavedState): void {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

export function getDayProgress(state: SavedState, day: number): DayProgress {
  if (!state.days[day]) {
    state.days[day] = createEmptyDay();
  }
  return state.days[day];
}

export function getDayStars(progress: DayProgress | undefined): number {
  if (!progress) return 0;
  return (progress.part1.solved ? 1 : 0) + (progress.part2.solved ? 1 : 0);
}

export function getDayPoints(progress: DayProgress | undefined): number {
  if (!progress) return 0;
  return (progress.part1.solved ? progress.part1.earned : 0) +
    (progress.part2.solved ? progress.part2.earned : 0);
}

export function getTotals(state: SavedState): {
  stars: number;
  points: number;
  completedDoors: number;
  streak: number;
} {
  let stars = 0;
  let points = 0;
  let completedDoors = 0;

  for (let d = 1; d <= 24; d++) {
    const dp = state.days[d];
    const s = getDayStars(dp);
    stars += s;
    points += getDayPoints(dp);
    if (s === 2) completedDoors++;
  }

  // Consecutive completed days ending at the highest completed day
  let streak = 0;
  let maxCompleted = 0;
  for (let d = 24; d >= 1; d--) {
    if (getDayStars(state.days[d]) === 2) {
      maxCompleted = d;
      break;
    }
  }
  for (let d = maxCompleted; d >= 1; d--) {
    if (getDayStars(state.days[d]) === 2) {
      streak++;
    } else {
      break;
    }
  }

  return { stars, points, completedDoors, streak };
}

export function exportProgress(state: SavedState): string {
  return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
}

export function importProgress(encoded: string): SavedState | null {
  try {
    const json = decodeURIComponent(escape(atob(encoded.trim())));
    const restored = sanitizeState(JSON.parse(json));
    if (restored) saveState(restored);
    return restored;
  } catch {
    return null;
  }
}
