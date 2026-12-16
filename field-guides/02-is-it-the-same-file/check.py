"""Compare two UTF-8 text exports in reading order. Standard library, Python 3.10+."""
import argparse
import hashlib
from itertools import zip_longest
import json
from pathlib import Path


def words(data):
    if data.startswith((b"%PDF-", b"PK\x03\x04")) or b"\x00" in data:
        raise ValueError("Export both documents to plain UTF-8 text first")
    parts = data.decode("utf-8-sig").split()
    if not parts:
        raise ValueError("An empty export cannot establish a match")
    return parts


def compare(left, right):
    a, b = words(left), words(right)
    first = next((i for i, pair in enumerate(zip_longest(a, b), 1) if pair[0] != pair[1]), None)
    status = "identical_bytes" if left == right else "same_words" if first is None else "different_words"
    return {
        "result": status,
        "approved": {"words": len(a), "sha256": hashlib.sha256(left).hexdigest()},
        "candidate": {"words": len(b), "sha256": hashlib.sha256(right).hexdigest()},
        "first_change": None if first is None else {"word": first},
        "layout": "unmeasured",
        "next": ("Inspect the first difference in both originals." if first else
                 "Inspect a page where placement or line breaks matter."),
    }


def read_files(a, b):
    if not (a.is_file() and b.is_file()) or a.samefile(b):
        raise ValueError("Use two distinct regular files")
    return compare(a.read_bytes(), b.read_bytes())


def demo():
    original = b"Keep the receipt.\nSend a copy."
    return {
        "reflow": compare(original, b"Keep the receipt. Send a copy.")["result"],
        "edit": compare(original, b"Keep the receipt.\nSend the original.")["first_change"],
        "layout": "unmeasured",
    }


def self_test():
    checks = [
        compare(b"same", b"same")["result"] == "identical_bytes",
        compare(b"one\ntwo", b"one two")["result"] == "same_words",
        compare(b"one two", b"two one")["first_change"] == {"word": 1},
        compare(b"x x", b"x")["first_change"] == {"word": 2},
        compare(b"x", b"x y")["first_change"] == {"word": 2},
        compare(b"go.", b"go")["result"] == "different_words",
        compare(b"\xef\xbb\xbfhi", b"hi")["result"] == "same_words",
        demo()["edit"] == {"word": 5},
    ]
    for bad in (b"", b" ", b"\xff", b"%PDF-1.7", b"\x00"):
        try:
            words(bad)
        except ValueError:
            checks.append(True)
        else:
            checks.append(False)
    if not all(checks):
        raise RuntimeError("Text comparison self-test failed")
    return {"self_test": "passed", "cases": len(checks)}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    mode = p.add_mutually_exclusive_group()
    mode.add_argument("--self-test", action="store_true")
    mode.add_argument("--demo", action="store_true")
    p.add_argument("files", nargs="*", type=Path, metavar="text")
    args = p.parse_args()
    if len(args.files) != (0 if args.demo or args.self_test else 2):
        p.error("Choose --self-test, --demo, or two text files in approved, candidate order")
    try:
        result = self_test() if args.self_test else demo() if args.demo else read_files(*args.files)
    except (OSError, ValueError) as exc:
        p.error(str(exc))
    print(json.dumps(result, indent=2))
    return int(result.get("result") == "different_words")


if __name__ == "__main__":
    raise SystemExit(main())

# Provenance: the accompanying dated field report and its rehearsal.
# Next: SKILL.md for scope, interpretation and handoff.
