#!/usr/bin/env node
// Look at a page the way a stranger meets it: phone pictures from top to bottom, then what they see after each tap,
// then what is still there when they come back. Saves nothing on the site: every request that would write is blocked.
//
//   node scripts/look.mjs <url> --out <empty folder> [--tap "words on the button"]... [--desktop]
//
// A script, email, caption or voiceover instead of a page (only the words a person hears or reads):
//   node scripts/look.mjs --words <text file> --out <empty folder>
//
// A finished video (pictures + spoken words together, optionally with the page the viewer lands on):
//   node scripts/look.mjs --film <video.mp4> --words <text file> --out <empty folder> [--frames 8] [--landing <url>]
//
// Test a fix before anybody builds it: --try <changes.json> lays new words and pictures over the live page.
//   { "words": { "the exact old text": "the new text" }, "pictures": { "part of the old address": "new.jpg" },
//     "html": { "css selector": "<p>new inside</p>" }, "move": { "css selector": "put it before this selector" },
//     "hide": ["css selector"], "css": "extra styles", "afterTap": { "old text that shows up only after a tap": "the new text" } }
// Anything it cannot find on the page is an error, so a stale change never passes as a tested one.
//
// It also writes ASK.md, the questions for a reader who has been told nothing. read.mjs hands the folder to two of them.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const QUESTIONS = [
  'What is this? Say it in one sentence, the way you would tell a friend. If you cannot, say so.',
  'What can you do here, and what do you get for it?',
  'What would you tap first, and what do you expect to happen?',
  'Go through the pictures one at a time. For each: does the photo show the thing the words next to it are about?',
  'After each tap: what do you think just happened? Is it finished, or is there more to do? How do you know?',
  'Which words, names or numbers did you not understand, if any? Copy them exactly.',
  'What were you looking for and did not find?',
  'Would you carry on or close it? At which picture would you leave, and why?',
  'What one change would have made this easy?',
];

export function ask(files) {
  return `You are holding a phone. A friend sent you a link and said nothing about it. These are the screens you saw, in order.

Look only at these pictures: ${files.join(', ')}
Do not open any other file, search for anything or run anything. If you happen to know something about this company, set it aside: a stranger does not.
Say what you see, plainly. If something makes sense, say so: do not hunt for faults. If you do not understand something, say that, and do not guess what the maker meant.

"tap" pictures are what was on the screen right after pressing the button named in the file. "back" is the page after leaving and coming back.

${QUESTIONS.map((q, i) => `${i + 1}. ${q}`).join('\n')}

End with one line: "Makes sense", "Sort of" or "Makes no sense".
`;
}

export const WORD_QUESTIONS = [
  'Tell the story back in your own words: who is this about, where are they, what was going on, what happened?',
  'Which of those did you have to guess? Say which words made you guess.',
  'Was there any line where you thought "what are you talking about?" Copy it and say what is missing.',
  'Copy every name, "it", "he", "she" or "that" where you do not know who or what is meant.',
  'Was there a joke or a big moment? Did you get it, or could you only tell that there was supposed to be one?',
  'Why would anyone care? Did it make you care?',
  'Where would you stop watching or reading, and why?',
  'What does it want you to do or think at the end?',
  'What one sentence, put where, would have helped most?',
];

export function askWords() {
  return `You came across this with no introduction. words.txt is everything a person hears or reads, in order.

Read only words.txt. Do not open any other file, search for anything or run anything. If you happen to know something about these people or this company, set it aside: a stranger does not.
Say what you got from it, plainly. If something makes sense, say so: do not hunt for faults. If you do not understand something, say that, and do not guess what the maker meant.

${WORD_QUESTIONS.map((q, i) => `${i + 1}. ${q}`).join('\n')}

End with one line: "Makes sense", "Sort of" or "Makes no sense".
`;
}

export const FILM_QUESTIONS = [
  'What is this video about? Tell the story back in your own words: who, where, what is going on, what happened?',
  'Which parts did you have to guess? Copy any line, name, "it", "he", "she" or "that" where you did not know who or what was meant.',
  'Go through the frames in order alongside words.txt: do the pictures show the thing the words are talking about, or does any frame feel unrelated, blank or confusing?',
  'Is any text on screen cut off, misspelled, tiny or overlapping other text? Name the frame.',
  'Why would someone stop scrolling for this? Where would you swipe away, and why?',
  'What does it want you to do at the end, and what do you expect to get?',
  'What one concrete change (a missing setup sentence, a different picture or a clearer ending) would make this click right away?',
];

