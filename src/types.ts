export type ThemeMode = 'auto' | 'dark' | 'light';
export type Category = 'Linux' | 'Cloud-Native' | 'AI Stack' | 'Triage';
export type FilterCategory = 'ALL' | Category;
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type BlockType = 'spot-the-line' | 'signal-or-noise' | 'pick-the-fix' | 'forensics';

export interface EncryptedBlob {
  iv: string;
  ct: string;
}

export interface AltAnswerKey {
  verifyHash: string;
  /** Primary answer key (hex), AES-GCM encrypted under this alternate answer's key */
  wrapped: EncryptedBlob;
}

export interface SpotTheLineBase {
  type: 'spot-the-line';
  prompt: string;
  hint: string | null;
  filename: string;
  language: string;
  lines: string[];
}

export interface SignalOrNoiseBase {
  type: 'signal-or-noise';
  prompt: string;
  hint: string | null;
  alert: {
    cve: string;
    severity: string;
    package: string;
    summary: string;
    context: string;
  };
  options: Array<{ id: string; label: string }>;
}

export interface PickTheFixBase {
  type: 'pick-the-fix';
  prompt: string;
  hint: string | null;
  options: Array<{ id: string; label: string | null; code: string }>;
}

export interface ForensicsBase {
  type: 'forensics';
  prompt: string;
  hint: string | null;
  artifactTitle: string;
  artifact: string;
  placeholder: string;
}

export type PuzzleBlockBase =
  | SpotTheLineBase
  | SignalOrNoiseBase
  | PickTheFixBase
  | ForensicsBase;

export type CompiledPart1 = PuzzleBlockBase & {
  salt: string;
  verifyHash: string;
  altKeys?: AltAnswerKey[];
  encryptedPart2: EncryptedBlob;
};

export type CompiledPart2 = PuzzleBlockBase & {
  salt: string;
  verifyHash: string;
  altKeys?: AltAnswerKey[];
  encryptedDebrief: EncryptedBlob;
};

export interface DecryptedPart2Payload {
  part1SuccessNote: string;
  part2: CompiledPart2;
}

export interface DebriefPayload {
  summary: string;
  part2SuccessNote: string;
  references: Array<{ label: string; url: string }>;
}

export interface CompiledDoor {
  day: number;
  title: string;
  category: Category;
  difficulty: Difficulty;
  author: string;
  cve: string | null;
  cwe: string | null;
  briefing: string;
  part1: CompiledPart1;
}

export interface ScheduleSlot {
  day: number;
  category: Category;
  unlocked: boolean;
}

export interface CompiledBundle {
  generatedAt: string;
  previewMode: boolean;
  maxUnlockedDay: number;
  practiceDoor: CompiledDoor | null;
  schedule: ScheduleSlot[];
  doors: CompiledDoor[];
  learnedPage: EncryptedBlob | null;
}

export interface LearnedPayload {
  title: string;
  html: string;
}

export interface PartProgress {
  solved: boolean;
  earned: number;
  hintUsed: boolean;
  wrongAttempts: string[];
  solvedAnswer?: string;
}

export interface DayProgress {
  part1: PartProgress;
  part2: PartProgress;
}

export interface SavedState {
  version: 1;
  days: Record<number, DayProgress>;
}
