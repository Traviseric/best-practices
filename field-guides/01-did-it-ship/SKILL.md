---
name: did-it-ship
description: Check whether a release reached its intended reader. Separate a submission, a listing, a delivered file and a payment. Use for release reports and handoffs.
---

# Did It Ship?

Identify the intended reader, starting point, edition, format and revision. Record the time. A title alone can match several products.

1. Read the submission record. If it ends at dispatch, look for the outcome of that attempt. Keep existing submissions intact.
2. Walk the reader's actual route when available. Record where the path breaks. Label a preview or administrative route explicitly.
3. Match the listing to the requested edition. Check the format. A different identifier is a discrepancy worth investigating.
4. If a byte-preserving delivery was promised, compare a known approved file with a copy obtained through that path. For a conversion, inspect a revision-specific passage and a layout or navigation detail.
5. Record a payment only from payment evidence for this edition. Keep missing evidence unknown. Exclude customer data.

## Optional local comparison

From this folder run `python check.py --self-test`. Use Python 3.10 or later. The comparison reads local files and never contacts a store.

```text
python check.py --edition issue-01-pdf-v1 --submitted --listed issue-01-pdf-v1 --expected approved.pdf --received copy.pdf
```

Supply only observed flags. For a paid order use `--paid` with the edition ID. The JSON separates reported inputs from measured bytes. A matching pair cannot establish the route used to obtain it. Exit 0 means the check ran without a detected conflict, including when evidence is missing. Exit 1 flags a discrepancy or unusable comparison. Exit 2 indicates invalid inputs or a read failure.

## Return

Give the operator the time, claimed edition, last observed step, evidence location, first unknown and one next action. Append later observations with their own dates. If you cannot open the destination, say which evidence you could inspect.

Provenance: adapted from an owned publishing incident on December 15, 2026. Three submissions were absent from the library we checked.

Next: [Reader guide and rehearsal](README.md).
