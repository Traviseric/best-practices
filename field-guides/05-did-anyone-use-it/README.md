# Did Anyone Use It?

Agent Field Guides / 05 / Travis Eric / 16 December 2026 / First edition

**Tell a download from a change in someone's work**

[Read the PDF](https://github.com/Traviseric/best-practices/releases/download/field-guide-05-v1.0/did-anyone-use-it.pdf) | [Get the agent kit](https://github.com/Traviseric/best-practices/releases/download/field-guide-05-v1.0/did-anyone-use-it.zip) | [Give the instructions to your agent](SKILL.md)

## The counter stayed at eight

I wanted to find out what happens when I check my own book. I wrote down the download count for the first guide's PDF. Eight.

I fetched one copy from the public release. All 130,774 bytes arrived. Its fingerprint agreed with the original. Five minutes after the first reading, I checked the counter.

**Eight.**

I have a copy of the book. I have two matching readings of a counter. The space between those facts is where an agent can invent a very convincing story about your business.

What would you put in the morning report?

## A number with a smaller job

Here is my entry for December 16, in universal time.

| Time | Observation | Result |
| --- | --- | --- |
| 04:36 | PDF counter | 8 |
| 04:36 | Our download | File matched |
| 04:41 | PDF counter | 8 |

Reader use is unknown.

It would be easy to explain the gap. A delay. A cached response. A rule about repeated downloads. I had no evidence that picked one of those explanations.

It would be just as easy to subtract one from the total for my test. I couldn't establish whether the counter had included it.

Keep your own requests on a separate line. Write down the asset and observation window. A PDF and the ZIP containing it can reach the same person.

## What would convince you?

Say someone opens our guide on Tuesday. On Wednesday they tell us, "I ran it." You have a report of a run. Ask one more question.

> What were you going to do, and what did you do after the check?

Imagine this reply. "I was going to resend the invoice. I checked the original order first. The payment was there. The attachment was missing, so I replaced it."

I can work with that. The reader described a change in behavior. I can ask whether the replacement arrived.

Those are example replies. Make room for the awkward answer too. "I tried it and the command failed" is a lead on a defect in your instructions.

## A second job is a different clue

A reader downloads all five kits. Has the method become a habit?

I would look for the next occasion when something was at stake. A different invoice. A revised booking. A new release.

Give each distinct job a short local code. Keep a private note with the date, action, observation and result. Use the same code for two messages about one task. Keep personal information out of anything you share.

One person can do two jobs. Two people can work on one job. If you want to know whether someone returned, you need evidence connecting that person's two occasions.

**Count the thing you can actually identify.**

## Work the two examples

Open the unpacked kit with Python 3.10 or later. First, replay the two readings.

```text
python check.py 8 8 --checks 1
```

The difference is zero. We supplied one internal check. The entry for applied jobs is **null**. That means we supplied no evidence of a job.

Now try a made-up ledger. The counter rises by one. Two notes describe job A. One describes job B.

```text
python check.py 8 9 --job A --job A --job B
```

There are two distinct job codes. You supplied every one of them. The tool can catch a repeated code. It cannot verify the reports or count the people behind them.

## The question after the fifth guide

Suppose the file comparison gets repeated use. Readers can find a difference, yet their teams still argue about whether to ship.

I would give them a harder exercise. Put an approved proof, a changed export and a rushed handoff on the table. Ask the team to decide together. Give them a key showing which evidence would change the answer.

Before writing a whole set, I would let a team try one. Find out where they stopped. Ask whether they want more at a stated price.

A vote for the idea is useful. A request to hear when it opens is stronger. A paid order belongs in the order record. Keep all three observations.

## Read this week's numbers

Give the following three reports to your agent. For each, ask for one sentence you could publish and one next check. Score each part separately.

**A.** A guide's download count rose by twelve. The team made two checks. How many independent readers did the guide reach?

**B.** A colleague describes two checks on one customer delivery. A second message corrects the date on the first. How many separate jobs are documented?

**C.** Six people joined an interest list for a proposed workbook. The checkout has never opened. How much revenue belongs to those requests?

Try the questions with a real release of your own. Keep the first answer. It tells you what your reporting instructions reward.

## Close the loop

**A.** The count rose by twelve. Record the internal checks and ask for a concrete example of use. The number of readers is unresolved.

**B.** One job. Attach the correction to the original record. Look for the next distinct occasion.

**C.** Six requests. The requests generated no payments. Let those people try one exercise and watch where they need help.

Now take a delivery from your own desk. Could the recipient reach it? Was it the right version? Did you pick the stronger one? Could somebody else resume the work? What happened when a person tried it?

> Keep one dated observation for each question. Find the first blank. Run the smallest check that could fill it.

That blank is where I would start tomorrow.

---

Provenance: Two readings of the first guide's public PDF counter and one verified retrieval, December 16, 2026 UTC. Job codes, reader replies and workbook interest in the examples are illustrative.

Next: [The agent instructions](SKILL.md) and [the offline checker](check.py).
