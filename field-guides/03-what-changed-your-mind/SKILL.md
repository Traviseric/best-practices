---
name: what-changed-your-mind
description: Compare two versions against a fixed reader task. Check whether a judgment follows the draft or the position where it appeared.
---

# What Changed Your Mind?

Fix the reader, action, disqualifying defect and evidence before comparing work. Keep a private map from A and B to the saved originals.

1. Remove identity and preference cues. Present A then B in a fresh context. Ask for left, right or tie, a specific passage and an action the reader can take. Ask separately for a blocking defect.
2. Present B then A in a fresh context with the same brief. Never show the first decision. Record any change of judge, model or settings. If a second independent read is unavailable, mark it missing.
3. Decode the choices with Python 3.10+ and `python check.py left right`, replacing those words with the two actual positions. Use `--demo` to see both patterns or `--self-test` to verify the decoder. The tool never reads or grades the text.
4. Check the cited details against both drafts and authoritative source material. For a split or tie, keep the conflicting reasons visible. Two readings do not establish the cause of a reversal.
5. Preserve the losing version's most useful element. Change one thing and rerun the same job on a held example.

Exit 0 indicates a consistent preference or successful rehearsal. Exit 1 means a split or any tie. Exit 2 means unusable inputs. A consistent preference alone never establishes correctness.

## Return

Give the two raw picks, decoded preference, cited reasons, one hard defect check, best detail worth saving and one next experiment. Name the variables that changed together.

Provenance: An anonymized blind comparison on a single book, December 9, 2026. Both readings used a model judge. The reservation passages and scoring cases are illustrative.

Next: [Reader guide and rehearsal](README.md).
