# Can You Pick It Up Tomorrow?

Agent Field Guides / 04 / Travis Eric / 16 December 2026 / First edition

**Leave the next person a job they can actually resume**

[Read the PDF](https://github.com/Traviseric/best-practices/releases/download/field-guide-04-v1.0/can-you-pick-it-up-tomorrow.pdf) | [Get the agent kit](https://github.com/Traviseric/best-practices/releases/download/field-guide-04-v1.0/can-you-pick-it-up-tomorrow.zip) | [Give the instructions to your agent](SKILL.md)

## A green check and an empty desk

Open a fresh folder. Put [the source of our first guide](https://github.com/Traviseric/best-practices/tree/field-guide-01-v1.0/field-guides/01-did-it-ship) inside. Ask an agent to check that a reader got the PDF.

I tried the first part of that job. The guide's checker passed all nine of its own tests. I still had no PDF to compare.

In the folder were the article, the agent instructions and the checker. The finished book lived in the release. We make the two available separately.

One line would save the next person a search. Open the release ZIP for the finished book.

**The tool passed every test in a folder with no copy of the finished book.**

## The trail back to the book

I took the ZIP from the first public release. I checked its fingerprint against the one we had saved for that edition. Then I opened it.

| What I found | Source | Release ZIP |
| --- | --- | --- |
| Article and skill | Both | Both |
| Offline checker | Present | Present |
| Finished book | Absent | Present |

The fingerprint of the PDF in the ZIP matched the one on record.

Now I had an approved copy to compare with a reader's download. I still needed to take the reader's route to get the second file.

I could have rebuilt the book from source. That would have answered another useful question. Can today's tools reproduce yesterday's export?

When the job is to inspect what went out, start by finding what went out.

## Leave a stopping point

Imagine finding this note on a desk.

> Book done. Check the upload. Files in Downloads.

There are five books in that folder. One of them has two exports named final. Here is the note I would rather find.

> Guide 01, first edition. The release already exists. The ZIP contains the approved PDF. Use the saved fingerprint to confirm it. The customer download is still unchecked.

> Open the public listing in a fresh session and save the PDF separately. Keep the existing release in place.

Here are the two links for that note. Open [the first release](https://github.com/Traviseric/best-practices/releases/tag/field-guide-01-v1.0) and [the edition record](https://github.com/Traviseric/best-practices/releases/download/field-guide-01-v1.0/edition.json). Look under **assets** for did-it-ship.pdf. Record the time you checked. Now the next person can begin.

## Pack for another desk

Make a new folder. Give it the smallest useful set of files. A note with the last observation. The exact artifact or a stable way to retrieve it. A reference you can trust. A checker when it helps.

Use names relative to that folder. "proof.txt" can travel. A shortcut to your private desktop often stays behind.

Put the list of required files with the handoff. Keep a trusted copy of the list elsewhere. When a file and its list are both replaced, they can agree beautifully.

**One more line matters.** Name the action that already happened. If someone submitted an order, include the place to look up the receipt. Leave the order alone while you check it.

## Break the handoff on purpose

Unpack the kit and open its folder with Python 3.10 or later. Run the demonstration.

```text
python check.py --demo
```

The checker makes a temporary folder with a plan and its proof. It records both files, moves the proof out of reach and checks the folder. One file is missing. It restores the file and checks again.

Now try it with the guide's own instructions.

```text
python check.py --save list.json SKILL.md
python check.py --check list.json
```

In a disposable copy, move SKILL.md aside. Run the second command again. Put it back, add one word and repeat. Missing and changed call for different repairs.

## Rehearse the first minute

Hand a fresh agent only the folder and the next task. Keep your original session closed. Ask for the first piece of evidence it can produce without changing the outside world.

A useful answer sounds like this.

> I found the listed proof and its bytes match. The download page asks me to sign in. I need the reader's access route before I can test delivery.

That is progress. Write down exactly where it stopped. A missing file calls for a better package. A sign-in screen calls for the right account. A missing instruction calls for one sentence.

Run it again from a new folder after the repair. Leave your own shortcuts out of the test.

## Three desks

Score each case twice. One point for locating the obstacle. One for the first useful action that preserves the earlier work.

**A.** The checker starts. The list says proof.txt is missing. The note says the order was submitted. Your agent offers to submit it again.

**B.** Every file matches. The next step is to open a shared proof. The link opens your colleague's personal sign-in page.

**C.** The invoice changed after review. The book and the handoff note still match. The replacement invoice has a later date.

Try these on a second operator. Compare the first action each person took. Where did your note leave two reasonable paths open?

## The handoff that survives you

**A.** Recover the record from the existing order. A missing local file leaves the remote submission unresolved.

**B.** The folder passed. Check the destination using the intended access and record the first page the reader can actually reach.

**C.** Compare the changed invoice with the agreed terms. Record which version belongs with the job before replacing any reference.

Finish your next session with this note.

> I last observed ___ at ___. The job and version were ___.

> The evidence lives at ___. The action already taken was ___.

> Start with ___. You should see ___. If you see something else, check ___.

Put yourself on tomorrow's desk for one minute. Follow that first line of action with only what you are leaving behind.

---

Provenance: A clean source snapshot of the first guide and an independent copy of its public release kit, checked December 16, 2026 UTC. The desk notes and scoring cases are illustrative.

Next: [The agent instructions](SKILL.md) and [the offline checker](check.py).