export const FILM_LANDING_QUESTION =
  'Look at the landing page screens after the video: when you arrive there right after watching, did you immediately find what the video promised?';

export function askFilm(frameFiles, landingFiles = []) {
  const allFiles = ['words.txt', ...frameFiles, ...landingFiles];
  const qs = landingFiles.length
    ? [...FILM_QUESTIONS.slice(0, -1), FILM_LANDING_QUESTION, FILM_QUESTIONS.at(-1)]
    : FILM_QUESTIONS;
  const landingNote = landingFiles.length
    ? `\n"landing" pictures (${landingFiles.join(', ')}) are the top of the phone page a viewer opens right after watching.\n`
    : '';
  return `You are scrolling your phone and came across a short video with no introduction. words.txt is everything spoken or shown in the caption. The "frame" pictures (${frameFiles.join(', ')}) are stills from the video, in order from start to end.${landingNote}
Look only at these files: ${allFiles.join(', ')}
Do not open any other file, search for anything or run anything. If you happen to know something about these people or this company, set it aside: a stranger does not.
Say what you see and hear, plainly. If something makes sense, say so: do not hunt for faults. If you do not understand something, say that, and do not guess what the maker meant.

${qs.map((q, i) => `${i + 1}. ${q}`).join('\n')}

End with one line: "Makes sense", "Sort of" or "Makes no sense".
`;
}

export function options(argv) {
  const o = { url: null, out: null, taps: [], desktop: false, words: null, film: null, frames: 10, landing: null, try: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') o.out = argv[++i];
    else if (a === '--tap') o.taps.push(argv[++i]);
    else if (a === '--desktop') o.desktop = true;
    else if (a === '--words') { o.words = argv[++i]; if (!o.words) throw new Error('--words needs a text file'); }
    else if (a === '--film') { o.film = argv[++i]; if (!o.film) throw new Error('--film needs a video file'); }
    else if (a === '--frames') {
      const n = Number(argv[++i]);
      if (!Number.isInteger(n) || n < 3 || n > 16) throw new Error('--frames must be an integer between 3 and 16');
      o.frames = n;
    }
    else if (a === '--landing') { o.landing = argv[++i]; if (!o.landing) throw new Error('--landing needs a URL'); }
    else if (a === '--try') { o.try = argv[++i]; if (!o.try) throw new Error('--try needs a changes file'); }
    else if (!a.startsWith('--') && !o.url) o.url = a;
    else throw new Error(`Do not know "${a}"`);
  }
  const usage = 'Usage: look.mjs <url> --out <empty folder> [--tap "words on the button"]... [--desktop] [--try changes.json], or look.mjs --words <text file> --out <empty folder>, or look.mjs --film <video.mp4> --words <text file> --out <empty folder> [--frames 8] [--landing <url>]';
  const modeCount = (o.url ? 1 : 0) + (o.film ? 1 : 0) + (!o.film && o.words ? 1 : 0);
  if (modeCount !== 1 || !o.out || o.taps.some(t => !t)) throw new Error(usage);
  if (o.film && !o.words) throw new Error('--film also needs --words <text file> (the spoken script and caption)');
  if (o.landing && !o.film) throw new Error('--landing can only be used with --film');
  if (!o.url && (o.try || o.taps.length || o.desktop)) throw new Error(usage);
  return o;
}

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'button';

function playwright() {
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

async function open(pw) {
  try { return await pw.chromium.launch({ headless: true }); } catch (first) {
    // Fallback if the installed Playwright package is one minor version ahead of the cached Chromium binary.
    const base = process.platform === 'win32'
      ? join(process.env.LOCALAPPDATA || homedir(), 'ms-playwright')
      : process.platform === 'darwin'
        ? join(homedir(), 'Library', 'Caches', 'ms-playwright')
        : join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'ms-playwright');
    const exe = process.platform === 'win32' ? 'chrome-headless-shell.exe' : 'chrome-headless-shell';
    const found = existsSync(base) ? readdirSync(base).filter(d => d.startsWith('chromium_headless_shell-')).sort().reverse()
      .flatMap(d => readdirSync(join(base, d)).map(s => join(base, d, s, exe))).find(existsSync) : null;
    if (found) return pw.chromium.launch({ headless: true, executablePath: found });
    throw first;
  }
}

