#!/usr/bin/env node
// Last-mile handoff tester: captures a real multi-step user journey (promise -> action -> actual arrival) into a clean
// folder, hands ONLY those artifacts to two blind strangers, and emits/verifies a hash-bound last-mile-receipt/v1 JSON.
//
//   Capture a handoff from hops.json:
//     node scripts/handoff.mjs <hops.json> --out <empty folder>
//
//   Ask two blind strangers to judge the captured folder (and optionally emit a signed receipt):
//     node scripts/handoff.mjs --read <folder> [--as "You ..."] [--model sonnet] [--receipt <receipt.json>] [--target <label>]
//
//   Verify a receipt fail-closed (exits 0 only if untampered, fresh, hash-matched, and 2/2 "delivered"):
//     node scripts/handoff.mjs --verify <receipt.json> [--folder <folder> | --sha256 <hex>] [--max-age-days 30]
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HANDOFF_SCHEMA = 'last-mile-receipt/v1';
const DAY_MS = 86_400_000;

export const HANDOFF_QUESTIONS = [
  'Look at the first step (what invited or promised you something). What did you expect to get when you followed it?',
  'Follow the steps in order. Did you actually get what the first step promised? Say yes, partly, or no, and point to the exact screen or words that prove it.',
  'Did anything contradict an earlier step (different dates, rules, prices, names, or what you are supposed to do)? Copy the exact mismatch if so.',
  'Look at what arrived on the other side: is it genuinely useful and complete for an ordinary Tuesday, or is it empty, irrelevant, or half-finished?',
  'By the last step, do you know for sure whether your action finished and what happens next? How do you know?',
  'What single fix at the handoff would have made this feel solid from start to finish?',
];

export const PEOPLE = [
  'You are 38 and drive a delivery van. You are on your lunch break, looking at your phone, mildly curious.',
  'You are 61. You use your phone for texts and photos, and you have little patience for things that waste your time.',
];

export function people(who) {
  if (who === undefined || who === null) return PEOPLE;
  if (!/^You /.test(who)) throw new Error('--as describes the reader and starts with "You", like "You run a small bakery."');
  return [
    `${who} You are 38, on a short break, looking at your phone, mildly curious.`,
    `${who} You are 61 and have little patience for things that waste your time.`,
  ];
}

