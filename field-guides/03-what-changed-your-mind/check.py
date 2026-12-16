"""Decode two human or model preferences. Standard library, Python 3.10+."""
import argparse
import json


def decide(ab, ba):
    first = {"left": "A", "right": "B", "tie": None}[ab]
    second = {"left": "B", "right": "A", "tie": None}[ba]
    if first is None or second is None:
        result = "two_ties" if first == second else "one_tie"
    elif first != second:
        result = "split"
    else:
        result = "consistent"
    return {
        "A_then_B": first, "B_then_A": second, "result": result,
        "preferred": first if result == "consistent" else None,
        "quality": "unmeasured",
        "next": {
            "consistent": "Check the reasons and any disqualifying defect before choosing.",
            "split": "Look at the two cited passages. Order alone cannot explain the split.",
            "one_tie": "Inspect the deciding difference with the same task.",
            "two_ties": "Keep the current version unless a separate check breaks the tie.",
        }[result],
    }


def self_test():
    outcomes = [
        ("left", "right", "consistent", "A"),
        ("right", "left", "consistent", "B"),
        ("left", "left", "split", None),
        ("right", "right", "split", None),
        ("tie", "tie", "two_ties", None),
        ("left", "tie", "one_tie", None),
        ("tie", "right", "one_tie", None),
        ("tie", "left", "one_tie", None),
        ("right", "tie", "one_tie", None),
    ]
    for ab, ba, result, preferred in outcomes:
        check = decide(ab, ba)
        if (check["result"], check["preferred"]) != (result, preferred):
            raise RuntimeError("Order check failed")
    return {"self_test": "passed", "cases": len(outcomes)}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    mode = p.add_mutually_exclusive_group()
    mode.add_argument("--self-test", action="store_true")
    mode.add_argument("--demo", action="store_true")
    p.add_argument("picks", nargs="*", metavar="pick", help="left, right or tie for AB then BA")
    args = p.parse_args()
    if len(args.picks) != (0 if args.demo or args.self_test else 2) or any(
            pick not in ("left", "right", "tie") for pick in args.picks):
        p.error("Choose --self-test, --demo, or two picks from left, right and tie")
    if args.self_test:
        result = self_test()
    elif args.demo:
        result = {"left_left": decide("left", "left"), "left_right": decide("left", "right")}
    else:
        result = decide(*args.picks)
    print(json.dumps(result, indent=2))
    return int("preferred" in result and not result["preferred"])


if __name__ == "__main__":
    raise SystemExit(main())

# Provenance: the accompanying dated field report and its rehearsal.
# Next: SKILL.md for scope, interpretation and handoff.
