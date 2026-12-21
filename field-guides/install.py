"""Install the five public checks into one skills directory. Python 3.10+, no downloads."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory

SOURCE = Path(__file__).resolve().parent
NAME = "before-you-hit-send"


def contents():
    # Follow only the five local routes in the public skill. Never copy a whole working tree.
    index = (SOURCE / "SKILL.md").read_text(encoding="utf8")
    folders = re.findall(r"\]\((\d\d-[a-z0-9-]+)/SKILL\.md\)", index)
    if [name[:2] for name in folders] != ["01", "02", "03", "04", "05"]:
        raise ValueError("Check the five numbered links in field-guides/SKILL.md.")
    files = [Path("SKILL.md"), Path("README.md")]
    for folder in folders:
        files.extend(Path(folder) / f for f in ("SKILL.md", "README.md", "check.py"))
    for path in files:
        if (SOURCE / path).resolve(strict=True) != SOURCE / path:
            raise ValueError(f"Expected an ordinary source file at {path}.")
    return {path:(SOURCE / path).read_bytes() for path in files}


def compare(folder, files):
    # Check every file before executing any installed checker.
    for relative, expected in files.items():
        path = folder / relative
        if path.resolve() != path or not path.is_file() or path.read_bytes() != expected:
            raise ValueError(f"Missing or different file at {path}. Choose a fresh --to folder. Nothing was replaced.")


def test_copy(folder, files):
    compare(folder, files)
    counts = {}
    for path in files:
        if path.name != "check.py":
            continue
        run = subprocess.run([sys.executable, "-I", "-B", "check.py", "--self-test"],
                             cwd=folder / path.parent, capture_output=True, timeout=60)
        report = json.loads(run.stdout) if run.returncode == 0 else None
        if (not isinstance(report, dict) or report.get("self_test") != "passed" or
                type(report.get("cases")) is not int or report["cases"] < 1):
            raise ValueError(f"Self-test failed in {path.parent}.")
        counts[path.parent.name] = report["cases"]
    return counts


def install(parent, check):
    files = contents()
    parent = parent.expanduser().resolve()
    folder = parent / NAME
    status = "current"
    if not os.path.lexists(folder):
        if check:
            raise ValueError(f"Missing installation at {folder}.")
        parent.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=parent) as tmp:
            draft = Path(tmp) / NAME
            for path, data in files.items():
                (draft / path).parent.mkdir(exist_ok=True, parents=True)
                (draft / path).write_bytes(data)
            test_copy(draft, files)
            if os.path.lexists(folder):
                raise ValueError(f"{folder} appeared during installation. Retry with --check.")
            draft.rename(folder)
        status = "installed"
    counts = test_copy(folder, files)
    return {"status":status, "skill":str(folder / "SKILL.md"), "files":len(files),
            "guides":len(counts), "checks":sum(counts.values()), "byGuide":counts}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--to", type=Path, required=True, help="Parent directory for the before-you-hit-send folder")
    parser.add_argument("--check", action="store_true", help="Check the existing copy without installing")
    parser.add_argument("--json", action="store_true", help="Print the result for an agent")
    args = parser.parse_args()
    if sys.version_info < (3, 10):
        parser.error("Use Python 3.10 or newer.")
    try:
        result = install(args.to, args.check)
    except (OSError, ValueError, subprocess.TimeoutExpired) as exc:
        parser.exit(1, f"Field guide check failed. {exc}\n")
    if args.json:
        print(json.dumps(result, indent=2))
    else:
        print(f"{result['status'].capitalize()}. {result['guides']} guides passed {result['checks']} self-tests.")
        print(f"Give your agent {result['skill']}")
        print("Ask it to choose one check on a finished job and show you the evidence.")


if __name__ == "__main__":
    main()

# Provenance: the five public field guide directories and their local self-tests, December 2026.
# Next: SKILL.md for the decision and evidence to return.