/** The changes file, with each new picture read in so the page needs no server. */
export function changes(file) {
  const c = JSON.parse(readFileSync(file, 'utf8'));
  const unknown = Object.keys(c).filter(k => !['words', 'pictures', 'html', 'move', 'hide', 'css', 'afterTap'].includes(k));
  if (unknown.length) throw new Error(`${file}: do not know ${unknown.join(', ')}`);
  const type = { '.png': 'png', '.webp': 'webp', '.svg': 'svg+xml' };
  const pictures = Object.fromEntries(Object.entries(c.pictures ?? {}).map(([from, to]) => {
    const at = resolve(dirname(resolve(file)), to);
    return [from, `data:image/${type[extname(at).toLowerCase()] ?? 'jpeg'};base64,${readFileSync(at).toString('base64')}`];
  }));
  return { words: {}, html: {}, move: {}, hide: [], css: '', afterTap: {}, ...c, pictures };
}

/** Runs inside the page. Words and pictures are watched, so they stay changed when a tap redraws them. Returns what it did not find. */
export function applyChanges(c) {
  const tidy = t => t.replace(/\s+/g, ' ').trim();
  const now = Object.keys(c.words).map(tidy), later = Object.keys(c.afterTap).map(tidy), pictures = Object.entries(c.pictures);
  const words = new Map(Object.entries({ ...c.words, ...c.afterTap }).map(([a, b]) => [tidy(a), b]));
  const used = new Set(), missing = [];
  for (const [sel, html] of Object.entries(c.html)) { const el = document.querySelector(sel); if (el) el.innerHTML = html; else missing.push(sel); }
  for (const [sel, before] of Object.entries(c.move)) {
    const el = document.querySelector(sel), to = document.querySelector(before);
    if (el && to) to.before(el); else missing.push(`${sel} before ${before}`);
  }
  for (const sel of c.hide) { const all = document.querySelectorAll(sel); if (!all.length) missing.push(sel); all.forEach(el => { el.style.display = 'none'; }); }
  if (c.css) document.head.append(Object.assign(document.createElement('style'), { textContent: c.css }));
  const run = () => {
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const t = tidy(n.data);
      if (words.has(t)) { used.add(t); if (words.get(t) !== t) n.data = words.get(t); }
    }
    for (const img of document.images) for (const [from, to] of pictures) if (!img.src.startsWith('data:') && (img.src.includes(from) || img.srcset.includes(from))) {
      used.add(from); img.closest('picture')?.querySelectorAll('source').forEach(s => s.remove()); img.removeAttribute('srcset'); img.src = to;
    }
  };
  run();
  new MutationObserver(run).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['src', 'srcset'] });
  globalThis.neverShown = () => later.filter(k => !used.has(k));
  return [...missing, ...[...now, ...pictures.map(p => p[0])].filter(k => !used.has(k))];
}

