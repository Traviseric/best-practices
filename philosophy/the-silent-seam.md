# The silent seam

Written September 2026, from a single session that set out to fix one email address and uncovered
four production defects -- every one of them in a boundary, and every one of them quiet.

## The observation

The last mile lives in the seam. Not in any component, in the join between two of them.

Every defect found that day had the same shape. A mail adapter passed its tests. The database
table passed its migrations. Yet the table carried an older `CHECK` constraint that rejected the
adapter's own provider key. Both halves were green. Nothing passed between them. Customer
notifications had been leaving under the wrong sender for months, and no board anywhere was red.

The same pattern repeated across the stack:
- **Contract skew:** one side emits a value narrower or wider than the other side accepts.
- **Far-side transformation:** a third-party provider returns `200 OK` and silently rewrites the
  `From` address or drops an unknown field.
- **Duplicated facts without a reconciler:** the same owner email spelled one way in auth and
  another way in notifications, silently dropping mail.
- **Absence read as a value:** a stale deployment omitted a new JSON field; the reader defaulted
  missing to `absent` and reported a working customer route as unconfigured.
- **Asymmetric acknowledgement:** the caller gets HTTP 200 and a queue row and marks itself done,
  while the far side never acted.

## Why mocks cannot catch seams

A component has a file. A seam sits between two files, often in two repositories, and an agent
works inside one repository at a time.

Worse is how we test across boundaries: we mock the other side. **A mock is a copy of your own
assumption about the far side, so it can only confirm you.** It cannot fail in the one way that
matters. In the `CHECK` constraint bug, every unit test mocked the database with the assumption
that the provider key was accepted -- the exact assumption that was false.

## Why every remaining seam bug is quiet

A seam that fails loudly gets fixed the same afternoon. What accumulates is the population that
says nothing: the queued message that never leaves, the misspelled address that never bounces
into a dashboard anyone reads, the stale key logging 401s into an unmonitored stream.

Seam breakage and quiet failure are the same phenomenon seen twice. It is the survivorship curve
of bugs: everything that screamed has already been removed by ordinary attention, and what is
left is everything that learned to whisper.

## The mechanism it produced

1. **Cross the boundary for real and read back from the far side.** Never accept "we enqueued
   it" or a mocked status code as proof. Read the actual destination (rendered screen, arrived
   email, database row, provider receipt).
2. **Treat absence as loud.** A boundary with no fresh readback is `UNKNOWN`, never green.
3. **Test chains end to end as a stranger.** That is why `skills/last-mile` exists beside
   `skills/common-sense`: a single screen can look clear while the handoff behind its button
   arrives blank, wrong, or broken.

---

Provenance: ported from a private operating system's philosophy register on 2026-12-30; the update path is this repository at github.com/Traviseric/best-practices.

Next: `philosophy/every-rule-earns-its-keep-or-dies.md`.
