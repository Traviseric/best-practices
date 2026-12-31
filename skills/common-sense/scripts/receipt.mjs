#!/usr/bin/env node
// Hash-bound receipt for the common-sense skill: binds what two blind strangers saw
// (look.mjs + read.mjs) to the exact words, page screens or film bytes they read, so
// automated letters, pages and posts can check "both strangers said Makes sense on these
// exact bytes" without turning common sense into a score or checklist.
//
//   From an existing look.mjs + read.mjs run:
//     node scripts/receipt.mjs --from-folder <dir> --out <receipt.json> [--words <file>] [--target <label>]
//
//   Run look.mjs + read.mjs and emit a receipt in one step:
//     node scripts/receipt.mjs --run --words <file> [--as "You ..."] --out <receipt.json>
//     node scripts/receipt.mjs --run --url <url> [--tap "..."] [--desktop] [--as "You ..."] --out <receipt.json>
//     node scripts/receipt.mjs --run --film <mp4> --words <file> [--landing <url>] [--as "You ..."] --out <receipt.json>
//
//   Verify a receipt before sending or publishing (exits 0 only if untampered, fresh, matching hash, 2/2 "makes sense"):
//     node scripts/receipt.mjs --verify <receipt.json> [--words <file> | --sha256 <hex>] [--max-age-days 30]
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verdict } from './read.mjs';

export const RECEIPT_SCHEMA = 'common-sense-receipt/v1';
const HERE = dirname(fileURLToPath(import.meta.url));
const DAY_MS = 86_400_000;

function canonical(v) {
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonical(v[k])]));
  }
  return v;
}

export function sha256Json(v) {
  return createHash('sha256').update(JSON.stringify(canonical(v)), 'utf8').digest('hex');
}

