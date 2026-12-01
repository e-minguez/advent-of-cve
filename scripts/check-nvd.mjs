// Cross-check each door's `cve` / `cwe` against NVD.
// Fails when the door's CWE is not among NVD's CWEs for that CVE.
// Optional: NVD_API_KEY raises the rate limit (otherwise ~6.5s between requests).
import { loadDoorFiles } from './lib/content.mjs';

const API = 'https://services.nvd.nist.gov/rest/json/cves/2.0';
const apiKey = process.env.NVD_API_KEY;
const delayMs = apiKey ? 800 : 6500;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchCve(id) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(`${API}?cveId=${encodeURIComponent(id)}`, {
      headers: apiKey ? { apiKey } : {},
    });
    if (res.ok) {
      const text = await res.text();
      const data = JSON.parse(text.replace(/[\u0000-\u001f]/g, ' '));
      return data.vulnerabilities?.[0]?.cve ?? null;
    }
    if (res.status !== 403 && res.status !== 429 && res.status < 500) {
      throw new Error(`NVD HTTP ${res.status}`);
    }
    await sleep(delayMs * attempt * 2);
  }
  throw new Error('NVD unavailable after retries');
}

let failures = 0;
let warnings = 0;
let first = true;

for (const { file, door } of loadDoorFiles()) {
  const tag = `Day ${String(door.day).padStart(2, '0')} (${file})`;
  for (const part of [door.part1, door.part2]) {
    if (part?.alert?.cve && door.cve && part.alert.cve !== door.cve) {
      console.log(`✗ ${tag}: alert.cve ${part.alert.cve} differs from door cve ${door.cve}`);
      failures++;
    }
  }
  if (!door.cve) {
    console.log(`- ${tag}: no cve (skipped)`);
    continue;
  }
  if (!first) await sleep(delayMs);
  first = false;

  let cve;
  try {
    cve = await fetchCve(door.cve);
  } catch (err) {
    console.log(`! ${tag}: ${door.cve} lookup failed: ${err.message}`);
    warnings++;
    continue;
  }
  if (!cve) {
    console.log(`✗ ${tag}: ${door.cve} not found in NVD`);
    failures++;
    continue;
  }
  if (cve.vulnStatus === 'Rejected') {
    console.log(`✗ ${tag}: ${door.cve} is REJECTED in NVD`);
    failures++;
    continue;
  }
  const nvdCwes = [
    ...new Set((cve.weaknesses ?? []).flatMap((w) => w.description.map((d) => d.value))),
  ];
  const real = nvdCwes.filter((c) => /^CWE-\d+$/.test(c));
  if (real.length === 0) {
    console.log(`! ${tag}: ${door.cve} has no specific CWE in NVD (${nvdCwes.join(', ') || 'none'}); door says ${door.cwe ?? 'none'}`);
    warnings++;
  } else if (!door.cwe) {
    console.log(`! ${tag}: door has no cwe; NVD lists ${real.join(', ')}`);
    warnings++;
  } else if (!real.includes(door.cwe)) {
    console.log(`✗ ${tag}: cwe ${door.cwe} not in NVD's ${real.join(', ')} for ${door.cve}`);
    failures++;
  } else {
    console.log(`✓ ${tag}: ${door.cve} ${door.cwe}`);
  }
}

console.log(`\n[check-nvd] ${failures} failure(s), ${warnings} warning(s)`);
process.exit(failures ? 1 : 0);
