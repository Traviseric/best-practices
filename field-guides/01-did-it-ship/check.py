"""Report supplied observations and compare two local files. Python 3.10+, standard library."""

import argparse
import hashlib
import json
import os
import tempfile
from pathlib import Path


def fingerprint(path):
    with path.open("rb") as stream:
        if not path.is_file():
            raise ValueError("Use a regular file")
        digest = hashlib.sha256()
        size = 0
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
            size += len(block)
    return {"bytes": size, "sha256": digest.hexdigest()}


def inspect(edition, submitted=False, listed=None, paid=None, expected=None, received=None):
    """Keep supplied identifiers independent of measured file observations."""
    if not edition or not edition.strip():
        raise ValueError("Supply an edition identifier including format and revision")
    if (expected is None) != (received is None):
        raise ValueError("Supply both files or neither")

    def match(value):
        if value is None:
            return "unknown"
        return "match" if value == edition else "different"

    report = {
        "edition": edition,
        "reported": {
            "submission": "reported" if submitted else "unknown",
            "listing_id": match(listed),
            "paid_order_edition_id": match(paid),
        },
        "compared": {"result": "unmeasured"},
        "reader_access": "unmeasured",
    }
    if expected is not None:
        if not expected.is_file() or not received.is_file():
            raise ValueError("Both paths must be existing regular files")
        if os.path.samefile(expected, received):
            report["compared"]["result"] = "same_source"
        else:
            left, right = fingerprint(expected), fingerprint(received)
            result = "identical" if left == right else "different"
            if min(left["bytes"], right["bytes"]) == 0:
                result = "empty"
            report["compared"] = {"result": result, "expected": left, "received": right}

    result = report["compared"]["result"]
    if result in ("empty", "same_source", "different"):
        action = {
            "empty": "Trace the empty file to its source. Repeat the download.",
            "same_source": "Obtain the reader copy independently.",
            "different": "Check for conversion and inspect a revision-specific passage.",
        }[result]
    elif listed != edition:
        action = "Locate this exact format and revision from the reader's starting point."
    else:
        action = "Try the reader's delivery path and inspect the received edition."
    report["next"] = action
    return report


def self_test():
    def check(actual, wanted):
        if actual != wanted:
            raise RuntimeError(f"Expected {wanted!r}, got {actual!r}")

    check(inspect("a", True)["reported"]["listing_id"], "unknown")
    check(inspect("a", listed="b")["reported"]["listing_id"], "different")
    check(inspect("a", listed="a")["reported"]["paid_order_edition_id"], "unknown")
    check(inspect("a", paid="a")["reader_access"], "unmeasured")
    check(inspect("a", paid="b")["reported"]["paid_order_edition_id"], "different")
    with tempfile.TemporaryDirectory() as folder:
        proof, copy = Path(folder) / "proof", Path(folder) / "copy"
        proof.write_bytes(b"abc")
        for file, content, result in [(proof, b"abc", "same_source"), (copy, b"abc", "identical"),
                                      (copy, b"abd", "different"), (copy, b"", "empty")]:
            file.write_bytes(content)
            check(inspect("a", expected=proof, received=file)["compared"]["result"], result)
    return {"self_test": "passed", "cases": 9}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--edition", help="Target format and revision ID")
    parser.add_argument("--submitted", action="store_true", help="You observed a submission")
    parser.add_argument("--listed", help="Edition ID you saw in the listing")
    parser.add_argument("--paid", help="Edition ID on a confirmed paid order, never customer data")
    parser.add_argument("--expected", type=Path, help="Approved file")
    parser.add_argument("--received", type=Path, help="Separately obtained file")
    args = vars(parser.parse_args())
    test = args.pop("self_test")
    if test and any(value is not None and value is not False for value in args.values()):
        parser.error("Run --self-test separately")
    try:
        report = self_test() if test else inspect(**args)
    except (ValueError, OSError) as exc:
        parser.error(str(exc))
    print(json.dumps(report, indent=2))
    if report.get("compared", {}).get("result") in {"same_source", "different", "empty"}:
        return 1
    if "different" in report.get("reported", {}).values():
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

# Provenance: anonymized publishing checks, 2026-12-15.
# Next: SKILL.md
