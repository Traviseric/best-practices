"""Keep counter changes separate from evidence of use. Python 3.10+."""
import argparse
import json
import re


def observe(before, after, checks=None, jobs=()):
    if min(before, after) < 0 or (checks is not None and checks < 0):
        raise ValueError("Counts must be nonnegative")
    if any(not re.fullmatch("[A-Za-z0-9_-]{1,32}", job) for job in jobs):
        raise ValueError("Use short local job codes with letters, digits, underscores or hyphens")
    delta = after - before
    return {
        "before": before, "after": after, "delta": delta, "own_checks": checks,
        "result": "decreased" if delta < 0 else "observed",
        "applied_jobs": len({job.casefold() for job in jobs}) if jobs else None,
        "repeated_codes": len(jobs) - len({job.casefold() for job in jobs}),
        "independent_readers": None, "sales": None,
        "next": ("Check the asset, time window and counter history." if delta < 0 else
                 "Ask what changed on another job." if jobs else
                 "Find a specific use of this edition on a real task."),
    }


def demo():
    return {"counter_only": observe(8, 8, 1),
            "practice": observe(8, 9, 1, ["proof-1", "proof-1", "proof-2"])}


def self_test():
    run = demo()
    checks = [
        run["counter_only"]["delta"] == 0,
        run["counter_only"]["applied_jobs"] is None,
        run["practice"]["applied_jobs"] == 2,
        run["practice"]["repeated_codes"] == 1,
        run["practice"]["sales"] is None,
        observe(10, 10, 1)["independent_readers"] is None,
        observe(10, 2)["result"] == "decreased",
        observe(0, 0)["own_checks"] is None,
        observe(0, 0, 0, ["job", "JOB"])["applied_jobs"] == 1,
    ]
    for values in [(-1, 0), (1, -1), (1, 1, -1), (1, 1, 0, [""])]:
        try:
            observe(*values)
        except ValueError:
            checks.append(True)
        else:
            checks.append(False)
    if not all(checks):
        raise RuntimeError("Use self-test failed")
    return {"self_test": "passed", "cases": len(checks)}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    mode = p.add_mutually_exclusive_group()
    mode.add_argument("--self-test", action="store_true")
    mode.add_argument("--demo", action="store_true")
    p.add_argument("counts", nargs="*", type=int, metavar="count")
    p.add_argument("--checks", type=int, help="known internal requests")
    p.add_argument("--job", action="append", default=[], help="one local code per documented reader job")
    args = p.parse_args()
    if args.demo or args.self_test:
        if args.counts or args.checks is not None or args.job:
            p.error("Use --demo or --self-test alone")
        result = self_test() if args.self_test else demo()
    else:
        if len(args.counts) != 2:
            p.error("Supply the earlier and later counter for one asset")
        try:
            result = observe(*args.counts, args.checks, args.job)
        except ValueError as exc:
            p.error(str(exc))
    print(json.dumps(result, indent=2))
    return int(result.get("result") == "decreased")


if __name__ == "__main__":
    raise SystemExit(main())

# Provenance: the accompanying dated field report and its rehearsal.
# Next: SKILL.md for scope, interpretation and handoff.
