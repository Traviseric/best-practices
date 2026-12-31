# A whole draft never converges against a critic

Written September 2026, from a multi-scene script pipeline pairing a writer agent with an
independent LLM fact-checker.

## What happened

The pipeline generated a 14-scene script from verified source excerpts, then handed the draft to
an independent fact-checker model. On failure, the writer rewrote the whole script against the
findings and sent it back for a full re-review.

Four live runs, four rejections. Finding counts per round went `6 -> 3 -> 1`, then `3 -> 1 -> 3`,
then `4 -> 5`. Each rewrite fixed what was flagged and introduced a small new stretch somewhere
else, and each full re-review read all fourteen scenes again and caught it. One fix even
reintroduced an error that had been fixed two rounds earlier.

The fifth run changed one thing: after one full review, scenes that passed were **locked**. Only
flagged scenes were rewritten, and only rewritten scenes were re-reviewed. Flagged counts went
`3 -> 1 -> 1 -> 1 -> 0`. Passed.

## The observation

A strict, non-deterministic critic reading a whole artifact is a sampler: each read draws a
fresh subset of objections from a large pool of defensible ones. A whole-artifact rewrite
resamples the writer too. Two samplers aimed at each other do not converge; they random-walk.

Locking what has passed changes the math. The open set can only shrink, which is the property a
loop needs in order to terminate.

Three smaller lessons from the same week point the same way:

- **Every rewrite must carry forward every earlier finding**, or the writer reintroduces bugs
  that were already solved two rounds ago.
- **Two strict checkers will contradict each other.** When the LLM critic asked for a ballpark
  date and the deterministic source gate rejected that date because the source never printed it,
  the right move was keeping both strict and cutting the claim, not loosening either check.
- **The writer's background knowledge is the main source of rejected claims.** True details the
  model knows from pretraining (version numbers, study details) still fail a source-bound check
  if the excerpt never states them.

The same sampling noise showed up in pairwise visual judging: a winner flipped when only the
label order (A vs B) changed. Two passes with reversed order is the cheap version of the same
humility.

## The mechanism it produced

A simple rule for any agent loop with an LLM critic (scripts, landing pages, code review, specs):

1. Review the whole artifact once.
2. Lock every section that passed.
3. Rewrite and re-review only the flagged sections, passing all prior findings forward.
4. Cap rounds; if two rounds do not shrink the open set, stop and surface the blocker.

---

Provenance: ported from a private operating system's philosophy register on 2026-12-30; the update path is this repository at github.com/Traviseric/best-practices.

Next: `philosophy/the-silent-seam.md`.
