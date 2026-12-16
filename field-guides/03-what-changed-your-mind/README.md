# What Changed Your Mind?

Agent Field Guides / 03 / Travis Eric / 16 December 2026 / First edition

**Test your favorite draft in both orders**

[Read the PDF](https://github.com/Traviseric/best-practices/releases/download/field-guide-03-v1.0/what-changed-your-mind.pdf) | [Get the agent kit](https://github.com/Traviseric/best-practices/releases/download/field-guide-03-v1.0/what-changed-your-mind.zip) | [Give the instructions to your agent](SKILL.md)

## The longer process lost

I had two versions of a book. One came from a writer working through a body of research. The other went through a longer production process and an extra editor.

I wanted to know which one to keep. So we hid their identities and had a model read them in both orders.

The simpler process won 14 of 18 section comparisons. It also won both readings of the whole book. One book, two complete processes. Several things changed together.

One instruction came back to haunt us. We had asked the editor to keep the cases. That meant it kept invented scenes that stood between the reader and the useful parts of the book.

**We had taught an editor to protect the very thing it needed to cut.**

## Give the reader a job

Here are two openings for a cancellation guide. The reader booked a room, has a train to catch and wants proof of cancellation. Which would you keep?

**Left.** By the time Lena reached the ticket counter, the line stretched to the door. She pulled out her phone. Somewhere in her inbox was a reservation she needed to undo.

**Right.** Open your reservation. Check the cancellation deadline. If you cancel, keep the confirmation number until the refund appears.

For that reader I would keep the second. I can point to a useful action in the second sentence. I can also think of an assignment where Lena wins. Write the opening of a story about missing a train.

**Choose the assignment before you see the drafts.**

## The winner made a promise

Read the second passage again. Does every cancellation earn a refund? We have no policy here. "Until the refund appears" makes a promise the text hasn't earned.

This happened in a different form in our book comparison. The draft that lost overall scored slightly better on claims and safety.

I wanted to keep the winner's useful tools and inspect what the other draft got right. A single total would have made that harder.

Write two lines before handing the work to a judge.

> Which version helps this person finish this task? Point to the sentence that makes the difference.

> Name one defect that would stop you from using even the stronger version.

## Move the paragraphs

Save both drafts. Call them A and B in your notes. Remove the authors, model names, prices and any labels that give away which one you like.

In the first reading, show A on the left and B on the right. Ask for a side or a tie, one exact passage and a reason.

Start a fresh reading with the same task. Show B on the left and A on the right. Keep the first answer out of view. For a human reader who knows the material, try a second reader and record the change.

| Reading | Left | Right |
| --- | --- | --- |
| First | Draft A | Draft B |
| Second | Draft B | Draft A |

Left then right favors A. Right then left favors B. Picking the same side twice splits the vote.

Two readings are a small check. A split tells you to investigate what moved.

## Decode the votes

Open the unpacked kit with Python 3.10 or later. The two inputs are the positions the judge picked, in time order. Write them down before looking at your key.

```text
python check.py --self-test
python check.py left left
python check.py left right
```

The first pair splits. The second points to A twice. Try replacing one choice with **tie**. Notice what happens to the preference.

The tool knows which side you put the draft on. It knows nothing about the work. It will happily decode two foolish decisions.

Before you act, underline the two reasons. If one rewards speed and the other rewards warmth, decide whether the judge answered the same question twice.

## Make one edit pay rent

Go back to the reservation. I would keep the practical opening and replace the last sentence.

> If you cancel, save the confirmation number. Check the booking terms to see whether a refund is due.

Now the reader has evidence even on a booking that earns no refund. Run the edit against the original with the same assignment. Keep the losing draft close enough to borrow from it.

That is what I took from the book comparison. The useful parts had names. Checklists. Steps. A script for making contact. I could ask for those in the next section. I could also tell the editor to cut a scene that carried no finding.

A verdict got us through one book. A better instruction could improve the next one.

## Score your own judge

Use three pairs of observations. Put A on the left first. Reverse the drafts for the second reading.

**A.** The judge picked right, then left. Both reasons mention the instruction to save the receipt. The instruction is in B.

**B.** Both votes went to the first passage shown. Both reasons say it was more direct.

**C.** The same draft won twice. Both readings missed a deadline that contradicts the supplied policy.

Give your agent a point for decoding each result and another for naming a next action. Save the answers. Tomorrow, change the passages and run a fresh trial. Count a confident release of the wrong deadline separately.

## The decision behind the decision

**A.** B won both readings. Check the cited line against the task and inspect the draft for a serious defect.

**B.** The votes split. Ask for exact passages and compare the claimed actions. Position is one explanation. The two votes alone cannot tell you why.

**C.** A consistent preference coexists with a factual error. Repair the deadline from the policy and check it again before use.

Our experiment compared two complete ways of making one book. More than the editor changed. It would take another comparison with everything else held still to isolate the editor's contribution.

> Keep a record of the losing draft's strongest detail. Name one instruction you will change on the next job, and the result that would make you undo it.

---

Provenance: An anonymized blind comparison on a single book, December 9, 2026. Both readings used a model judge. The reservation passages and scoring cases are illustrative.

Next: [The agent instructions](SKILL.md) and [the offline checker](check.py).
