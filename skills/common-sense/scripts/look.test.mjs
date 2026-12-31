// node --test skills/common-sense/scripts/look.test.mjs   No browser or network needed.
import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PEOPLE, people, readerEnv, verdict } from './read.mjs';
import { ask, askFilm, askWords, changes, FILM_LANDING_QUESTION, FILM_QUESTIONS, options, QUESTIONS, selectFilmTimestamps, WORD_QUESTIONS } from './look.mjs';

test('reads the page, the folder and every tap', () => {
  assert.deepEqual(options(['https://example.com/x', '--out', 'f', '--tap', 'Join', '--tap', 'Save it', '--desktop']),
    { url: 'https://example.com/x', out: 'f', taps: ['Join', 'Save it'], desktop: true, words: null, film: null, frames: 10, landing: null, try: null });
});

test('stops on a missing folder, an empty tap or a word it does not know', () => {
  assert.throws(() => options(['https://example.com/x']), /Usage/);
  assert.throws(() => options(['https://example.com/x', '--out', 'f', '--tap']), /Usage/);
  assert.throws(() => options(['https://example.com/x', '--out', 'f', '--write']), /Do not know/);
});

test('a page for shop owners is read by shop owners', () => {
  assert.equal(people(undefined), PEOPLE);
  assert.ok(people('You run a small flower shop.').every(p => p.startsWith('You run a small flower shop.')));
  assert.throws(() => people('shop owner'), /starts with "You"/);
  assert.throws(() => people(''), /starts with "You"/);
});

test('a trial change is read whole: a new picture travels with it, a misspelled part is refused', () => {
  const dir = mkdtempSync(join(tmpdir(), 'try-'));
  try {
    const file = join(dir, 'c.json');
    writeFileSync(join(dir, 'a.webp'), 'x');
    writeFileSync(file, JSON.stringify({ words: { old: 'new' }, pictures: { 'old.jpg': 'a.webp' } }));
    assert.deepEqual(changes(file), { words: { old: 'new' }, html: {}, move: {}, hide: [], css: '', afterTap: {}, pictures: { 'old.jpg': 'data:image/webp;base64,eA==' } });
    writeFileSync(file, JSON.stringify({ word: { old: 'new' } }));
    assert.throws(() => changes(file), /do not know word/);
    assert.throws(() => options(['https://example.com/x', '--out', 'f', '--try']), /changes file/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('takes a script or a page, never both', () => {
  assert.equal(options(['--words', 's.txt', '--out', 'f']).words, 's.txt');
  assert.throws(() => options(['https://example.com/x', '--words', 's.txt', '--out', 'f']), /Usage/);
  assert.throws(() => options(['--out', 'f', '--words']), /text file/);
  for (const q of WORD_QUESTIONS) assert.ok(askWords().includes(q));
  assert.doesNotMatch(askWords(), /pizza|dogs|https?:/i);
});

test('the reader gets the pictures and every question, and no hint about the page', () => {
  const text = ask(['screen-01.jpg', 'tap-1-join.jpg']);
  for (const q of QUESTIONS) assert.ok(text.includes(q));
  assert.ok(text.includes('screen-01.jpg, tap-1-join.jpg'));
  assert.doesNotMatch(text, /https?:/i);
});

test('a reader starts without API keys or this session, and its last line is the verdict', () => {
  assert.deepEqual(
    readerEnv({
      PATH: 'p',
      ANTHROPIC_API_KEY: 'x',
      GEMINI_API_KEY: 'x',
      CLAUDE_CODE_ENTRYPOINT: 'cli',
      CLAUDECODE: '1',
      OPENAI_API_KEY: 'x',
    }),
    { PATH: 'p' },
  );
  assert.equal(PEOPLE.length, 2);
  assert.equal(verdict('9. It makes sense to add a line.\n\n**Makes no sense**'), 'makes no sense');
  assert.equal(verdict('Sort of.'), 'sort of');
  assert.equal(verdict('It makes sense, but then I left'), 'no verdict');
});

test('film mode pairs key frames with words and optional landing page, with no company hints', () => {
  const o = options(['--film', 'cut.mp4', '--words', 's.txt', '--out', 'f', '--frames', '6', '--landing', 'https://example.com/b']);
  assert.equal(o.film, 'cut.mp4');
  assert.equal(o.words, 's.txt');
  assert.equal(o.frames, 6);
  assert.equal(o.landing, 'https://example.com/b');
  assert.throws(() => options(['--film', 'cut.mp4', '--out', 'f']), /also needs --words/);
  assert.throws(() => options(['--words', 's.txt', '--landing', 'https://example.com/b', '--out', 'f']), /only be used with --film/);
  assert.throws(() => options(['--film', 'cut.mp4', '--words', 's.txt', '--frames', '2', '--out', 'f']), /between 3 and 16/);
  const noLanding = askFilm(['frame-01.jpg', 'frame-02.jpg']);
  for (const q of FILM_QUESTIONS) assert.ok(noLanding.includes(q));
  assert.ok(!noLanding.includes(FILM_LANDING_QUESTION));
  assert.doesNotMatch(noLanding, /https?:/i);
  const withLanding = askFilm(['frame-01.jpg', 'frame-02.jpg'], ['landing-01.jpg']);
  assert.ok(withLanding.includes(FILM_LANDING_QUESTION));
  assert.ok(withLanding.includes('landing-01.jpg'));
});

test('scene-aware film timestamps always hit short interior shots instead of skipping them', () => {
  const stamps = selectFilmTimestamps(57.0, [9.2, 13.8, 19.0, 28.0, 35.7, 42.9, 51.0], 10);
  assert.equal(stamps.length, 10);
  assert.ok(stamps[0] <= 0.6, 'includes opening hook');
  assert.ok(stamps.at(-1) >= 56.0, 'includes end card');
  assert.ok(stamps.some(t => t >= 9.5 && t <= 13.5), `must sample inside BEFORE clip (9.2..13.8), got ${stamps}`);
  assert.ok(stamps.some(t => t >= 14.0 && t <= 18.8), `must sample inside AFTER clip (13.8..19.0), got ${stamps}`);
});
