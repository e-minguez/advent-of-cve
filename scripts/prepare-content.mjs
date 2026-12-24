import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import YAML from 'yaml';
import { ROOT, resolveContentDirs } from './lib/content.mjs';

const OUT_FILE = path.join(ROOT, 'src', 'generated', 'doors.json');

const VALID_CATEGORIES = new Set(['Linux', 'Cloud-Native', 'AI Stack', 'Triage']);
const VALID_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);
const VALID_TYPES = new Set(['spot-the-line', 'signal-or-noise', 'pick-the-fix', 'forensics']);

const DEFAULT_THEME_CYCLE = ['Linux', 'Triage', 'Cloud-Native', 'AI Stack'];

function normalizeAnswer(value) {
  // Keep in sync with src/crypto.ts: trim surrounding whitespace/quotes/backticks,
  // lowercase, collapse inner whitespace.
  return String(value)
    .replace(/^[\s"'`]+|[\s"'`]+$/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

// Derive the primary answer key plus wrapped key slots for accepted alternate answers.
function sealAnswer(answer, altAnswers) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derive = (a) => sha256Buffer(`${salt}:${normalizeAnswer(a)}`);
  const key = derive(answer);
  const verifyHash = sha256Hex(`verify:${key.toString('hex')}`);
  const seen = new Set([normalizeAnswer(answer)]);
  const altKeys = [];
  for (const alt of altAnswers) {
    const norm = normalizeAnswer(alt);
    if (seen.has(norm)) continue;
    seen.add(norm);
    const altKey = derive(alt);
    altKeys.push({
      verifyHash: sha256Hex(`verify:${altKey.toString('hex')}`),
      wrapped: encryptJson({ k: key.toString('hex') }, altKey),
    });
  }
  return { salt, key, verifyHash, altKeys };
}

function sha256Buffer(input) {
  return crypto.createHash('sha256').update(input, 'utf8').digest();
}

function sha256Hex(input) {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

// Deterministic Fisher-Yates shuffle seeded from door/part identity so the order
// is stable across daily rebuilds but never mirrors the YAML authoring order.
function seededShuffle(items, seedText) {
  const out = [...items];
  let counter = 0;
  let pool = [];
  const nextByte = () => {
    if (pool.length === 0) {
      pool = [...crypto.createHash('sha256').update(`${seedText}:${counter++}`).digest()];
    }
    return pool.shift();
  };
  const nextInt = (max) => {
    // rejection sampling on 16-bit values to avoid modulo bias
    const limit = 65536 - (65536 % max);
    for (;;) {
      const v = (nextByte() << 8) | nextByte();
      if (v < limit) return v % max;
    }
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = nextInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function validateOptionLabel(label, where) {
  assert(
    !/^\s*option\s+[A-Z]\b/i.test(label),
    `${where}: option labels must not carry an "Option X" prefix — options are shuffled and lettered at build time`,
  );
}

function encryptJson(payload, keyBuffer) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', keyBuffer, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  // WebCrypto AES-GCM expects ciphertext || tag concatenated
  const combined = Buffer.concat([encrypted, tag]);
  return {
    iv: iv.toString('base64'),
    ct: combined.toString('base64'),
  };
}

function getMaxUnlockedDay() {
  if (process.env.PREVIEW_ALL === '1' || process.env.PREVIEW_ALL === 'true') {
    return 24;
  }
  const now = process.env.OVERRIDE_DATE ? new Date(process.env.OVERRIDE_DATE) : new Date();
  if (Number.isNaN(now.getTime())) {
    throw new Error(`Invalid OVERRIDE_DATE: ${process.env.OVERRIDE_DATE}`);
  }
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1; // 1-12
  const day = now.getUTCDate();

  if (year < 2026 || (year === 2026 && month < 12)) {
    return 0;
  }
  if (year > 2026) {
    return 24;
  }
  return Math.min(24, day);
}

function assert(cond, msg) {
  if (!cond) {
    throw new Error(msg);
  }
}

function validatePart(part, label, file, day) {
  const shuffleSeed = `advent-of-cve:${day}:${label}`;
  assert(part && typeof part === 'object', `${file}: ${label} must be an object`);
  assert(VALID_TYPES.has(part.type), `${file}: ${label}.type must be one of ${[...VALID_TYPES].join(', ')}`);
  assert(typeof part.prompt === 'string' && part.prompt.trim().length > 0, `${file}: ${label}.prompt is required`);

  if (part.type === 'spot-the-line') {
    assert(typeof part.filename === 'string' && part.filename.length > 0, `${file}: ${label}.filename is required`);
    assert(typeof part.language === 'string' && part.language.length > 0, `${file}: ${label}.language is required`);
    assert(typeof part.code === 'string' && part.code.trim().length > 0, `${file}: ${label}.code is required`);
    const lines = part.code.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
    assert(
      Number.isInteger(part.correctLine) && part.correctLine >= 1 && part.correctLine <= lines.length,
      `${file}: ${label}.correctLine must be between 1 and ${lines.length}`,
    );
    return {
      answer: String(part.correctLine),
      publicData: {
        type: 'spot-the-line',
        prompt: part.prompt,
        hint: part.hint ?? null,
        filename: part.filename,
        language: part.language,
        lines,
      },
    };
  }

  if (part.type === 'signal-or-noise') {
    assert(part.alert && typeof part.alert === 'object', `${file}: ${label}.alert is required`);
    assert(typeof part.alert.cve === 'string', `${file}: ${label}.alert.cve is required`);
    assert(typeof part.alert.severity === 'string', `${file}: ${label}.alert.severity is required`);
    assert(typeof part.alert.package === 'string', `${file}: ${label}.alert.package is required`);
    assert(typeof part.alert.summary === 'string', `${file}: ${label}.alert.summary is required`);
    assert(typeof part.alert.context === 'string', `${file}: ${label}.alert.context is required`);
    assert(Array.isArray(part.options) && part.options.length >= 2, `${file}: ${label}.options needs >= 2 items`);
    const ids = new Set();
    for (const opt of part.options) {
      assert(typeof opt.id === 'string' && opt.id.length > 0, `${file}: ${label}.options[].id is required`);
      assert(typeof opt.label === 'string' && opt.label.length > 0, `${file}: ${label}.options[].label is required`);
      validateOptionLabel(opt.label, `${file}: ${label}.options[${opt.id}]`);
      assert(!ids.has(opt.id), `${file}: ${label}.options has duplicate id "${opt.id}"`);
      ids.add(opt.id);
    }
    assert(ids.has(part.correctOption), `${file}: ${label}.correctOption must match an option id`);
    return {
      answer: part.correctOption,
      publicData: {
        type: 'signal-or-noise',
        prompt: part.prompt,
        hint: part.hint ?? null,
        alert: {
          cve: part.alert.cve,
          severity: part.alert.severity,
          package: part.alert.package,
          summary: part.alert.summary,
          context: part.alert.context,
        },
        options: seededShuffle(part.options, shuffleSeed).map((o) => ({ id: o.id, label: o.label })),
      },
    };
  }

  if (part.type === 'pick-the-fix') {
    assert(Array.isArray(part.options) && part.options.length >= 2, `${file}: ${label}.options needs >= 2 items`);
    const ids = new Set();
    for (const opt of part.options) {
      assert(typeof opt.id === 'string' && opt.id.length > 0, `${file}: ${label}.options[].id is required`);
      assert(typeof opt.code === 'string' && opt.code.length > 0, `${file}: ${label}.options[].code is required`);
      if (opt.label != null) validateOptionLabel(String(opt.label), `${file}: ${label}.options[${opt.id}]`);
      assert(!ids.has(opt.id), `${file}: ${label}.options has duplicate id "${opt.id}"`);
      ids.add(opt.id);
    }
    assert(ids.has(part.correctOption), `${file}: ${label}.correctOption must match an option id`);
    return {
      answer: part.correctOption,
      publicData: {
        type: 'pick-the-fix',
        prompt: part.prompt,
        hint: part.hint ?? null,
        options: seededShuffle(part.options, shuffleSeed).map((o) => ({
          id: o.id,
          label: o.label ?? null,
          code: o.code.replace(/\r\n/g, '\n').replace(/\n$/, ''),
        })),
      },
    };
  }

  // forensics
  assert(typeof part.artifactTitle === 'string' && part.artifactTitle.length > 0, `${file}: ${label}.artifactTitle is required`);
  assert(typeof part.artifact === 'string' && part.artifact.length > 0, `${file}: ${label}.artifact is required`);
  assert(typeof part.answer === 'string' && part.answer.trim().length > 0, `${file}: ${label}.answer is required`);
  const altAnswers = part.acceptedAnswers ?? [];
  assert(
    Array.isArray(altAnswers) && altAnswers.every((a) => typeof a === 'string' && a.trim().length > 0),
    `${file}: ${label}.acceptedAnswers must be a list of non-empty strings`,
  );
  return {
    answer: part.answer,
    altAnswers,
    publicData: {
      type: 'forensics',
      prompt: part.prompt,
      hint: part.hint ?? null,
      artifactTitle: part.artifactTitle,
      artifact: part.artifact.replace(/\r\n/g, '\n').replace(/\n$/, ''),
      placeholder: part.placeholder ?? 'Enter answer...',
    },
  };
}

// Part 2 keys, kept out of the compiled doors so they never reach the bundle
const part2KeyByDay = new Map();

const cveLink = (id) => `[${id}](https://nvd.nist.gov/vuln/detail/${id})`;
const cweLink = (id) => `[${id}](https://cwe.mitre.org/data/definitions/${id.replace('CWE-', '')}.html)`;

/** Fill {cve:N}, {cwe:N} and {references} from the door YAML so IDs are never typed by hand. */
function expandReferences(md, doors) {
  const table = [
    '| Door | CVE | CWE |',
    '| :--- | :--- | :--- |',
    ...doors.map((d) => {
      const dayStr = String(d.day).padStart(2, '0');
      const title = d.title.replaceAll('|', '\\|');
      const door = `[Day ${dayStr}](https://adventofcve.com/#/day/${dayStr}) ${title}`;
      return `| ${door} | ${d.cve ? cveLink(d.cve) : 'None listed'} | ${d.cwe ? cweLink(d.cwe) : 'None listed'} |`;
    }),
  ].join('\n');
  return md
    .replace(/\{(cve|cwe):(\d+)\}/g, (token, kind, day) => {
      const id = doors.find((d) => d.day === Number(day))?.[kind];
      assert(id, `what-we-learned.md: ${token} has no matching ${kind} in the door YAML`);
      return kind === 'cve' ? cveLink(id) : cweLink(id);
    })
    .replace('{references}', () => table);
}

/** Bonus page for players who solved everything: sealed with a key derived from all 24 Part 2 keys. */
function sealLearnedPage(contentDirs, doors) {
  const file = contentDirs
    .map((dir) => path.join(path.dirname(dir), 'what-we-learned.md'))
    .find((candidate) => fs.existsSync(candidate));
  if (!file) return null;

  const md = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const match = md.match(/^# (.+)\n([\s\S]+)$/);
  assert(match, 'what-we-learned.md: must start with a "# Title" line followed by the text');
  const html = marked
    .parse(expandReferences(match[2], doors), { async: false })
    .replaceAll('href="https://adventofcve.com/#/', 'href="#/')
    .replaceAll('<a href="https://', '<a target="_blank" rel="noopener noreferrer" href="https://')
    .replaceAll('<table>', '<div class="table-scroll"><table>')
    .replaceAll('</table>', '</table></div>');

  // Keep the derivation in sync with loadLearnedPage() in src/main.ts
  const keys = Array.from({ length: 24 }, (_, i) => part2KeyByDay.get(i + 1).toString('hex'));
  return encryptJson({ title: match[1].trim(), html }, sha256Buffer(`learned:${keys.join(':')}`));
}

function validateAndCompileDoor(raw, file) {
  assert(raw && typeof raw === 'object', `${file}: YAML root must be an object`);
  assert(Number.isInteger(raw.day) && raw.day >= 0 && raw.day <= 24, `${file}: day must be integer 0..24`);
  assert(typeof raw.title === 'string' && raw.title.trim().length > 0, `${file}: title is required`);
  assert(VALID_CATEGORIES.has(raw.category), `${file}: category must be one of ${[...VALID_CATEGORIES].join(', ')}`);
  assert(VALID_DIFFICULTIES.has(raw.difficulty), `${file}: difficulty must be one of ${[...VALID_DIFFICULTIES].join(', ')}`);
  assert(typeof raw.author === 'string' && raw.author.trim().length > 0, `${file}: author is required`);
  assert(typeof raw.briefing === 'string' && raw.briefing.trim().length > 0, `${file}: briefing is required`);

  const p1 = validatePart(raw.part1, 'part1', file, raw.day);
  const p2 = validatePart(raw.part2, 'part2', file, raw.day);

  assert(raw.debrief && typeof raw.debrief === 'object', `${file}: debrief is required`);
  assert(typeof raw.debrief.summary === 'string' && raw.debrief.summary.trim().length > 0, `${file}: debrief.summary is required`);
  assert(Array.isArray(raw.debrief.references) && raw.debrief.references.length >= 1, `${file}: debrief.references needs >= 1 link`);
  for (const ref of raw.debrief.references) {
    assert(typeof ref.label === 'string' && ref.label.length > 0, `${file}: reference.label is required`);
    assert(typeof ref.url === 'string' && /^https:\/\//.test(ref.url), `${file}: reference.url must be https://`);
  }

  // Cryptographic sealing:
  // Part 1 answer -> key1 -> decrypts Part 2
  // Part 2 answer -> key2 -> decrypts Debrief
  // Accepted alternate answers (forensics only) unwrap the same key via altKeys slots.
  const seal1 = sealAnswer(p1.answer, p1.altAnswers ?? []);
  const seal2 = sealAnswer(p2.answer, p2.altAnswers ?? []);
  const { salt: salt1, key: key1, verifyHash: verifyHash1 } = seal1;
  const { salt: salt2, key: key2, verifyHash: verifyHash2 } = seal2;

  part2KeyByDay.set(raw.day, key2);

  const debriefPayload = {
    summary: raw.debrief.summary.trim(),
    part2SuccessNote: raw.part2.successNote ?? 'Correct!',
    references: raw.debrief.references.map((r) => ({ label: r.label, url: r.url })),
  };

  const encryptedDebrief = encryptJson(debriefPayload, key2);

  const part2SealedPayload = {
    part1SuccessNote: raw.part1.successNote ?? 'Correct! Part 2 unlocked.',
    part2: {
      ...p2.publicData,
      salt: salt2,
      verifyHash: verifyHash2,
      ...(seal2.altKeys.length ? { altKeys: seal2.altKeys } : {}),
      encryptedDebrief,
    },
  };

  const encryptedPart2 = encryptJson(part2SealedPayload, key1);

  return {
    day: raw.day,
    title: raw.title.trim(),
    category: raw.category,
    difficulty: raw.difficulty,
    author: raw.author.trim(),
    cve: raw.cve ?? null,
    cwe: raw.cwe ?? null,
    briefing: raw.briefing.trim(),
    part1: {
      ...p1.publicData,
      salt: salt1,
      verifyHash: verifyHash1,
      ...(seal1.altKeys.length ? { altKeys: seal1.altKeys } : {}),
      encryptedPart2,
    },
  };
}

function main() {
  const validateOnly = process.argv.includes('--validate-only');
  const contentDirs = resolveContentDirs();
  const maxUnlockedDay = getMaxUnlockedDay();
  const previewAll = process.env.PREVIEW_ALL === '1' || process.env.PREVIEW_ALL === 'true';

  const compiledByDay = new Map();
  const categoryByDay = new Map();

  if (contentDirs.length > 0) {
    for (const contentDir of contentDirs) {
      const files = fs
        .readdirSync(contentDir)
        .filter((f) => /^\d{2}\.ya?ml$/.test(f))
        .sort();

      const seenInDir = new Set();
      for (const file of files) {
        const fullPath = path.join(contentDir, file);
        const parsed = YAML.parse(fs.readFileSync(fullPath, 'utf8'));
        const compiled = validateAndCompileDoor(parsed, file);
        assert(!seenInDir.has(compiled.day), `Duplicate day ${compiled.day} in ${contentDir}/${file}`);
        seenInDir.add(compiled.day);
        compiledByDay.set(compiled.day, compiled);
        categoryByDay.set(compiled.day, compiled.category);
      }
      console.log(`[prepare-content] Validated ${seenInDir.size} door(s) from ${contentDir}`);
    }
  } else {
    console.log('[prepare-content] No content directory found — generating empty locked calendar');
  }

  if (validateOnly) {
    console.log('[prepare-content] Validation passed.');
    return;
  }

  // Day 00 (optional warm-up/practice door) is always unlocked and separate from the 24-day campaign
  const practiceDoor = compiledByDay.get(0) ?? null;

  // Only emit full compiled doors for days 1..24 where day <= maxUnlockedDay
  const unlockedDoors = [];
  const schedule = [];

  for (let day = 1; day <= 24; day++) {
    const cat = categoryByDay.get(day) ?? DEFAULT_THEME_CYCLE[(day - 1) % DEFAULT_THEME_CYCLE.length];
    const hasContent = compiledByDay.has(day);
    const unlocked = hasContent && day <= maxUnlockedDay;
    schedule.push({ day, category: cat, unlocked });
    if (unlocked) {
      unlockedDoors.push(compiledByDay.get(day));
    }
  }

  // Only once every door is out: the page discusses all the answers
  const learnedPage = unlockedDoors.length === 24 ? sealLearnedPage(contentDirs, unlockedDoors) : null;

  const bundle = {
    generatedAt: new Date().toISOString(),
    previewMode: previewAll,
    maxUnlockedDay,
    practiceDoor,
    schedule,
    doors: unlockedDoors,
    learnedPage,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(bundle, null, 2) + '\n', 'utf8');
  console.log(
    `[prepare-content] Wrote ${OUT_FILE} (${unlockedDoors.length} unlocked door(s), practiceDoor=${Boolean(practiceDoor)}, learnedPage=${Boolean(learnedPage)}, maxUnlockedDay=${maxUnlockedDay}, preview=${previewAll})`,
  );
}

main();