export function handoffVerdict(text) {
  return /(delivered|partly|broken)[."*\s]*$/i.exec(String(text || '').trim())?.[1].toLowerCase() ?? 'no verdict';
}

export function readerEnv(env = process.env) {
  return Object.fromEntries(Object.entries(env).filter(([k]) => !/^(ANTHROPIC|OPENAI|GEMINI)_|API_?KEY|AUTH_TOKEN|^CLAUDE(CODE$|_CODE_)/i.test(k)));
}

export function validateHops(spec) {
  if (!spec || typeof spec !== 'object' || !Array.isArray(spec.hops) || spec.hops.length < 2) {
    throw new Error('hops.json must have a "hops" array with at least 2 steps (promise and arrival).');
  }
  const sources = ['url', 'file', 'html', 'text'];
  return spec.hops.map((hop, idx) => {
    if (!hop || typeof hop !== 'object') throw new Error(`Hop ${idx + 1} must be an object.`);
    const label = String(hop.label || '').trim();
    if (!label) throw new Error(`Hop ${idx + 1} needs a plain "label" describing the step to a stranger.`);
    const present = sources.filter((k) => hop[k] !== undefined && hop[k] !== null && String(hop[k]).trim() !== '');
    if (present.length !== 1) throw new Error(`Hop ${idx + 1} ("${label}") must specify exactly one of: ${sources.join(', ')}.`);
    const screens = hop.screens === undefined ? 2 : Number(hop.screens);
    if (!Number.isInteger(screens) || screens < 1 || screens > 6) throw new Error(`Hop ${idx + 1} screens must be an integer 1..6.`);
    return { ...hop, label, source: present[0], screens };
  });
}

export function askHandoff(entries) {
  const list = entries.map((e, i) => `${i + 1}. ${e.label}: ${e.files.join(', ')}`).join('\n');
  return `You are a regular person following a link, ad, email, or button through to the other side. Nobody explained it to you.

Look ONLY at these files, in exact order:
${list}

Do not open any other file, search for anything, or run anything. If you happen to know something about the company behind this, set it aside: a stranger does not.
Be plain and honest. If the handoff actually delivered what was promised, say so - do not invent faults. If the result is blank, wrong, contradictory, or leaves you hanging, say that plainly and quote what you saw.

${HANDOFF_QUESTIONS.map((q, i) => `${i + 1}. ${q}`).join('\n')}

End with one line: "Delivered", "Partly" or "Broken".
`;
}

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

export function hashFolder(folder) {
  if (!folder || !existsSync(folder)) throw new Error(`Folder does not exist: ${folder}`);
  const files = readdirSync(folder).filter((n) => n !== 'ASK.md').sort();
  if (!files.length) throw new Error(`No captured hop files found in ${folder}`);
  const h = createHash('sha256');
  for (const name of files) {
    h.update(`${name}\0`);
    h.update(readFileSync(join(folder, name)));
    h.update('\0');
  }
  return h.digest('hex');
}

export function parseReadersMarkdown(markdown) {
  const sections = String(markdown || '').split(/^## Reader (\d+)\s*$/m);
  const readers = [];
  for (let i = 1; i < sections.length; i += 2) {
    const readerNum = Number(sections[i]);
    const block = (sections[i + 1] || '').trim();
    const split = block.indexOf('\n\n');
    const persona = (split >= 0 ? block.slice(0, split) : block).trim();
    const answer = (split >= 0 ? block.slice(split + 2) : '').trim();
    const v = /^DID NOT ANSWER:/i.test(answer) || !answer ? 'did not answer' : handoffVerdict(answer);
    readers.push({ reader: readerNum, persona, verdict: v, answer });
  }
  return readers;
}

export function buildHandoffReceipt({
  target = '',
  as = null,
  contentSha256,
  hops = [],
  readers,
  checkedAt = new Date().toISOString(),
}) {
  if (!contentSha256 || !/^[a-f0-9]{64}$/i.test(contentSha256)) {
    throw new Error('buildHandoffReceipt requires a 64-char hex contentSha256');
  }
  if (!Array.isArray(readers) || readers.length < 2) {
    throw new Error('buildHandoffReceipt requires at least two independent blind readers');
  }
  const normalizedReaders = readers.map((r, idx) => {
    const answer = String(r.answer || '').trim();
    const computed = /^DID NOT ANSWER:/i.test(answer) || !answer ? 'did not answer' : handoffVerdict(answer);
    return {
      reader: Number(r.reader ?? idx + 1),
      persona: String(r.persona || '').trim(),
      verdict: computed,
      answer,
    };
  });
  const verdicts = normalizedReaders.map((r) => r.verdict);
  const delivered = normalizedReaders.length >= 2 && verdicts.every((v) => v === 'delivered');
  const body = {
    schema: HANDOFF_SCHEMA,
    target: String(target || ''),
    as: as ?? null,
    hops: Array.isArray(hops) ? hops.map(String) : [],
    content_sha256: contentSha256.toLowerCase(),
    checked_at: checkedAt,
    delivered,
    verdicts,
    readers: normalizedReaders,
  };
  return { ...body, receipt_sha256: sha256Json(body) };
}

export function verifyHandoffReceipt(receipt, { expectedContentSha256 = null, maxAgeDays = 30, nowMs = Date.now() } = {}) {
  const reasons = [];
  if (!receipt || typeof receipt !== 'object') return { ok: false, reasons: ['receipt is not a JSON object'] };
  if (receipt.schema !== HANDOFF_SCHEMA) reasons.push(`unexpected schema: ${receipt.schema}`);

  const { receipt_sha256: recordedHash, ...body } = receipt;
  if (!recordedHash || recordedHash !== sha256Json(body)) {
    reasons.push('receipt_sha256 mismatch (tampered or malformed receipt)');
  }

  const readers = Array.isArray(receipt.readers) ? receipt.readers : [];
  if (readers.length < 2) {
    reasons.push(`need at least 2 blind readers; got ${readers.length}`);
  } else {
    for (const r of readers) {
      const actual = /^DID NOT ANSWER:/i.test(String(r?.answer || '')) ? 'did not answer' : handoffVerdict(String(r?.answer || ''));
      if (r?.verdict !== 'delivered' || actual !== 'delivered') {
        reasons.push(`reader ${r?.reader ?? '?'} did not say "delivered" (got "${actual}")`);
      }
    }
  }
  if (receipt.delivered !== true) reasons.push('receipt.delivered is not true');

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

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'step';

function loadPlaywright() {
  if (process.env.PLAYWRIGHT_MODULE_PATH) {
    return createRequire(resolve(process.env.PLAYWRIGHT_MODULE_PATH))('playwright');
  }
  const starts = [process.cwd(), resolve(fileURLToPath(new URL('.', import.meta.url)))];
  for (const start of starts) {
    let dir = resolve(start);
    for (let depth = 0; depth < 8; depth++) {
      const pkg = join(dir, 'package.json');
      if (existsSync(pkg)) {
        try { return createRequire(pkg)('playwright'); } catch { /* not installed here, keep walking up */ }
      }
      const parent = dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  throw new Error('Playwright not found. Install it in your project (npm install -D playwright && npx playwright install chromium) or set PLAYWRIGHT_MODULE_PATH.');
}

async function openBrowser(pw) {
  try { return await pw.chromium.launch({ headless: true }); } catch (first) {
    const base = process.platform === 'win32'
      ? join(process.env.LOCALAPPDATA || homedir(), 'ms-playwright')
      : process.platform === 'darwin'
        ? join(homedir(), 'Library', 'Caches', 'ms-playwright')
        : join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'ms-playwright');
    const exe = process.platform === 'win32' ? 'chrome-headless-shell.exe' : 'chrome-headless-shell';
    const found = existsSync(base) ? readdirSync(base).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse()
      .flatMap((d) => readdirSync(join(base, d)).map((s) => join(base, d, s, exe))).find(existsSync) : null;
    if (found) return pw.chromium.launch({ headless: true, executablePath: found });
    throw first;
  }
}

async function captureScreens(page, outDir, prefix, count) {
  const files = [];
  const vp = page.viewportSize();
  const step = Math.round(vp.height * 0.85);
  for (let i = 0; i < count; i++) {
    if (i > 0) {
      const moved = await page.evaluate((delta) => {
        const before = window.scrollY;
        window.scrollBy(0, delta);
        return window.scrollY > before + 20;
      }, step);
      if (!moved) break;
      await page.waitForTimeout(300);
    }
    const name = count === 1 ? `${prefix}.jpg` : `${prefix}-${String(i + 1).padStart(2, '0')}.jpg`;
    await page.screenshot({ path: join(outDir, name), type: 'jpeg', quality: 82 });
    files.push(name);
  }
  return files;
}

async function tapTarget(page, target) {
  const byRole = page.getByRole('button', { name: target }).or(page.getByRole('link', { name: target })).first();
  if (await byRole.count()) {
    await byRole.scrollIntoViewIfNeeded();
    await byRole.click();
    return;
  }
  const byText = page.getByText(target, { exact: false }).first();
  if (await byText.count()) {
    await byText.scrollIntoViewIfNeeded();
    await byText.click();
    return;
  }
  const bySel = page.locator(target).first();
  if (await bySel.count()) {
    await bySel.scrollIntoViewIfNeeded();
    await bySel.click();
    return;
  }
  throw new Error(`Could not find tap target "${target}" on ${page.url()}`);
}

async function captureHandoff(hopsFile, outDir) {
  const baseDir = dirname(resolve(hopsFile));
  const spec = JSON.parse(readFileSync(resolve(hopsFile), 'utf8'));
  const hops = validateHops(spec);
  if (existsSync(outDir) && readdirSync(outDir).length) throw new Error(`${outDir} is not empty.`);
  mkdirSync(outDir, { recursive: true });

  const needsBrowser = hops.some((h) => h.source === 'url' || h.source === 'html');
  let browser = null;
  let blockedWrites = 0;
  const entries = [];
  try {
    if (needsBrowser) browser = await openBrowser(loadPlaywright());
    for (let i = 0; i < hops.length; i++) {
      const hop = hops[i];
      const prefix = `hop-${String(i + 1).padStart(2, '0')}-${slug(hop.label)}`;
      if (hop.source === 'text') {
        const name = `${prefix}.txt`;
        writeFileSync(join(outDir, name), `${String(hop.text).trim()}\n`, 'utf8');
        entries.push({ label: hop.label, files: [name] });
        continue;
      }
      if (hop.source === 'file') {
        const src = resolve(baseDir, hop.file);
        if (!existsSync(src)) throw new Error(`Hop ${i + 1} file not found: ${src}`);
        const ext = extname(src).toLowerCase() || '.txt';
        const name = `${prefix}${ext}`;
        copyFileSync(src, join(outDir, name));
        entries.push({ label: hop.label, files: [name] });
        continue;
      }
      const viewport = hop.desktop ? { width: 1280, height: 800 } : { width: 390, height: 844 };
      const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
      const page = await context.newPage();
      if (hop.source === 'url' && !hop.allowWrites) {
        await page.route('**/*', (route) => {
          const method = route.request().method();
          if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return route.continue();
          blockedWrites++;
          return route.abort('blockedbyclient');
        });
      }
      try {
        if (hop.source === 'html') {
          const htmlPath = resolve(baseDir, hop.html);
          if (!existsSync(htmlPath)) throw new Error(`Hop ${i + 1} HTML not found: ${htmlPath}`);
          await page.setContent(readFileSync(htmlPath, 'utf8'), { waitUntil: 'networkidle' });
        } else {
          await page.goto(hop.url, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => page.goto(hop.url, { waitUntil: 'domcontentloaded', timeout: 45000 }));
          await page.waitForTimeout(hop.waitMs ?? 800);
          if (hop.fill && typeof hop.fill === 'object') {
            for (const [sel, value] of Object.entries(hop.fill)) {
              const el = page.locator(sel).first();
              await el.fill(String(value));
            }
          }
          const taps = Array.isArray(hop.taps) ? hop.taps : hop.tap ? [hop.tap] : [];
          for (const t of taps) {
            await tapTarget(page, t);
            await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => undefined);
            await page.waitForTimeout(hop.waitMs ?? 1000);
          }
          if (hop.waitText) {
            await page.getByText(hop.waitText, { exact: false }).first().waitFor({ timeout: 15000 }).catch(() => undefined);
          }
        }
        const files = await captureScreens(page, outDir, prefix, hop.screens);
        entries.push({ label: hop.label, files });
        if (hop.returnAfter) {
          await page.goBack({ waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => undefined);
          await page.waitForTimeout(700);
          const backName = `${prefix}-back.jpg`;
          await page.screenshot({ path: join(outDir, backName), type: 'jpeg', quality: 82 });
          entries.push({ label: `${hop.label} (after going back)`, files: [backName] });
        }
      } finally {
        await context.close();
      }
    }
  } finally {
    if (browser) await browser.close();
  }
  writeFileSync(join(outDir, 'ASK.md'), askHandoff(entries), 'utf8');
  const totalFiles = entries.reduce((sum, e) => sum + e.files.length, 0);
  console.log(`${hops.length} hops (${totalFiles} files) and ASK.md in ${outDir}.${blockedWrites ? ` ${blockedWrites} writes blocked.` : ''}`);
}

function askReader(folder, person, model) {
  return new Promise((done) => {
    const sysPrompt = `${person.replace(/"/g, "'")} You are not an assistant and you know nothing about whoever made this.`;
    const isWin = process.platform === 'win32';
    const args = ['-p', '--safe-mode', '--strict-mcp-config', '--tools', 'Read', '--allowedTools', 'Read', '--no-session-persistence', '--model', model,
      '--system-prompt', isWin ? `"${sysPrompt}"` : sysPrompt];
    const child = spawn('claude', args, { cwd: folder, shell: isWin, windowsHide: true, env: readerEnv() });
    let out = '', err = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    const timer = setTimeout(() => child.kill(), 240000);
    child.on('error', (e) => { clearTimeout(timer); done({ ok: false, text: e.message }); });
    child.on('close', (code) => { clearTimeout(timer); done({ ok: code === 0 && out.trim().length > 150, text: (out || err).trim() }); });
    child.stdin.end('Read ASK.md in this folder and do what it says. Look at every file it names, in order. Answer in under 400 words, numbered as asked.');
  });
}

async function readHandoffFolder(source, { as, model = 'sonnet', receiptOut = null, target = '' }) {
  const dir = resolve(source);
  if (!existsSync(join(dir, 'ASK.md'))) throw new Error(`${dir} has no ASK.md. Capture the handoff first.`);
  const readers = people(as);
  const work = mkdtempSync(join(tmpdir(), 'handoff-'));
  let answers;
  try {
    for (const f of readdirSync(dir)) copyFileSync(join(dir, f), join(work, f));
    answers = await Promise.all(readers.map((p) => askReader(work, p, model)));
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  const md = answers.map((a, i) => `## Reader ${i + 1}\n\n${readers[i]}\n\n${a.ok ? a.text : `DID NOT ANSWER: ${a.text.slice(0, 400)}`}\n`).join('\n');
  const mdPath = `${dir}.readers.md`;
  writeFileSync(mdPath, md, 'utf8');
  const verdicts = answers.map((a) => (a.ok ? handoffVerdict(a.text) : 'did not answer'));
  console.log(`${basename(dir)}: ${verdicts.join(' / ')}  ->  ${mdPath}`);

  if (receiptOut) {
    const askText = readFileSync(join(dir, 'ASK.md'), 'utf8');
    const hopLines = askText.split('\n').filter((l) => /^\d+\.\s+/.test(l)).map((l) => l.replace(/^\d+\.\s+/, '').trim());
    const receipt = buildHandoffReceipt({
      target: target || basename(dir),
      as: as ?? null,
      contentSha256: hashFolder(dir),
      hops: hopLines,
      readers: parseReadersMarkdown(md),
    });
    const outPath = resolve(receiptOut);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, `${JSON.stringify(receipt, null, 2)}\n`, 'utf8');
    console.log(`${receipt.delivered ? 'DELIVERED' : 'HELD'}: ${receipt.verdicts.join(' / ')} (content=${receipt.content_sha256.slice(0, 12)}) -> ${outPath}`);
    if (!receipt.delivered) process.exitCode = 1;
  }
}

export function parseCli(argv) {
  const o = { mode: 'capture', hops: null, out: null, read: null, verify: null, folder: null, sha256: null, as: undefined, model: 'sonnet', receipt: null, target: '', maxAgeDays: 30 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') o.out = argv[++i];
    else if (a === '--read') { o.mode = 'read'; o.read = argv[++i]; }
    else if (a === '--verify') { o.mode = 'verify'; o.verify = argv[++i]; }
    else if (a === '--folder') o.folder = argv[++i];
    else if (a === '--sha256') o.sha256 = argv[++i];
    else if (a === '--as') o.as = argv[++i];
    else if (a === '--model') o.model = argv[++i];
    else if (a === '--receipt') o.receipt = argv[++i];
    else if (a === '--target') o.target = argv[++i];
    else if (a === '--max-age-days') o.maxAgeDays = Number(argv[++i]);
    else if (!a.startsWith('--') && !o.hops) o.hops = a;
    else throw new Error(`Unknown argument: ${a}`);
  }
  return o;
}

async function main() {
  const o = parseCli(process.argv.slice(2));
  if (o.mode === 'verify') {
    const receipt = JSON.parse(readFileSync(resolve(o.verify), 'utf8'));
    const expected = o.sha256 || (o.folder ? hashFolder(resolve(o.folder)) : null);
    const res = verifyHandoffReceipt(receipt, { expectedContentSha256: expected, maxAgeDays: o.maxAgeDays });
    if (res.ok) {
      console.log(`LAST MILE DELIVERED: ${receipt.target} (${receipt.verdicts.join(' / ')}, sha=${receipt.content_sha256.slice(0, 12)})`);
      return;
    }
    console.error(`LAST MILE REFUSED: ${res.reasons.join('; ')}`);
    process.exit(1);
  }
  if (o.mode === 'read') {
    if (!o.read) throw new Error('--read needs a folder captured by handoff.mjs');
    await readHandoffFolder(o.read, { as: o.as, model: o.model, receiptOut: o.receipt, target: o.target });
    return;
  }
  if (!o.hops || !o.out) {
    throw new Error('Usage: handoff.mjs <hops.json> --out <empty folder> | handoff.mjs --read <folder> [--as "You ..."] [--receipt out.json] | handoff.mjs --verify <receipt.json>');
  }
  await captureHandoff(o.hops, resolve(o.out));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => { console.error(err?.message || err); process.exit(1); });
}
