---
name: can-you-pick-it-up-tomorrow
description: Prepare or audit a handoff in a clean folder. Check portable files and their digests, recover missing evidence and avoid repeating an earlier submission.
---

# Can You Pick It Up Tomorrow?

Prepare a portable handoff using relative paths, a stable version and the last observed action. Preserve external orders and submissions. Record where to check their receipts.

1. Write a short note covering the goal, last dated result, one unresolved question, one reversible read and what success looks like. Name anything already submitted.
2. Put the required files in one folder, or document the authenticated way to retrieve them. Never include account secrets. Use ordinary names and forward slashes.
3. From that folder, run `python check.py --save list.json note.txt proof.txt` with actual filenames. Save creates a new list of SHA-256 digests and refuses to overwrite it. Keep a trusted copy separately. The list can reveal filenames.
4. Copy the folder to a fresh location. Compare the list to your trusted copy. Run `python check.py --check list.json` from the new folder. Missing and changed refer only to listed files. Unlisted files, the correctness of the list and remote work remain unchecked.
5. Attempt the first read in a fresh context. If it fails, preserve the failure and repair the note, reference or access path. Do not repeat an external action to find out if it ran.

Python 3.10+, standard library. Use `--self-test` or `--demo` in isolation. Exit 0 means the requested operation ran successfully. Exit 1 indicates missing or changed files. Exit 2 indicates invalid inputs or an unreadable path. Run on your own ordinary local folder.

## Return

Give the revision, evidence location, comparison result, first read attempted, expected and observed result, and the smallest repair needed.

Provenance: A clean source snapshot of the first guide and an independent copy of its public release kit, checked December 16, 2026 UTC. The desk notes and scoring cases are illustrative.

Next: [Reader guide and rehearsal](README.md).
