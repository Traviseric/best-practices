---
name: common-sense
description: >-
  Make things a person who knows nothing about them can follow. Use before writing a page, script, caption, email, ad
  or post, to put the whole story in, and after, to see it through two blind strangers' eyes with hash-bound receipts.
  Trigger: "look at this with common sense", "does this make any sense", "what are you talking about", "give people the
  full picture", "step into the user's shoes", "inside joke", or before telling anyone a page, email, or video is good.
---

# Common Sense

You know too much. You have read the code, the plan, and the notes, so you see what the page was meant to say.
The person opening it sees only what is on the screen. This skill puts that person first, twice: before you make the
thing, and after.

**Incident (December 2026).** Asked about an event-picker page, an agent read the code and said it looked partly fixed.
A stranger opening the page saw "pick a game" with no explanation of what a game was, a photo of a man in a hoodie on
a winter-themed card, and a button that changed to "Saved" when nothing had been saved. Anyone looking at the rendered
screens would have caught all three in ten seconds.

Pairs with two siblings in this repo:
- `clarity-gate` runs fast simulated five-second and line-editor passes on a single draft.
- `last-mile` tests multi-step promise-to-arrival handoffs across pages, forms, and emails.
- **This skill captures real screens/words/frames, puts them in front of two truly blind reader sessions with zero project context, and binds their verdicts to the exact bytes they saw.**

## Before you make it: tell the whole story

You remember the story, so one line of it feels like all of it. The other person gets only the line.

> **What gets left:** "And there goes the pizza."
> **What the person needs:** "We were eating pizza, and we had our three dogs with us. We looked away for a second, and
> there goes the pizza."

What pizza? Goes where? The last line only lands because of what comes before it.

1. **Write down what the person knows when they arrive.** Usually nothing: not you, not the product, not what happened yesterday.
2. **Write what happened in order**, as you would tell a friend who was not there: who, where, what was going on, what changed, why it matters.
3. **Take your best line and ask what someone must already know for it to land.** Put that in before the line.
4. **Then cut.** Cut words, never the part that makes the next part make sense. Short on time means a smaller story told whole, not a big story with holes. A line borrowed from another draft brings its setup with it.
5. **More story, fewer words about you.** Out: disclaimers, internal IDs, how you built it. In: who, where, what happened, what they get. A picture can carry it, if it is a picture of the thing.

Check every "it", "he", "that", name, number, and joke. If the thing it points to is not on the page or already said, it is an inside joke.

## After: look at it as a stranger

All commands below use paths relative to this skill folder (`skills/common-sense/`). They require Node 18+; URL capture requires Playwright installed in your project (`npm install -D playwright && npx playwright install chromium`); video frame extraction requires `ffmpeg`/`ffprobe`; blind readers invoke the `claude` CLI on your subscription with API keys stripped.

1. **Take the pictures before you read anything.** No code, docs, commits, or old reviews first.

   ```sh
   node scripts/look.mjs <url> --out <new empty folder> --tap "words on the main button"
   ```

   It takes phone pictures from top to bottom, the screen right after each tap, and the page after leaving and coming back. It saves nothing on the site: every non-GET request is blocked. Add `--desktop` when people use it on a computer. For a letter, ad, print piece, or app, put pictures of the real thing in the folder yourself, in the order a person meets them.

   **A script, email, caption, or voiceover:** put only the words a person hears or reads in a text file, with no title, notes, or shot list, and run:

   ```sh
   node scripts/look.mjs --words <file> --out <new empty folder>
   ```

   The readers have to tell the story back. Whatever they cannot tell you is what you left out.

   **A finished video:** test pictures and words together (and optionally the page viewers land on) with:

   ```sh
   node scripts/look.mjs --film <video.mp4> --words <file> --out <new empty folder> [--frames 8] [--landing <url>]
   ```

2. **Look at every picture yourself and write what you see.** Start with the first screen: what is this, what do I get, what do I tap? Then what you wish you saw. Two minutes, plain words, no scores.

3. **Ask two truly blind strangers:**

   ```sh
   node scripts/read.mjs <folder> --as "You run a small flower shop."
   ```

   Each reader is a separate sterile session with no project instructions, no hooks, no memory, no skills, and API keys removed, working inside a temp folder containing only the pictures or words. Always pass `--as` describing the person the page is for (starting with `"You "`), or a generic reader will just say "not for me". Never use an in-session subagent for this: hooks and inherited instructions leak what you are worried about. You are not a stranger either, and neither is anyone who read the code.

