// Check every debrief reference URL. Fails on 404/410 (and on hosts that
// are unreachable); 401/403/429 count as warnings since many sites block bots.
import { loadDoorFiles } from './lib/content.mjs';

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36';
const SOFT = new Set([401, 403, 429]);

async function probe(url) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        redirect: 'follow',
        headers: { 'user-agent': UA, accept: 'text/html,*/*' },
        signal: AbortSignal.timeout(20000),
      });
      await res.body?.cancel();
      if (res.status < 500 || attempt === 3) return res.status;
    } catch (err) {
      if (attempt === 3) return `error: ${err.cause?.code ?? err.message}`;
    }
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

const refs = [];
for (const { file, door } of loadDoorFiles()) {
  for (const ref of door.debrief?.references ?? []) refs.push({ file, ...ref });
}
const unique = [...new Map(refs.map((r) => [r.url, r])).values()];

let failures = 0;
let warnings = 0;
const results = await Promise.all(unique.map(async (r) => ({ ...r, status: await probe(r.url) })));
for (const r of results) {
  const ok = typeof r.status === 'number' && r.status < 400;
  const soft = SOFT.has(r.status);
  if (!ok && !soft) failures++;
  if (soft) warnings++;
  console.log(`${ok ? '✓' : soft ? '!' : '✗'} ${r.status} ${r.url} (${r.file})`);
}
console.log(`\n[check-links] ${unique.length} URL(s), ${failures} failure(s), ${warnings} warning(s)`);
process.exit(failures ? 1 : 0);
