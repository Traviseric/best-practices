---
name: is-it-the-same-file
description: Compare two plain text exports against the intended revision. Separate an exact copy from a reflow, reordered words or a missing passage.
---

# Is It the Same File?

1. Identify the approved revision, the receiving format and the promise. An exact delivery and a conversion need different checks.
2. Preserve both originals. Use their actual contents. Compare file digests for a byte-preserving path.
3. For a conversion, extract UTF-8 plain text in reading order from each source. Record the extractor and whether it handled tables, headers and images. Keep case, punctuation, repetition and numbers.
4. With Python 3.10+ run `python check.py --self-test`, then `python check.py approved.txt received.txt`. The comparison splits on whitespace, strips a leading UTF-8 byte order mark and reports the first differing token, counting from one. Use `--demo` to rehearse. Do not pass the PDF itself.
5. Inspect the first mismatch in the original documents. Check the new and retired wording, the neighboring lines and one layout-dependent detail. A text match leaves layout unresolved.

Exit 0 means the text matched under this rule or the rehearsal ran. Exit 1 indicates different words. Exit 2 means invalid arguments or unusable files. The tool reads small local exports into memory and makes no changes.

## Return

State the promise, inputs, method, first discrepancy, visual finding and one next action. Report an extraction failure separately from a confirmed omission. Avoid reproducing private passages.

Provenance: An anonymized comparison of older and rebuilt book exports, reviewed in December 2026. The six-word exercise, signature placement and rehearsal cases are illustrative.

Next: [Reader guide and rehearsal](README.md).
