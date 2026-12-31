#!/usr/bin/env node
// Two strangers read a folder made by look.mjs. Each is a separate Claude session that starts with nothing of yours:
// no project instructions, no hooks, no memory, no skills, and a working folder with only the pictures or the words.
//
//   node scripts/read.mjs <folder> [<folder>...] [--as "You run a small flower shop."] [--model sonnet]
//
// --as: the person the page is for, when that is not just anybody. A van driver reading a page for shop owners says "not
// for me" and tells you nothing. Say who they are and what their day is like, never what the page is or what worries you.
//
// Do not use an in-session subagent for this. Hooks and inherited instructions leak what you are worried about.
// Runs on the Claude CLI subscription. API keys are removed from the reader's environment. Writes <folder>.readers.md.
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PEOPLE = [
  'You are 38 and drive a delivery van. You are on your lunch break, looking at your phone, mildly curious.',
  'You are 61. You use your phone for texts and photos, and you have little patience for things that waste your time.',
];

/** Who reads: anybody, or two people of the kind the page is for. */
export function people(who) {
  if (who === undefined) return PEOPLE;
  if (!/^You /.test(who ?? '')) throw new Error('--as describes the reader and starts with "You", like "You run a small flower shop."');
  return [`${who} You are 38, on a short break, looking at your phone, mildly curious.`, `${who} You are 61 and have little patience for things that waste your time.`];
}

export const verdict = text => /(makes no sense|sort of|makes sense)[."*\s]*$/i.exec(text.trim())?.[1].toLowerCase() ?? 'no verdict';

export function readerEnv(env = process.env) {
  return Object.fromEntries(Object.entries(env).filter(([k]) => !/^(ANTHROPIC|OPENAI|GEMINI)_|API_?KEY|AUTH_TOKEN|^CLAUDE(CODE$|_CODE_)/i.test(k)));
}

function ask(folder, person, model) {
  return new Promise(done => {
    const sysPrompt = `${person.replace(/"/g, "'")} You are not an assistant and you know nothing about whoever made this.`;
    const isWin = process.platform === 'win32';
    const args = ['-p', '--safe-mode', '--strict-mcp-config', '--tools', 'Read', '--allowedTools', 'Read', '--no-session-persistence', '--model', model,
      '--system-prompt', isWin ? `"${sysPrompt}"` : sysPrompt];
    const child = spawn('claude', args, { cwd: folder, shell: isWin, windowsHide: true, env: readerEnv() });
    let out = '', err = '';
    child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { err += d; });
    const timer = setTimeout(() => child.kill(), 240000);
    child.on('error', e => { clearTimeout(timer); done({ ok: false, text: e.message }); });
    child.on('close', code => { clearTimeout(timer); done({ ok: code === 0 && out.trim().length > 200, text: (out || err).trim() }); });
    child.stdin.end('Read ASK.md in this folder and do what it says. Look at every file it names. Answer in under 400 words, numbered as asked.');
  });
}

async function readFolder(source, model, readers) {
  // A plain folder name, so not even the path gives a hint.
  const folder = mkdtempSync(join(tmpdir(), 'phone-'));
  try {
    for (const f of readdirSync(source)) copyFileSync(join(source, f), join(folder, f));
    const answers = await Promise.all(readers.map(p => ask(folder, p, model)));
    const file = `${source}.readers.md`;
    writeFileSync(file, answers.map((a, i) => `## Reader ${i + 1}\n\n${readers[i]}\n\n${a.ok ? a.text : `DID NOT ANSWER: ${a.text.slice(0, 400)}`}\n`).join('\n'));
    return `${basename(source)}: ${answers.map(a => a.ok ? verdict(a.text) : 'did not answer').join(' / ')}  ->  ${file}`;
  } finally { rmSync(folder, { recursive: true, force: true }); }
}

async function main() {
  const argv = process.argv.slice(2);
  const who = argv.indexOf('--as');
  const readers = people(who >= 0 ? argv.splice(who, 2)[1] ?? '' : undefined);
  const at = argv.indexOf('--model');
  const model = at >= 0 ? argv.splice(at, 2)[1] : 'sonnet';
  if (!/^[a-z0-9.-]+$/i.test(model || '') || !argv.length) throw new Error('Usage: read.mjs <folder made by look.mjs>... [--as "You ..."] [--model sonnet]');
  const folders = argv.map(f => resolve(f));
  for (const f of folders) if (!existsSync(join(f, 'ASK.md')) || !readFileSync(join(f, 'ASK.md'), 'utf8').trim()) throw new Error(`${f} has no ASK.md. Run look.mjs first.`);
  const waiting = [...folders];
  await Promise.all(Array.from({ length: 3 }, async () => { while (waiting.length) console.log(await readFolder(waiting.shift(), model, readers)); }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
