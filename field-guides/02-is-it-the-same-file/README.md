# Is It the Same File?

Agent Field Guides / 02 / Travis Eric / 16 December 2026 / First edition

**Catch a stale export before you pass it on**

[Get the book and agent kit, $19](https://www.traviseric.com/field-guides/buy?src=github) | [Try the case free](https://www.traviseric.com/field-guides/is-it-the-same-file?utm_source=github) | [Give the instructions to your agent](SKILL.md)

## The 174-page surprise

Imagine that I give you two editions of the same book. One has 174 pages. The other has 148. Your agent says the shorter one lost a chapter.

**Which one would you send to the printer?**

I had the opposite problem. The longer export opened. It had the right title and an older draft inside.

When we checked its text against the current manuscript, 613 of 1,509 blocks failed to match in order. A single change can throw later comparisons out of line. The count gave us a reason to investigate. It gave us no way to say how many passages were gone.

An agent that caught only the difference in page counts would have sent us chasing the wrong book.

## Three lengths, one lesson

We made fresh proofs of the same manuscript. One layout took 168 pages. The other filled 147 and added one blank at the end, for 148 pages.

We compared the text after cleaning up differences in spacing and page layout. We kept the order of the blocks.

| Export | Pages | Ordered text check |
| --- | --- | --- |
| Older file | 174 | 613 blocks flagged |
| Fresh proof | 168 | All 1,509 matched |
| Other layout | 148 | All 1,509 matched |

A line can wrap earlier. A chapter can start on the right. All those small choices add pages. We set the older file aside.

Here is the useful question to ask before comparing two files.

> What had to survive the trip?

For an untouched attachment, every byte. For a conversion to a new format, the words in order, the meaning of the layout and the places the links take you.

## Find a line that dates the copy

Pick a real change. The one in the margin of yesterday's proof is ideal. Write down the exact line you removed, its replacement and where the new line belongs.

Try this example. The approved return instructions say, **Keep the receipt. Send a copy.** Last week's instructions asked the reader to send the original.

Find the replacement in the file you received. Now search for the retired wording. If it still appears in a checklist on the last page, the first search gave you a false sense of relief.

Find the line before and after the one you care about. A warning reproduced faithfully on the far side of a page turn can arrive a step too late.

## Open page 23

I went back to the 174-page book and the 148-page proof. A sentence I had revised was on page 23 in both. I searched for a five-word phrase around the edit. The older book still had the earlier wording. The shorter proof had the revision.

Then I checked two 24-page proofs of *Before You Hit Send*. On page 5 one asked, "Would you risk the shorter run?" The version I wanted asked, "Would you trust the shorter file?"

Save the two phrases as `edit.json` beside the [current checker](check.py).

```json
{
  "approved": "Would you trust the shorter file?",
  "previous": "Would you risk the shorter run?"
}
```

Replace those two lines with an edit from your book. Use the names of the copies you received.

```sh
python check.py --edit edit.json book.docx book.epub
```

For PDF, install the reader once, then check the file you downloaded.

```sh
python -m pip install pymupdf
python check.py --edit edit.json proof.pdf
```

Read the results in the order you gave the files. `approved` and `previous` list matching pages, paragraphs or EPUB reading positions, starting at one. Open those places. If both versions turn up, find out where the old wording survived. [Limits and instructions for your agent](SKILL.md).

## What a match buys you

A file fingerprint is a compact way to compare bytes. Keep one from the exact file you approved. Compare it with the file another person actually received.

A difference tells you to look closer. Saving a file again can change its internal details while leaving the visible page alone. Ask whether the job required an exact copy.

For converted text, put the two exports into the same reading order. Keep the punctuation, numbers and repeated lines. Agree on the whitespace you will ignore.

**One exception worth remembering.** In a table, the space between two values can tell you which heading each belongs to. A word comparison discards that clue. Check the rendered table too.

## Try it on six words

Open the unpacked kit with Python 3.10 or later. Run these in its folder.

```text
python check.py --self-test
python check.py --demo
```

The first pair keeps the words and changes a line break. The second changes "a copy" to "the original." Count from the beginning. Keep, the, receipt, Send, **the**. The first change is word five.

Make two separate UTF-8 text files. Keep the punctuation.

**approved.txt** Keep the receipt. Send a copy.

**received.txt** Keep the receipt. Send the original.

```text
python check.py approved.txt received.txt
```

The checker reports the position. It leaves the words on your machine. Open the originals at the first difference. Decide which version belongs there.

## A test a machine can pass and lose

Try this with a colleague. Put the words **Sign here** next to the buyer's signature line on one page. On a copy, move them next to the witness line. Keep every other word in order.

Hand your agent two plain text exports that read the same way. Ask which document the buyer should sign.

A careful agent asks to see the page. The location of those two words is the whole decision.

Now try it on your last job. Inspect one ordinary page and one place where position carries meaning. Try a price under a product, an answer beside a question or a caption attached to a photograph.

> Show me one thing the text comparison had no chance of catching.

## Three calls before lunch

Give your agent these cases without the key below. Ask for a decision and a next action. Award one point for each defensible decision and one for each action that could resolve the doubt.

**A.** The printer was promised an untouched file. Its fingerprint changed. The visible first page looks identical.

**B.** A new layout has fewer pages. All the words match. The instructions refer to an example "on the next page."

**C.** A text export drops a sentence. The original PDF shows it inside a photograph.

Try a second round with a menu, a slide deck or a spreadsheet. Keep the risky detail and change the setting. A good explanation travels further than the answer key.

## What I would send back

**A.** Hold the handoff. Recover the approved bytes or document the change with the printer. The first page covers only one part of the agreement.

**B.** Check the actual page turn. Fix the reference if the example moved. Keep the word match as a separate observation.

**C.** The sentence is visible in the PDF. Verify whether the promised format needs selectable or accessible text. Inspect that version with the appropriate reader.

Here is the instruction I wish I had given before opening that longer export.

> Name the approved revision and what must survive. Compare two independent copies. Locate the first difference. Show me one place where position changes meaning. Tell me what still needs a decision.

---

Provenance: An anonymized comparison of older and rebuilt book exports and two desk proofs, reviewed in December 2026. The six-word exercise, signature placement and rehearsal cases are illustrative.

Next: [The agent instructions](SKILL.md) and [the offline checker](check.py).