/** Pure shot-aware timestamp selector: covers hook, every major shot midpoint, and end card within `count`. */
export function selectFilmTimestamps(dur, cuts = [], count = 10) {
  if (!dur || dur <= 0) return [];
  const start = Math.min(0.5, dur * 0.05);
  const end = Math.max(start, dur - 0.7);
  if (count <= 1) return [Number(start.toFixed(2))];
  if (count === 2) return [Number(start.toFixed(2)), Number(end.toFixed(2))];

  const cleanCuts = [...new Set(cuts.filter(c => Number.isFinite(c) && c > 0.6 && c < dur - 0.6))].sort((a, b) => a - b);
  const bounds = [0, ...cleanCuts, dur];
  const shots = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const a = bounds[i], b = bounds[i + 1];
    if (b - a >= 1.0) shots.push({ a, b, mid: (a + b) / 2, len: b - a });
  }

  const chosen = [start, end];
  const minGap = Math.max(0.75, Math.min(1.5, dur / (count * 2.2)));
  const addIfClear = t => {
    if (t <= start + 0.3 || t >= end - 0.3) return false;
    if (chosen.some(x => Math.abs(x - t) < minGap)) return false;
    chosen.push(t);
    return true;
  };

  const interiorBudget = count - 2;
  if (shots.length <= interiorBudget) {
    for (const s of shots) addIfClear(s.mid);
  } else {
    for (let k = 0; k < interiorBudget; k++) {
      const idx = Math.min(shots.length - 1, Math.round(((k + 0.5) * shots.length) / interiorBudget - 0.5));
      addIfClear(shots[idx].mid);
    }
    for (const s of [...shots].sort((x, y) => y.len - x.len)) {
      if (chosen.length >= count) break;
      addIfClear(s.mid);
    }
  }

  while (chosen.length < count) {
    chosen.sort((a, b) => a - b);
    let bestGap = 0, bestMid = null;
    for (let i = 0; i < chosen.length - 1; i++) {
      const g = chosen[i + 1] - chosen[i];
      if (g > bestGap) { bestGap = g; bestMid = (chosen[i] + chosen[i + 1]) / 2; }
    }
    if (bestMid === null || bestGap < 0.8) break;
    chosen.push(bestMid);
  }

  return chosen.sort((a, b) => a - b).map(t => Number(t.toFixed(2)));
}

function detectFilmCuts(mp4Path) {
  const sc = spawnSync('ffmpeg', ['-v', 'info', '-i', mp4Path, '-vf', 'scdet=threshold=12', '-f', 'null', '-'], {
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 32e6,
  });
  const cuts = [];
  for (const m of String(sc.stderr || '').matchAll(/lavfi\.scd\.time:\s*([0-9.]+)/g)) {
    const t = Number(m[1]);
    if (t > 0.3 && (!cuts.length || t - cuts.at(-1) >= 0.4)) cuts.push(t);
  }
  return cuts;
}

function extractFilmFrames(mp4Path, out, count) {
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', mp4Path], { encoding: 'utf8', windowsHide: true }));
  const dur = Number(probe.format?.duration || 0);
  if (!dur || dur <= 0) throw new Error(`Could not read video duration for ${mp4Path}`);
  const cuts = detectFilmCuts(mp4Path);
  const stamps = selectFilmTimestamps(dur, cuts, count);
  const files = [];
  for (let i = 0; i < stamps.length; i++) {
    const t = stamps[i];
    const secTag = String(Math.round(t)).padStart(2, '0');
    const name = `frame-${String(i + 1).padStart(2, '0')}-${secTag}s.jpg`;
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', t.toFixed(3), '-i', mp4Path, '-frames:v', '1', '-q:v', '3', join(out, name)], { windowsHide: true });
    files.push(name);
  }
  return files;
}

async function captureLanding(url, out) {
  const pw = playwright();
  const browser = await open(pw);
  try {
    const { defaultBrowserType, ...phone } = pw.devices['iPhone 13'];
    const context = await browser.newContext({ ...phone, deviceScaleFactor: 2 });
    await context.route('**/*', route => ['GET', 'HEAD', 'OPTIONS'].includes(route.request().method()) ? route.continue() : route.abort());
    const page = await context.newPage();
    const response = await page.goto(url, { waitUntil: 'load', timeout: 40000 });
    if (!response?.ok()) throw new Error(`The landing page answered ${response?.status()}.`);
    await page.waitForTimeout(2000);
    const files = [];
    const height = page.viewportSize().height;
    for (let i = 1, y = 0; i <= 2; i++) {
      await page.evaluate(top => scrollTo(0, top), y);
      await page.waitForTimeout(500);
      const name = `landing-${String(i).padStart(2, '0')}.jpg`;
      await page.screenshot({ path: join(out, name), type: 'jpeg', quality: 80 });
      files.push(name);
      if (y + height >= await page.evaluate(() => document.documentElement.scrollHeight)) break;
      y += height - 140;
    }
    return files;
  } finally { await browser.close(); }
}

