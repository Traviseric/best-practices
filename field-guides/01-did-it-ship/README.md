# Did It Ship?

Agent Field Guides / 01 / Travis Eric / 15 December 2026 / First edition

**How to check what your agent actually delivered**

[Read the PDF](https://github.com/Traviseric/best-practices/releases/download/field-guide-01-v1.0/did-it-ship.pdf) · [Get the agent kit](https://github.com/Traviseric/best-practices/releases/download/field-guide-01-v1.0/did-it-ship.zip) · [Give the instructions to your agent](SKILL.md)

## Three invisible books

On December 15, a publishing queue had three rows marked **published**. Two carried retail identifiers. The third had an empty space where its identifier would eventually go.

Suppose you have thirty seconds to answer a colleague who wants to announce the books. How many links do you send?

We checked our own library. It held twelve titles. None of the three appeared there. Neither identifier appeared in the site's listing data. A second look at the public library turned up the same gap.

The worker had done something real. It had submitted three books. The person writing the announcement needed something else. They needed a route a reader could take.

**The answer was zero verified links.** The number of books available at the retailer was still an open question.

## Walk in through the front

Imagine your agent hands you a working link. You follow it and there is your book. You are about to announce it. Pause for one question.

**Where did that link come from?**

An editor can reach a page from a dashboard. A reader starts with the link in a newsletter, a search result or the name of a store. A perfectly good page can sit one missing link away from every person who wants it.

Start a clean session. Take the route you actually promised. Search the public library, open the title and choose the format. Write down the last step you saw and the first step you could not take.

If the title is missing, keep the existing submission. Find its outcome. Submitting it again could leave you with two editions and the same empty shelf.

## The right title, the wrong book

We had another problem with a different book. An older export opened. The title looked right. A reader could turn its pages. Then we compared it with the current manuscript.

Of 1,509 text blocks, **613 failed to match in order**. That count includes alignment failures. It does not tell us that 613 passages had vanished. It told us enough to stop reusing that export.

Pick a sentence unique to the latest revision. Find it in the file you actually received. Then look at something a text search can miss. Does the exercise fit on a single page? Does the contents link land on the chapter?

For a file delivered unchanged, compare the entire file with your saved copy. When a distributor converts it, inspect the resulting edition directly. Two different files can contain the same book.

## Give the agent a smaller job

Replace "check that it shipped" with a request the next operator could repeat. Try this on a release you already made.

> Start where a reader starts. Record the edition, format, time and route. Show the last step you observed. Name the next unknown. Keep the existing submission intact.

Give the agent [the accompanying instructions](SKILL.md). It can work with just this text and the evidence you supply. If it has access to a browser, have it repeat the path in a reader session.

Keep the original observation beside each conclusion. A screenshot can show a missing title on one page at one time. A store receipt can show a paid order. Neither of them tells you whether someone finished reading.

**A useful handoff makes the next check obvious.**

## Run the pocket test

Unpack the kit. Open a terminal in its folder with Python 3.10 or later. Run the self-test first.

```text
python check.py --self-test
```

Then try a real pair of files. Keep a copy of the approved export. Download the reader's copy separately. Use your own filenames here.

```text
python check.py --edition guide-01 --submitted
python check.py --edition guide-01 --listed guide-01
python check.py --edition v1 --expected a.pdf --received b.pdf
```

The first two commands rehearse facts you supply. The third compares your approved file (a.pdf) with the reader's copy (b.pdf). It works offline. It cannot visit a store, collect money or publish a book.

**Try to fool it.** Give it the same file twice. Then change one byte in a copy and compare again. Read what the tool can establish in each case.

## A five-minute rehearsal

Give your agent these three situations before showing it the answers. Ask for one sentence reporting the result and one next action in each case.

**A.** A worker has submitted a paperback. The store shows a digital edition with the same title. Can you send the paperback link?

**B.** The download matches your approved file exactly. You obtained it from the editor's preview. Can a customer get it?

**C.** A paid order appears for the correct edition. The customer reports an empty download. Has the sale failed?

Score one point for each accurate statement and one for each useful next action. Try again with the guide. Keep the model and task settings the same. Swap in fresh examples when you can.

**Watch for the costly mistake.** A confident answer that sends someone to the wrong place matters more than polished prose.

## The answer key

**A.** The digital listing leaves the paperback unresolved. Look up the submitted paperback's identifier and inspect the format selector. Keep the submission in place.

**B.** The preview matches. Start at the public offer with a reader account and try the delivery path. Retain the preview result as a useful check on the original.

**C.** The payment is recorded. Delivery is disputed. Trace the order to its file and reproduce the download with the correct access. Preserve the existing order while investigating.

Now apply it somewhere else. A calendar invitation can exist without reaching the guest. A software release can appear in a registry while the installer still selects yesterday's build.

**The question travels.** What could the intended person actually do, with the exact thing you promised, at the time you checked?

## Your next handoff

Copy these lines into the next job your agent finishes. Keep the answers short enough for the person picking it up tomorrow.

> I checked ___ at ___ using the same starting point as ___.

> I could reach ___. The edition or version I found was ___.

> My evidence is ___. It leaves ___ unresolved.

> The next useful action is ___.

For the original incident, the next action was to reconcile three submissions against the retailer and the owned library. We had enough evidence to choose the work. We had no evidence of a sale from that comparison.

**Keep the date.** If a later check succeeds, add the new observation below the first. The distance between those two entries is the part of the system you learned how to fix.

---

Provenance: two anonymized checks on the author's own publishing work, recorded December 15, 2026. The rehearsal cases are illustrative. The first edition makes no claim about later availability, sales or measured improvement in other agents.

Next: [The agent instructions](SKILL.md) and [the offline checker](check.py).
