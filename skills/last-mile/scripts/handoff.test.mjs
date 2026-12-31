// node --test skills/last-mile/scripts/handoff.test.mjs   No browser or network needed.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  askHandoff,
  buildHandoffReceipt,
  HANDOFF_SCHEMA,
  handoffVerdict,
  hashFolder,
  parseReadersMarkdown,
  people,
  readerEnv,
  validateHops,
  verifyHandoffReceipt,
} from './handoff.mjs';

test('validateHops requires at least 2 hops, plain labels, and one source per hop', () => {
  assert.throws(() => validateHops({ hops: [{ label: 'Only one', text: 'hi' }] }), /at least 2/);
  assert.throws(() => validateHops({ hops: [{ label: '', text: 'a' }, { label: 'b', text: 'b' }] }), /label/);
  assert.throws(() => validateHops({ hops: [{ label: 'a', text: 'a', url: 'https://example.com' }, { label: 'b', text: 'b' }] }), /exactly one/);
  const ok = validateHops({
    hops: [
      { label: 'Ad you saw', text: 'Free weekend challenge' },
      { label: 'Page that opened', url: 'https://example.com/challenge', screens: 2 },
    ],
  });
  assert.equal(ok.length, 2);
  assert.equal(ok[0].source, 'text');
  assert.equal(ok[1].source, 'url');
});

test('askHandoff lists every hop in order and ends with Delivered / Partly / Broken', () => {
  const prompt = askHandoff([
    { label: 'The ad', files: ['hop-01-the-ad.txt'] },
    { label: 'What arrived', files: ['hop-02-what-arrived-01.jpg', 'hop-02-what-arrived-02.jpg'] },
  ]);
  assert.match(prompt, /1\. The ad: hop-01-the-ad\.txt/);
  assert.match(prompt, /2\. What arrived: hop-02-what-arrived-01\.jpg, hop-02-what-arrived-02\.jpg/);
  assert.match(prompt, /"Delivered", "Partly" or "Broken"/);
});

test('handoffVerdict and parseReadersMarkdown parse bold/plain verdicts accurately', () => {
  assert.equal(handoffVerdict('All good.\n\n**Delivered**'), 'delivered');
  assert.equal(handoffVerdict('Missing email.\n\nPartly.'), 'partly');
  assert.equal(handoffVerdict('Shows irrelevant grants for an oven.\n\nBroken'), 'broken');
  const md = [
    '## Reader 1\n\nYou run a bakery. You are 38.\n\n1. Expected oven grants.\n\n**Delivered**',
    '## Reader 2\n\nYou run a bakery. You are 61.\n\n1. Expected oven grants.\n\nBroken',
  ].join('\n\n');
  const parsed = parseReadersMarkdown(md);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].verdict, 'delivered');
  assert.equal(parsed[1].verdict, 'broken');
});

test('buildHandoffReceipt and verifyHandoffReceipt enforce 2/2 delivered, hash binding, tamper checks, and freshness', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lm-test-'));
  try {
    writeFileSync(join(dir, 'hop-01-ad.txt'), 'Win a weekend getaway\n');
    writeFileSync(join(dir, 'hop-02-page.jpg'), Buffer.from([1, 2, 3, 4]));
    writeFileSync(join(dir, 'ASK.md'), 'ignored by content hash');
    const sha = hashFolder(dir);
    const now = Date.parse('2026-12-30T18:00:00Z');
    const r = buildHandoffReceipt({
      target: 'promo-funnel',
      as: 'You go out for dinner on weekends.',
      contentSha256: sha,
      hops: ['The ad: hop-01-ad.txt', 'The page: hop-02-page.jpg'],
      checkedAt: '2026-12-30T17:00:00Z',
      readers: [
        { reader: 1, persona: 'P1', answer: 'Got it.\n\nDelivered' },
        { reader: 2, persona: 'P2', answer: 'Worked cleanly.\n\n**Delivered**' },
      ],
    });
    assert.equal(r.schema, HANDOFF_SCHEMA);
    assert.equal(r.delivered, true);
    assert.equal(verifyHandoffReceipt(r, { expectedContentSha256: sha, nowMs: now }).ok, true);

    // Tampered content hash fails
    writeFileSync(join(dir, 'hop-01-ad.txt'), 'Changed promise\n');
    assert.equal(verifyHandoffReceipt(r, { expectedContentSha256: hashFolder(dir), nowMs: now }).ok, false);

    // Tampered receipt body fails
    const tampered = { ...r, target: 'other' };
    assert.equal(verifyHandoffReceipt(tampered, { nowMs: now }).ok, false);

    // Non-delivered verdict fails even if receipt_sha256 is recomputed
    const broken = buildHandoffReceipt({
      target: 'promo-funnel',
      contentSha256: sha,
      checkedAt: '2026-12-30T17:00:00Z',
      readers: [
        { reader: 1, persona: 'P1', answer: 'Delivered' },
        { reader: 2, persona: 'P2', answer: 'Empty screen.\n\nBroken' },
      ],
    });
    assert.equal(broken.delivered, false);
    assert.equal(verifyHandoffReceipt(broken, { nowMs: now }).ok, false);

    // Stale receipt fails
    assert.equal(verifyHandoffReceipt(r, { maxAgeDays: 7, nowMs: now + 10 * 86_400_000 }).ok, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('people rejects --as not starting with You and readerEnv strips provider keys', () => {
  assert.throws(() => people('a local diner'), /starts with "You"/);
  assert.equal(people('You run a small bakery.').length, 2);
  assert.deepEqual(
    readerEnv({ PATH: 'p', ANTHROPIC_API_KEY: 'a', OPENAI_API_KEY: 'b', GEMINI_API_KEY: 'c', CLAUDECODE: '1' }),
    { PATH: 'p' },
  );
});
