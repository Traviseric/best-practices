---
name: last-mile
description: >-
  Test a real multi-step handoff end to end through two blind strangers who see only what promised it, what the person
  did, and what actually arrived on the other side. Use before calling any signup, claim, purchase, search, email, ad
  funnel, or cross-surface workflow done. Trigger: "test the handoff", "last mile", "did it actually arrive",
  "end-to-end common sense", or whenever a feature crosses a seam (ad -> page -> signup -> email/admin/result).
---

# Last Mile

A page can make sense on its own and still fail the moment a person actually follows it.

`common-sense` tests one surface at a time. `last-mile` tests the **chain**: the promise that pulled the person in, the
ordinary thing they typed or tapped, and what actually arrived on the other side of the handoff (the next screen, the
email in their inbox, the owner dashboard, the search results, the confirmation).

**Why single-screen checks and unit tests miss this:**
- **Blank arrival:** A user claims their free page and lands on a dashboard with no report generated because an upstream ID was empty.
- **Wrong-data arrival:** A bakery owner asks for an oven grant and gets satellite and medical grants at 74% alongside hundreds of closed listings.
- **Cross-hop contradiction:** Screen 1 says "order, photo, and rate"; the signup screen after the tap says "just tap Check in."
- **Silent drop / fake finish:** A tap returns `200` or says "Saved" when nothing persisted or no confirmation arrived.
- **Fixture illusion:** Everything works for hand-seeded test accounts and breaks for a cold arrival.

## How to run it

All commands below use paths relative to this skill folder (`skills/last-mile/`). They require Node 18+; URL and local HTML rendering require Playwright installed in your project (`npm install -D playwright && npx playwright install chromium`); blind readers invoke the `claude` CLI on your subscription with API keys stripped.

1. **Pick one ordinary person and write `hops.json`.** Never use an admin account or a pre-seeded fixture. Describe each
   real step in order: the promise (ad, email, QR, button), the action (form input or tap), and the actual arrival
   (rendered destination page, rendered HTML email, or real output).

   ```json
   {
     "hops": [
       { "label": "The post you saw on social media", "text": "Enter the weekend burger challenge to win a hotel stay..." },
       { "label": "The page the link opened", "url": "https://example.com/prizes", "screens": 2 },
       { "label": "Right after tapping Play free", "url": "https://example.com/prizes", "tap": "Play free", "screens": 2 },
       { "label": "The welcome email that arrived", "html": "path/to/rendered-welcome.html", "screens": 2 }
     ]
   }
   ```

   Each hop takes a plain `label` (never internal jargon or worries) and one source:
   - `url`: live or local URL. Optional `tap` (visible button/link text or selector), `taps` (array of taps),
     `fill` (`{ "selector": "value" }`), `waitText`, `waitMs`, `screens` (1-6 phone screens, default 2), `desktop: true`,
     `returnAfter: true`. Non-GET writes are blocked by default; set `allowWrites: true` only on safe read/search submits
     or isolated staging flows.
   - `html`: path to a local `.html` file (e.g., an email or receipt rendered from real code), captured at 390px phone width.
   - `file`: path to an existing `.jpg`/`.png`/`.webp` image or `.txt` copy file.
   - `text`: inline plain text (ad copy, SMS, voice transcript, email text).

2. **Capture the chain and look at every picture yourself first:**

   ```sh
   node scripts/handoff.mjs hops.json --out <new empty folder>
   ```

3. **Ask two blind strangers** (separate sterile Claude CLI sessions, zero project docs/hooks/memory, API keys stripped):

   ```sh
   node scripts/handoff.mjs --read <folder> --as "You go out for burgers and drinks on weekends." --receipt <receipt.json>
   ```

   They answer six plain questions and end with **`Delivered`**, **`Partly`**, or **`Broken`**.
   `--receipt` writes a hash-bound `last-mile-receipt/v1` JSON binding the exact captured artifacts to both blind verdicts.

4. **Verify a receipt before shipping or sending:**

   ```sh
   node scripts/handoff.mjs --verify <receipt.json> [--folder <folder>] [--max-age-days 30]
   ```

   Exits `0` only if the receipt is untampered, fresh, matches the captured artifacts, and scored **`2/2 delivered`**.

## Rule of steel

If the arrival itself is **`Broken`** (blank, wrong data, dead link, missing confirmation/email), **stop editing words
and fix the handoff or backend first.** Better words at Hop 1 only sell a broken Hop 3 harder. After fixing, run a fresh
capture and two NEW blind strangers.

Pair with `definition-of-done` when marking a flow complete: a passing unit test proves `BUILT`; a verified `2/2 delivered` handoff across real screens proves `WORKS` for a cold visitor.

## Do not

- Test with a pre-seeded VIP account or admin view and call it a customer handoff.
- Mock the destination response, email body, or database result.
- Mention bugs, worries, or internal system names in hop labels or `--as`.
- Use an in-session subagent to play the blind stranger (hooks and inherited context leak what you expect).

---

Provenance: ported from a private operating system on 2026-12-30; the update path is this repository at github.com/Traviseric/best-practices.

Next: `skills/definition-of-done/SKILL.md` (https://github.com/Traviseric/best-practices/blob/main/skills/definition-of-done/SKILL.md).
