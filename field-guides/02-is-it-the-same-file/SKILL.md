---
name: is-it-the-same-file
description: Locate a specific edit in PDF, EPUB, DOCX or text. Compare two text exports for a reflow, reordered words or a missing passage.
---

# Is It the Same File?

1. Identify the approved revision, the receiving format and the promise. An exact delivery and a conversion need different checks.
2. Preserve both originals. Use their actual contents. Compare file digests for a byte-preserving path.
3. For a conversion, extract UTF-8 plain text in reading order from each source. Record the extractor and whether it handled tables, headers and images. Keep case, punctuation, repetition and numbers.
4. With Python 3.10+ run `python check.py --self-test`, then `python check.py approved.txt received.txt`. The comparison splits on whitespace, strips a leading UTF-8 byte order mark and reports the first differing token, counting from one. Use `--demo` to rehearse. Use text files for this whole-document check.
5. Inspect the first mismatch in the original documents. Check the new and retired wording, the neighboring lines and one layout-dependent detail. A text match leaves layout unresolved.

Exit 0 means the text matched under this rule or the rehearsal ran. Exit 1 indicates different words. Exit 2 means invalid arguments or unusable files. The tool reads small local exports into memory and makes no changes.

## Find a specific edit

Use the current source version of [check.py](check.py). With the [two phrases in edit.json](README.md#open-page-23) run `python check.py --edit edit.json proof.pdf reader.epub draft.docx`. Give one or more copies. TXT, MD, EPUB and DOCX work with Python alone. For PDF use `python -m pip install pymupdf`. If only pypdf is installed the checker tries it. The output names the extractor.

Read `copies` in input order. Each record identifies the file by number and digest. Search terms and filenames stay out of the report. Locations count from one. Look inside a PDF page, a Word body paragraph including table cells, an EPUB spine item or an entire text file. Matching ignores whitespace changes and keeps punctuation and case.

- Exit 0 means every copy yielded text with the approved phrase and no match for the previous one. Inspect the marked places in the original files.
- Exit 1 means at least one copy has the previous wording, both versions or neither. Check for a line split across pages, a new hyphen or a repeated passage.
- Exit 2 means a file or input was unusable. Preserve results for any other copies. In `without_text`, a blank page and a picture of text can look alike. Inspect them visually.

One edit leaves other passages, links, images, running headers, tracked revisions and reading order unverified. For a complete wording comparison use the text exports above.

## Return

State the promise, inputs, method, first discrepancy, visual finding and one next action. Report an extraction failure separately from a confirmed omission. Avoid reproducing private passages.

Provenance: An anonymized comparison of older and rebuilt book exports, reviewed in December 2026. The six-word exercise, signature placement and rehearsal cases are illustrative.

Next: [Reader guide and rehearsal](README.md).
