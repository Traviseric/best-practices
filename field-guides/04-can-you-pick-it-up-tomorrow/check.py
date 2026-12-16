"""Record a short file list here and check it from another folder. Python 3.10+."""
import argparse
import hashlib
import json
from pathlib import Path, PureWindowsPath
import re
import tempfile


def local(root, name):
    """Accept portable relative names only. Resolve no shortcuts outside the handoff."""
    if not isinstance(name, str) or not name.strip() or PureWindowsPath(name).drive:
        raise ValueError("Use relative file names")
    parts = name.split("/")
    if any(part in ("", ".", "..") or part.endswith((" ", ".")) or
           re.search(r'[<>:"\\|?*\x00-\x1f]', part) or
           re.fullmatch(r"(?i)(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?", part)
           for part in parts):
        raise ValueError("Use ordinary relative names with forward slashes")
    path = root.joinpath(*parts)
    if not path.resolve().is_relative_to(root.resolve()) or path.is_symlink():
        raise ValueError("Keep files inside the handoff and avoid links")
    return path


def digest(path):
    if not path.is_file() or not path.stat().st_size:
        raise ValueError("Choose nonempty, regular files")
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def unique(names):
    if not names or len(set(n.casefold() for n in names)) != len(names):
        raise ValueError("Supply a nonempty set of distinct names")


def save(root, manifest, names):
    unique(names)
    output = local(root, manifest)
    files = {name: digest(local(root, name)) for name in names}
    with output.open("x", encoding="utf-8", newline="\n") as f:
        json.dump({"sha256": files}, f, indent=2, sort_keys=True)
        f.write("\n")
    return {"result": "recorded", "files": len(files)}


def distinct_keys(pairs):
    if len(dict(pairs)) != len(pairs):
        raise ValueError("Duplicate key in manifest")
    return dict(pairs)


def check(root, manifest):
    source = local(root, manifest)
    if not source.is_file():
        raise ValueError("Supply an existing manifest")
    data = json.loads(source.read_text(encoding="utf-8"), object_pairs_hook=distinct_keys)
    if not isinstance(data, dict) or set(data) != {"sha256"} or not isinstance(data["sha256"], dict):
        raise ValueError("Invalid manifest")
    unique(data["sha256"])
    missing, changed = [], []
    for name, expected in data["sha256"].items():
        if not isinstance(expected, str) or not re.fullmatch("[0-9a-f]{64}", expected):
            raise ValueError("Invalid digest")
        path = local(root, name)
        try:
            info = path.stat()
        except FileNotFoundError:
            missing.append(name)
            continue
        if not path.is_file() or not info.st_size or digest(path) != expected:
            changed.append(name)
    return {"result": "incomplete" if missing or changed else "matched", "files": len(data["sha256"]),
            "missing": missing, "changed": changed, "next_action_tested": False}


def demo():
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        (folder / "plan.txt").write_bytes(b"Open proof.txt before submitting anything.")
        proof = folder / "proof.txt"
        proof.write_bytes(b"Existing submission recorded.")
        save(folder, "list.json", ["plan.txt", "proof.txt"])
        parked = proof.rename(folder / "other.txt")
        before = check(folder, "list.json")
        parked.rename(proof)
        return {"before": before, "after": check(folder, "list.json")}


def self_test():
    run = demo()
    checks = [run["before"]["missing"] == ["proof.txt"], run["after"]["result"] == "matched",
              run["after"]["next_action_tested"] is False]
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        item = folder / "file"
        item.write_bytes(b"version 1")
        save(folder, "list.json", ["file"])
        item.write_bytes(b"version 2")
        checks.append(check(folder, "list.json")["changed"] == ["file"])
        for bad in ("../out", "C:/out", "/out", "x\\..\\a", "", "folder//a", "file:stream", "CON.txt"):
            try:
                local(folder, bad)
            except ValueError:
                checks.append(True)
            else:
                checks.append(False)
        try:
            save(folder, "list.json", ["file"])
        except FileExistsError:
            checks.append(True)
        else:
            checks.append(False)
    if not all(checks):
        raise RuntimeError("Handoff self-test failed")
    return {"self_test": "passed", "cases": len(checks)}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    mode = p.add_mutually_exclusive_group(required=True)
    mode.add_argument("--self-test", action="store_true")
    mode.add_argument("--demo", action="store_true")
    mode.add_argument("--save", nargs="+", metavar="name", help="new list name followed by files")
    mode.add_argument("--check", metavar="list")
    args = p.parse_args()
    try:
        if args.self_test:
            result = self_test()
        elif args.demo:
            result = demo()
        elif args.save:
            result = save(Path.cwd(), args.save[0], args.save[1:])
        else:
            result = check(Path.cwd(), args.check)
    except (ValueError, OSError, RuntimeError) as exc:
        p.error(str(exc))
    print(json.dumps(result, indent=2))
    return int(result.get("result") == "incomplete")


if __name__ == "__main__":
    raise SystemExit(main())

# Provenance: the accompanying dated field report and its rehearsal.
# Next: SKILL.md for scope, interpretation and handoff.