export function hashBytes(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

/**
 * Deterministic SHA-256 of either an exact words file or all captured artifacts in a look.mjs folder
 * (excluding ASK.md so question wording stays separate from the content being judged).
 */
export function hashContent({ wordsFile = null, folder = null }) {
  if (wordsFile) return hashBytes(readFileSync(wordsFile));
  if (!folder || !existsSync(folder)) throw new Error('hashContent requires an existing wordsFile or folder');
  const files = readdirSync(folder).filter((n) => n !== 'ASK.md').sort();
  if (!files.length) throw new Error(`No captured files found in ${folder}`);
  const h = createHash('sha256');
  for (const name of files) {
    h.update(`${name}\0`);
    h.update(readFileSync(join(folder, name)));
    h.update('\0');
  }
  return h.digest('hex');
}

/** Parse the `<folder>.readers.md` written by `read.mjs` into structured blind-stranger entries. */
export function parseReadersMarkdown(markdown) {
  const sections = String(markdown || '').split(/^## Reader (\d+)\s*$/m);
  const readers = [];
  for (let i = 1; i < sections.length; i += 2) {
    const readerNum = Number(sections[i]);
    const block = (sections[i + 1] || '').trim();
    const split = block.indexOf('\n\n');
    const persona = (split >= 0 ? block.slice(0, split) : block).trim();
    const answer = (split >= 0 ? block.slice(split + 2) : '').trim();
    const v = /^DID NOT ANSWER:/i.test(answer) || !answer ? 'did not answer' : verdict(answer);
    readers.push({ reader: readerNum, persona, verdict: v, answer });
  }
  return readers;
}

export function buildReceipt({
  kind = 'words',
  target = '',
  as = null,
  contentSha256,
  readers,
  checkedAt = new Date().toISOString(),
}) {
  if (!contentSha256 || !/^[a-f0-9]{64}$/i.test(contentSha256)) {
    throw new Error('buildReceipt requires a 64-char hex contentSha256');
  }
  if (!Array.isArray(readers) || readers.length < 2) {
    throw new Error('buildReceipt requires at least two independent blind readers');
  }
  const normalizedReaders = readers.map((r, idx) => {
    const answer = String(r.answer || '').trim();
    const computedVerdict = /^DID NOT ANSWER:/i.test(answer) || !answer ? 'did not answer' : verdict(answer);
    return {
      reader: Number(r.reader ?? idx + 1),
      persona: String(r.persona || '').trim(),
      verdict: computedVerdict,
      answer,
    };
  });
  const verdicts = normalizedReaders.map((r) => r.verdict);
  const clear = normalizedReaders.length >= 2 && verdicts.every((v) => v === 'makes sense');
  const body = {
    schema: RECEIPT_SCHEMA,
    kind,
    target: String(target || ''),
    as: as ?? null,
    content_sha256: contentSha256.toLowerCase(),
    checked_at: checkedAt,
    clear,
    verdicts,
    readers: normalizedReaders,
  };
  return { ...body, receipt_sha256: sha256Json(body) };
}

/** Fail-closed cryptographic + semantic check of a common-sense receipt. */
export function verifyReceipt(receipt, { expectedContentSha256 = null, maxAgeDays = 30, nowMs = Date.now() } = {}) {
  const reasons = [];
  if (!receipt || typeof receipt !== 'object') return { ok: false, reasons: ['receipt is not a JSON object'] };
  if (receipt.schema !== RECEIPT_SCHEMA) reasons.push(`unexpected schema: ${receipt.schema}`);

  const { receipt_sha256: recordedHash, ...body } = receipt;
  const recomputedHash = sha256Json(body);
  if (!recordedHash || recordedHash !== recomputedHash) {
    reasons.push('receipt_sha256 mismatch (tampered or malformed receipt)');
  }

  const readers = Array.isArray(receipt.readers) ? receipt.readers : [];
  if (readers.length < 2) {
    reasons.push(`need at least 2 blind readers; got ${readers.length}`);
  } else {
    for (const r of readers) {
      const actual = /^DID NOT ANSWER:/i.test(String(r?.answer || '')) ? 'did not answer' : verdict(String(r?.answer || ''));
      if (r?.verdict !== 'makes sense' || actual !== 'makes sense') {
        reasons.push(`reader ${r?.reader ?? '?'} did not say "makes sense" (got "${actual}")`);
      }
    }
  }
  if (receipt.clear !== true) reasons.push('receipt.clear is not true');

  if (expectedContentSha256) {
    if (String(receipt.content_sha256 || '').toLowerCase() !== String(expectedContentSha256).toLowerCase()) {
      reasons.push(`content_sha256 mismatch: receipt has ${receipt.content_sha256}, expected ${expectedContentSha256}`);
    }
  }

  const ts = Date.parse(String(receipt.checked_at || ''));
  if (!Number.isFinite(ts)) {
    reasons.push('invalid checked_at timestamp');
  } else {
    if (ts > nowMs + DAY_MS) reasons.push('checked_at is in the future');
    if (typeof maxAgeDays === 'number' && maxAgeDays > 0 && nowMs - ts > maxAgeDays * DAY_MS) {
      reasons.push(`receipt is older than ${maxAgeDays} days`);
    }
  }

  return { ok: reasons.length === 0, reasons };
}

function parseCli(argv) {
  const o = { mode: null, fromFolder: null, out: null, verify: null, words: null, url: null, film: null, landing: null, as: null, target: '', sha256: null, maxAgeDays: 30, taps: [], noTapNeeded: false, desktop: false, model: 'sonnet' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--from-folder') { o.mode = 'from-folder'; o.fromFolder = argv[++i]; }
    else if (a === '--run') o.mode = 'run';
    else if (a === '--verify') { o.mode = 'verify'; o.verify = argv[++i]; }
    else if (a === '--out') o.out = argv[++i];
    else if (a === '--words') o.words = argv[++i];
    else if (a === '--url') o.url = argv[++i];
    else if (a === '--film') o.film = argv[++i];
    else if (a === '--landing') o.landing = argv[++i];
    else if (a === '--as') o.as = argv[++i];
    else if (a === '--target') o.target = argv[++i];
    else if (a === '--sha256') o.sha256 = argv[++i];
    else if (a === '--max-age-days') o.maxAgeDays = Number(argv[++i]);
    else if (a === '--tap') o.taps.push(argv[++i]);
    else if (a === '--no-tap-needed') o.noTapNeeded = true;
    else if (a === '--desktop') o.desktop = true;
    else if (a === '--model') o.model = argv[++i];
    else throw new Error(`Unknown flag: ${a}`);
  }
  return o;
}

export function validateRunOptions(o) {
  if (o.mode !== 'run') return;
  if (o.url && !o.film && !o.words && o.taps.length === 0 && !o.noTapNeeded) {
    throw new Error('--run --url requires at least one --tap "<main button>" (or --no-tap-needed for a pure read-only page with no actions). Testing a page without tapping its button misses broken tap states.');
  }
}

function main() {
  const o = parseCli(process.argv.slice(2));
  if (o.mode === 'verify') {
    const receipt = JSON.parse(readFileSync(resolve(o.verify), 'utf8'));
    const expected = o.sha256 || (o.words ? hashContent({ wordsFile: resolve(o.words) }) : null);
    const res = verifyReceipt(receipt, { expectedContentSha256: expected, maxAgeDays: o.maxAgeDays });
    if (res.ok) {
      console.log(`COMMON SENSE CLEAR: ${receipt.target || receipt.kind} (${receipt.verdicts.join(' / ')}, sha=${receipt.content_sha256.slice(0, 12)})`);
      return;
    }
    console.error(`COMMON SENSE REFUSED: ${res.reasons.join('; ')}`);
    process.exit(1);
  }

  let folder = o.fromFolder ? resolve(o.fromFolder) : null;
  let tempDir = null;
  try {
    if (o.mode === 'run') {
      validateRunOptions(o);
      tempDir = mkdtempSync(join(tmpdir(), 'cs-gate-'));
      folder = join(tempDir, 'look');
      const lookArgs = [join(HERE, 'look.mjs')];
      if (o.film) {
        lookArgs.push('--film', resolve(o.film), '--words', resolve(o.words));
        if (o.landing) lookArgs.push('--landing', o.landing);
      } else if (o.words) {
        lookArgs.push('--words', resolve(o.words));
      } else if (o.url) {
        lookArgs.push(o.url);
        for (const t of o.taps) lookArgs.push('--tap', t);
        if (o.desktop) lookArgs.push('--desktop');
      } else {
        throw new Error('--run requires --url, --words, or --film + --words');
      }
      lookArgs.push('--out', folder);
      execFileSync(process.execPath, lookArgs, { stdio: 'inherit' });

      const readArgs = [join(HERE, 'read.mjs'), folder, '--model', o.model];
      if (o.as) readArgs.push('--as', o.as);
      execFileSync(process.execPath, readArgs, { stdio: 'inherit' });
    }

    if (!folder) throw new Error('Specify --from-folder <dir>, --run ..., or --verify <receipt.json>');
    const readersPath = `${folder}.readers.md`;
    if (!existsSync(readersPath)) throw new Error(`Missing ${readersPath}. Run read.mjs first.`);
    const readers = parseReadersMarkdown(readFileSync(readersPath, 'utf8'));
    const kind = o.film ? 'film' : o.url ? 'page' : 'words';
    const target = o.target || o.url || o.film || o.words || folder;
    const contentSha256 = hashContent({ wordsFile: o.words ? resolve(o.words) : null, folder });
    const receipt = buildReceipt({ kind, target, as: o.as, contentSha256, readers });

    if (o.out) {
      const outPath = resolve(o.out);
      mkdirSync(dirname(outPath), { recursive: true });
      writeFileSync(outPath, `${JSON.stringify(receipt, null, 2)}\n`, 'utf8');
    }
    console.log(`${receipt.clear ? 'CLEAR' : 'HELD'}: ${receipt.verdicts.join(' / ')} (content=${receipt.content_sha256.slice(0, 12)})`);
    if (!receipt.clear) process.exit(1);
  } finally {
    if (tempDir) rmSync(tempDir, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (err) {
    console.error(err?.message || err);
    process.exit(1);
  }
}