4. **Follow the person one step back and one step on.** Read what sent them here (the email, ad, link, or button) and open where the main button goes. If a flow spans multiple steps, run `last-mile`.

5. **Use the thing once, as that person, with something ordinary.** A grant-search page looked clean in screenshots; when tested as a bakery owner looking for an oven, it matched single words like "small" and returned satellite and medical grants alongside hundreds of closed listings, then asked $29 for the full report. When the thing itself is broken, say that first and stop. Better words only sell a broken product harder.

6. **Now read the code**, only to find out why, and what fixing it takes.

## Impressive is not the same as right

Something can look finished and still fail a normal person. Use it for what it is for, once, as that person: tap it, read it out loud, stand where they stand. Then ask: would anyone want this? Would it work on a normal Tuesday, for someone busy? Does the clever part help them, or only show off? If the plain version is better, make the plain version.

## What usually turns out to be wrong

- It never says what it is. The title is a name you made up.
- The story starts in the middle, or only the last line of it is there.
- The picture shows something else.
- A tap looks finished when it is not, or the next step is off the screen.
- It says the same thing to someone new as to someone who has been here for months.
- Internal words: names of features, plans, points, or tiers with nothing that explains them.
- It asks for a name and email before saying what the person gets.
- There is nothing to do today.
- Two places give different dates, prices, or terms.

## Try the fix before anyone builds it

`scripts/look.mjs <url> --out <new folder> --try changes.json` overlays your proposed words and pictures onto the live page and retakes the screenshots. Nothing on the site changes. Hand that folder to two new readers, fix what they trip on, and repeat until both follow it. Build it only when both follow it, then check the live page once more.

```json
{
  "words": { "old text exactly": "new text" },
  "pictures": { "part of the old image URL": "new.webp" },
  "html": { "css selector": "<p>new inside</p>" },
  "move": { "#this": "#before-this" },
  "hide": ["css selector"],
  "css": "",
  "afterTap": { "old text that shows only after a tap": "new text" }
}
```

It fails closed if any target you named is not on the page, so a stale patch never passes as tested.

Patterns that repeatedly fixed real pages:

- **Say what the person does and what happens to them.** Users ask what happens next, not how the backend works.
- **Show the real thing they get**, made the way they would make it.
- **Show a disabled button before it works**, with what it is waiting for.
- **One page, one kind of person.** Mixing unrelated audiences makes both leave.
- **State the price, or state that it is free.** Never invent one; ask if unset.
- **Say the bad news early:** e.g. "this does not run on a phone."
- **Open the artifact before you describe it.** Never summarize a page or app from its filename or code comments.

## Hash-bound receipt for automated release gates

When two blind strangers both end with `Makes sense` on the exact words, page screens, or film, bind that reading into a tamper-evident `common-sense-receipt/v1` JSON (`content_sha256` + `receipt_sha256` + verbatim transcripts):

```sh
node scripts/receipt.mjs --run --words <file> --as "You run a small flower shop." --out <receipt.json>
node scripts/receipt.mjs --from-folder <look-folder> --words <file> --out <receipt.json>
node scripts/receipt.mjs --verify <receipt.json> --words <file>
```

Editing a single character changes `content_sha256` and invalidates the receipt automatically. `--run --url` requires at least one `--tap "<main button>"` (or `--no-tap-needed` for a read-only page) so interactive pages cannot skip tap states. `--verify` exits `0` only when the receipt is untampered, fresh, hash-matched, and `2/2 makes sense`.

## What to hand back

- **What a stranger sees**, in two or three sentences, quoting the readers.
- **What makes no sense**, worst first: what is on screen, what the person thinks, the concrete fix. Mark which ones a stranger found and which only you found.
- **What it should say instead.** Write the actual words and name the actual picture. "Make it clearer" is not a fix.

If both readers understood it, say so and stop. Do not invent problems to fill a list.

## Do not

- Say a page is good, fixed, or clear without looking at rendered pictures of it that day.
- Answer from the code. Code says what should happen, not what a person sees.
- Explain the page to someone who says it makes no sense. If it needs explaining, it is broken.
- Play the stranger yourself and call it tested. You cannot forget what you know.
- Turn this into a numeric score or a long rubric.

---

Provenance: ported from a private operating system on 2026-12-30; the update path is this repository at github.com/Traviseric/best-practices.

Next: `skills/last-mile/SKILL.md` (https://github.com/Traviseric/best-practices/blob/main/skills/last-mile/SKILL.md).
