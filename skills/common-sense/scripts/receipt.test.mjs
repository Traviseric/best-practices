// node --test skills/common-sense/scripts/receipt.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  buildReceipt,
  hashContent,
  parseReadersMarkdown,
  RECEIPT_SCHEMA,
  validateRunOptions,
  verifyReceipt,
} from './receipt.mjs';

const TWO_CLEAR_MD = `## Reader 1

You run a small flower shop. You are 38, on a short break.

1. A free listing page for my flower shop on a local directory.
9. Nothing missing.

Makes sense

## Reader 2

You run a small flower shop. You are 61 and have little patience.

1. They built a free listing page for my shop and let me claim it or remove photos.
9. Clear enough.

Makes sense.
`;

const ONE_SORT_OF_MD = `## Reader 1

You run a small flower shop. You are 38.

1. Clear page.

Makes sense

## Reader 2

You run a small flower shop. You are 61.

1. Never says what the directory is or whether it costs money.

Sort of
`;

test('parseReadersMarkdown + buildReceipt + verifyReceipt clear only on 2/2 makes sense', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cs-rec-'));
  try {
    const wordsFile = join(dir, 'letter.txt');
    writeFileSync(wordsFile, 'Hi team, your shop listing page is free for good.\n', 'utf8');
    const sha = hashContent({ wordsFile });
    const readers = parseReadersMarkdown(TWO_CLEAR_MD);
    assert.equal(readers.length, 2);
    assert.deepEqual(readers.map((r) => r.verdict), ['makes sense', 'makes sense']);

    const receipt = buildReceipt({
      kind: 'words',
      target: 'claim-letter-v6',
      as: 'You run a small flower shop.',
      contentSha256: sha,
      readers,
      checkedAt: '2026-12-30T17:00:00Z',
    });
    assert.equal(receipt.schema, RECEIPT_SCHEMA);
    assert.equal(receipt.clear, true);

    const ok = verifyReceipt(receipt, {
      expectedContentSha256: sha,
      nowMs: Date.parse('2026-12-30T17:30:00Z'),
    });
    assert.equal(ok.ok, true, ok.reasons.join('; '));

    // Changing one character invalidates the receipt immediately.
    writeFileSync(wordsFile, 'Hi team, your shop listing page is free for good!\n', 'utf8');
    const changed = verifyReceipt(receipt, {
      expectedContentSha256: hashContent({ wordsFile }),
      nowMs: Date.parse('2026-12-30T17:30:00Z'),
    });
    assert.equal(changed.ok, false);
    assert.ok(changed.reasons.some((r) => /content_sha256 mismatch/i.test(r)));

    // Tampering with the receipt JSON fails hash verification.
    const tampered = { ...receipt, target: 'other-letter' };
    const badHash = verifyReceipt(tampered, { expectedContentSha256: sha, nowMs: Date.parse('2026-12-30T17:30:00Z') });
    assert.equal(badHash.ok, false);
    assert.ok(badHash.reasons.some((r) => /receipt_sha256 mismatch/i.test(r)));

    // Stale receipts past maxAgeDays are refused.
    const stale = verifyReceipt(receipt, {
      expectedContentSha256: sha,
      maxAgeDays: 14,
      nowMs: Date.parse('2027-01-20T17:30:00Z'),
    });
    assert.equal(stale.ok, false);
    assert.ok(stale.reasons.some((r) => /older than 14 days/i.test(r)));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a single "sort of" or "did not answer" holds the receipt fail-closed', () => {
  const sha = 'a'.repeat(64);
  const readers = parseReadersMarkdown(ONE_SORT_OF_MD);
  const receipt = buildReceipt({
    kind: 'words',
    target: 'draft-letter',
    contentSha256: sha,
    readers,
    checkedAt: '2026-12-30T17:00:00Z',
  });
  assert.equal(receipt.clear, false);
  assert.deepEqual(receipt.verdicts, ['makes sense', 'sort of']);

  const res = verifyReceipt(receipt, { expectedContentSha256: sha, nowMs: Date.parse('2026-12-30T17:30:00Z') });
  assert.equal(res.ok, false);
  assert.ok(res.reasons.some((r) => /did not say "makes sense"/i.test(r)));
});

test('hashContent hashes folder artifacts deterministically and ignores ASK.md', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cs-dir-'));
  try {
    writeFileSync(join(dir, 'ASK.md'), 'version 1');
    writeFileSync(join(dir, 'screen-01.jpg'), 'img-bytes');
    const h1 = hashContent({ folder: dir });
    writeFileSync(join(dir, 'ASK.md'), 'version 2');
    assert.equal(hashContent({ folder: dir }), h1);
    writeFileSync(join(dir, 'screen-01.jpg'), 'img-bytes-changed');
    assert.notEqual(hashContent({ folder: dir }), h1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('validateRunOptions requires --tap or --no-tap-needed for --run --url so interactive pages cannot skip tap checks', () => {
  assert.throws(
    () => validateRunOptions({ mode: 'run', url: 'https://example.com/kit', taps: [], noTapNeeded: false }),
    /--tap/,
  );
  assert.doesNotThrow(() => validateRunOptions({ mode: 'run', url: 'https://example.com/kit', taps: ['Get the folder, free'], noTapNeeded: false }));
  assert.doesNotThrow(() => validateRunOptions({ mode: 'run', url: 'https://example.com/essay', taps: [], noTapNeeded: true }));
});
