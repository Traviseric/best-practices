# Every rule earns its keep or dies on a date

Written September to December 2026, from auditing hundreds of standing agent rules, hooks, and
skills across changing model generations.

## The observation

A rule or guard is always written at peak fear, right after an incident. It is priced at that
moment and never repriced. Its benefit belonged to the past; its tax is paid by every future
session forever -- in context tokens, slower loops, and false blocks.

Three things happen in every mature AI setup that never prunes:

1. **Guards outlive the model weakness that earned them.** A rule written to stop an older model
   from mangling a file or skipping a step stays in `CLAUDE.md` long after newer models do the
   right thing natively. Like century-old laws still governing modern technology, rules pile up
   and almost never get deleted.
2. **Rules are never counted.** Most teams have zero record of how often a hook or skill caught
   a real defect versus how often it blocked legitimate work or tied the bare model. Without
   those two numbers, pruning becomes taste -- and taste loses to fear every time.
3. **False blocks corrode the whole estate.** In one private audit, a prose-scanning hook blocked
   commits four times in a single week for quoting its own examples inside an incident report --
   zero true catches, hours of friction. Across the full estate, hundreds of shadow gates sat
   past their sunset dates.

## What our own benchmark showed

In December 2026 we ran 274 A/B sessions comparing 14 of our own skills against bare models
([docs/receipts/2026-12-30-skill-benchmark.md](../docs/receipts/2026-12-30-skill-benchmark.md)):

- **8 of 14 skills tied the plain model** on small self-contained jobs.
- Pure advice ("be careful", "use your own material") produced zero measurable gain.
- The skills that won -- even against a frontier model -- were the ones that **forced an action
  the model skips**: taking real screenshots, spawning isolated blind readers, checking old rules
  against live code, or verifying a deterministic diff/hash.

## The mechanism it produced

1. **Every guard carries its incident, its authority, and a sunset date.** If it catches nothing
   inside its window, it expires unless re-justified by a real catch.
2. **Run `skills/friction-audit` on your own rules** to delete caution and workarounds that
   outlived their hazard.
3. **Re-benchmark skills on every major model drop** and publish Retirement Notes when the base
   model catches up. Retiring a rule is not admitting a mistake; it is proof the system is
   optimizing for results instead of accumulating folklore.

---

Provenance: distilled from a private guard-lifecycle spec and benchmark on 2026-12-30; the update path is this repository at github.com/Traviseric/best-practices.

Next: `skills/last-mile/SKILL.md`.
