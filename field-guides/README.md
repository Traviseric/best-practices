# Before You Hit Send

Agent Field Guides / Volume 1 / Travis Eric / 16 December 2026

An agent hands you a link. Someone else is waiting for it. What would you check in the minute before you press send?

Start with the question closest to your desk. Each guide pairs a real incident with a decision, an offline exercise and an answer key. You can [try the five cases in your browser](https://www.traviseric.com/field-guides?utm_source=github) or use the source here.

| What just happened? | Read | Give your agent |
| --- | --- | --- |
| The dashboard says done. | [01 / Did It Ship?](01-did-it-ship/README.md) | [Trace delivery](01-did-it-ship/SKILL.md) |
| A new export is shorter. | [02 / Is It the Same File?](02-is-it-the-same-file/README.md) | [Compare exports](02-is-it-the-same-file/SKILL.md) |
| Two drafts are competing. | [03 / What Changed Your Mind?](03-what-changed-your-mind/README.md) | [Reverse a judgment](03-what-changed-your-mind/SKILL.md) |
| The next person needs the job. | [04 / Can You Pick It Up Tomorrow?](04-can-you-pick-it-up-tomorrow/README.md) | [Test a handoff](04-can-you-pick-it-up-tomorrow/SKILL.md) |
| The counter moved. | [05 / Did Anyone Use It?](05-did-anyone-use-it/README.md) | [Interpret evidence](05-did-anyone-use-it/SKILL.md) |

## One minute with your agent

Give it a recently finished task and [the collection instructions](SKILL.md). Ask it to choose one check, do the smallest useful part and report the first thing it still cannot verify. Try the same exercise on another task tomorrow.

## Get the collection

Try [Guide 01 and its download](https://www.traviseric.com/field-guides/did-it-ship?utm_source=github) free. The text, instructions and Python checkers for all five guides are here in the repository. The [$19 collection](https://www.traviseric.com/field-guides?utm_source=github&utm_medium=readme&utm_campaign=before-you-hit-send#buy) adds a 48-page book with a fillable handoff sheet, five pocket PDFs and a ready-to-use offline folder.

Open a numbered folder in this repository or extract the purchased ZIP and open one there. Run the following with Python 3.10 or later.

```text
python check.py --self-test
```

The self-test checks the tool. Use the commands in the guide to try it on your own work. In guides 02 to 05, `python check.py --demo` also runs the worked example. For guide 01, use `python check.py --edition guide-01 --submitted` to rehearse an unresolved delivery.

**Two proofs, both on page 23.** [Find your last edit](02-is-it-the-same-file/README.md#open-page-23) in the Word document, EPUB or PDF a reader received. Use the current repository copy of Guide 02 for this command. Older downloads still support the two-text comparison.

Record one decision that changed, the evidence behind it and what happened next. Keep private material local. The checkers run offline.

---

Provenance: five field reports from the author's own publishing work, December 2026. Each guide identifies its example material.

Next: [Choose a check for a real job](SKILL.md).