async function main() {
  const o = options(process.argv.slice(2));
  const out = resolve(o.out);
  mkdirSync(out, { recursive: true });
  if (readdirSync(out).length) throw new Error(`${out} is not empty. The reader must see only this page, so use a new folder.`);
  if (o.film) {
    const words = readFileSync(o.words, 'utf8').trim();
    if (!words) throw new Error(`${o.words} is empty.`);
    writeFileSync(join(out, 'words.txt'), `${words}\n`);
    const frameFiles = extractFilmFrames(resolve(o.film), out, o.frames);
    const landingFiles = o.landing ? await captureLanding(o.landing, out) : [];
    writeFileSync(join(out, 'ASK.md'), askFilm(frameFiles, landingFiles));
    console.log(`${frameFiles.length} frames${landingFiles.length ? `, ${landingFiles.length} landing screens` : ''}, ${words.split(/\s+/).length} words and ASK.md in ${out}.`);
    return;
  }
  if (o.words) {
    const words = readFileSync(o.words, 'utf8').trim();
    if (!words) throw new Error(`${o.words} is empty.`);
    writeFileSync(join(out, 'words.txt'), `${words}\n`); writeFileSync(join(out, 'ASK.md'), askWords());
    console.log(`${words.split(/\s+/).length} words and ASK.md in ${out}.`);
    return;
  }
  const patch = o.try ? changes(o.try) : null;
  const pw = playwright();
  const browser = await open(pw);
  try {
    const { defaultBrowserType, ...phone } = pw.devices['iPhone 13'];
    const context = await browser.newContext(o.desktop ? { viewport: { width: 1366, height: 768 } } : { ...phone, deviceScaleFactor: 2 });
    let blocked = 0;
    await context.route('**/*', route => {
      if (['GET', 'HEAD', 'OPTIONS'].includes(route.request().method())) return route.continue();
      blocked++; return route.abort();
    });
    const page = await context.newPage();
    const response = await page.goto(o.url, { waitUntil: 'load', timeout: 40000 });
    if (!response?.ok()) throw new Error(`The page answered ${response?.status()}.`);
    await page.waitForTimeout(2000);
    const dress = async () => {
      if (!patch) return;
      const missing = await page.evaluate(applyChanges, patch);
      if (missing.length) throw new Error(`Not on the page, so nothing was tested: ${missing.map(m => `"${m}"`).join(', ')}`);
      await page.waitForTimeout(500);
    };
    await dress();
    const files = [];
    const shot = async name => { await page.screenshot({ path: join(out, name), type: 'jpeg', quality: 80 }); files.push(name); };
    const height = page.viewportSize().height;
    for (let i = 1, y = 0; i <= 10; i++) {
      await page.evaluate(top => scrollTo(0, top), y);
      await page.waitForTimeout(600);
      await shot(`screen-${String(i).padStart(2, '0')}.jpg`);
      if (y + height >= await page.evaluate(() => document.documentElement.scrollHeight)) break;
      y += height - 140;
    }
    let where = 0;
    for (const [i, words] of o.taps.entries()) {
      const button = page.getByRole('button', { name: words }).or(page.getByRole('link', { name: words })).first();
      if (!await button.count()) throw new Error(`Nothing to tap says "${words}".`);
      await button.scrollIntoViewIfNeeded(); await button.click({ timeout: 10000 });
      await page.waitForTimeout(1200);
      await shot(`tap-${i + 1}-${slug(words)}.jpg`); // exactly what is on screen: no scrolling to help the page
      where = await page.evaluate(() => scrollY);
    }
    const unseen = patch ? await page.evaluate(all => globalThis.neverShown?.() ?? all, Object.keys(patch.afterTap)) : [];
    if (unseen.length) throw new Error(`Never appeared after the taps, so nothing was tested: ${unseen.map(m => `"${m}"`).join(', ')}`);
    if (o.taps.length) {
      await page.goto(o.url, { waitUntil: 'load', timeout: 40000 }); await page.waitForTimeout(1500);
      await dress();
      await page.evaluate(top => scrollTo(0, top), where); await page.waitForTimeout(600);
      await shot('back.jpg');
    }
    writeFileSync(join(out, 'ASK.md'), ask(files));
    console.log(`${files.length} pictures and ASK.md in ${out}. ${blocked} writes to the site blocked.`);
  } finally { await browser.close(); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
