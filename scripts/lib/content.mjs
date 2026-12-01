import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Public Day 00 dir plus the first private content dir found (CONTENT_DIR, content-private, sibling repo). */
export function resolveContentDirs() {
  const dirs = [];
  const publicDir = path.join(ROOT, 'content', 'days');
  if (fs.existsSync(publicDir) && fs.statSync(publicDir).isDirectory()) {
    dirs.push(publicDir);
  }

  const privateCandidates = [
    process.env.CONTENT_DIR ? path.resolve(ROOT, process.env.CONTENT_DIR) : null,
    path.join(ROOT, 'content-private', 'days'),
    path.resolve(ROOT, '..', 'advent-of-cve-content', 'days'),
  ].filter(Boolean);

  for (const dir of privateCandidates) {
    if (dir !== publicDir && fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
      dirs.push(dir);
      break;
    }
  }
  return dirs;
}

/** Parsed door YAML files: [{ dir, file, door }] in directory then filename order. */
export function loadDoorFiles() {
  const out = [];
  for (const dir of resolveContentDirs()) {
    const files = fs.readdirSync(dir).filter((f) => /^\d{2}\.ya?ml$/.test(f)).sort();
    for (const file of files) {
      out.push({ dir, file, door: YAML.parse(fs.readFileSync(path.join(dir, file), 'utf8')) });
    }
  }
  return out;
}
