#!/usr/bin/env python3
"""Repeatable release and privacy gate for the public best-practices repo.

Run before any version bump or push:
    python scripts/release-check.py

Checks:
1. Version parity across .claude-plugin/plugin.json, marketplace.json, CLAUDE.md, and LOG.md.
2. Skill frontmatter validation (scripts/validate-skills.py).
3. Verification gate self-test (skills/verification-gate/scripts/gate_runner.py --self-test).
4. Node unit tests for common-sense and last-mile (when node is installed).
5. Behavioral tests for guard-git-add-all and guard-git-history (.ps1 on Windows, .sh when bash works).
6. Privacy scrub across repo text files (no private paths, machine names, or internal repo names).
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

SKIP_DIRS = {".git", ".worktrees", "node_modules", "__pycache__", ".venv"}
# Historical audit receipts quote grep commands and public URLs from 2026-09-14.
SKIP_PRIVACY_FILES = {
    "scripts/release-check.py",
    "docs/receipts/2026-09-14-verification-gate.md",
}
TEXT_EXTS = {
    ".md", ".json", ".py", ".mjs", ".js", ".sh", ".ps1", ".yml", ".yaml",
    ".txt", ".template", ".csv",
}

# Build privacy patterns dynamically so this script does not contain raw private tokens.
PRIVACY_PATTERNS = [
    ("private code root", re.compile(r"[CDEF]:\\(?:TE-Code|Travis Eric)", re.IGNORECASE)),
    ("private machine name", re.compile(r"\b(?:" + "|".join([
        "Power" + "Station",
        "White" + "Nova",
        "Libs" + "Computer",
        "TE_" + "RAZER",
        "Sky" + "box",
    ]) + r")\b", re.IGNORECASE)),
    ("internal product name", re.compile(r"\b(?:" + "|".join([
        "FortList" + "OS",
        "thefort" + "list",
        "client-" + "factory",
        "Conver" + "sos",
        "Brand " + "Pass",
        "Marketing" + "OS",
        "Workforce" + "OS",
    ]) + r")\b", re.IGNORECASE)),
    ("internal registry path", re.compile(r"\.claude/registry/", re.IGNORECASE)),
]


def run(cmd: list[str], cwd: Path = ROOT, stdin_text: str | None = None) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        cmd,
        cwd=str(cwd),
        input=stdin_text,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=60,
    )


def check_version_parity() -> list[str]:
    errs: list[str] = []
    plugin = json.loads((ROOT / ".claude-plugin" / "plugin.json").read_text(encoding="utf-8-sig"))
    market = json.loads((ROOT / ".claude-plugin" / "marketplace.json").read_text(encoding="utf-8-sig"))
    p_ver = plugin.get("version")
    m_ver = (market.get("plugins") or [{}])[0].get("version")
    if not p_ver or p_ver != m_ver:
        errs.append(f"version mismatch: plugin.json={p_ver!r} vs marketplace.json={m_ver!r}")
        return errs

    claude_md = (ROOT / "CLAUDE.md").read_text(encoding="utf-8-sig")
    if f"v{p_ver}" not in claude_md:
        errs.append(f"CLAUDE.md does not mention current version v{p_ver}")

    log_md = (ROOT / "LOG.md").read_text(encoding="utf-8-sig")
    if f"v{p_ver}" not in log_md:
        errs.append(f"LOG.md has no entry for current version v{p_ver}")

    return errs


def check_privacy() -> list[str]:
    errs: list[str] = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for fname in filenames:
            path = Path(dirpath) / fname
            rel = path.relative_to(ROOT).as_posix()
            if rel in SKIP_PRIVACY_FILES:
                continue
            if path.suffix.lower() not in TEXT_EXTS and fname not in {"CLAUDE.md", "AGENTS.md", "README.md", "LOG.md"}:
                continue
            try:
                text = path.read_text(encoding="utf-8-sig", errors="replace")
            except OSError:
                continue
            for label, pat in PRIVACY_PATTERNS:
                m = pat.search(text)
                if m:
                    errs.append(f"privacy hit ({label}) in {rel}: {m.group(0)!r}")
    return errs


def run_hook_case(runner: list[str], command_str: str) -> str:
    payload = json.dumps({"tool_input": {"command": command_str}, "cwd": str(ROOT)})
    cp = run(runner, stdin_text=payload)
    if cp.returncode != 0:
        return f"EXIT:{cp.returncode} {cp.stderr.strip()}"
    try:
        out = json.loads(cp.stdout.strip().splitlines()[-1])
        return out["hookSpecificOutput"]["permissionDecision"]
    except Exception:
        return f"BAD-JSON:{cp.stdout[:120]!r}"


def find_working_exe(candidates: list[str | None], probe_args: list[str]) -> str | None:
    for cand in candidates:
        if not cand or not os.path.exists(cand):
            continue
        try:
            cp = run([cand, *probe_args])
            if cp.returncode == 0:
                return cand
        except OSError:
            continue
    return None


def check_git_hooks() -> list[str]:
    errs: list[str] = []
    add_cases = [
        ("git add -A", "deny"),
        ("git add .", "deny"),
        ("git commit -am \"wip\"", "deny"),
        ("git add -A -- docs/", "allow"),
        ("git add README.md LOG.md", "allow"),
        ("git commit -m \"never run git add -A\"", "allow"),
        ("git add -A # ALLOW-ADD-ALL", "allow"),
    ]
    hist_cases = [
        ("git commit --amend -m \"fix\"", "deny"),
        ("git push --force origin feature", "deny"),
        ("git push origin +main", "deny"),
        ("git push origin --delete main", "deny"),
        ("git push origin :master", "deny"),
        ("git push --force-with-lease origin feature # ALLOW-FORCE-PUSH", "allow"),
        ("git commit -m \"ban --amend in shared repos\"", "allow"),
        ("git push origin main", "allow"),
    ]

    runners: list[tuple[str, list[str], list[str]]] = []
    ps = find_working_exe(
        [shutil.which("powershell"), shutil.which("pwsh")],
        ["-NoProfile", "-Command", "Write-Output ok"],
    )
    if ps:
        runners.append((
            "ps1",
            [ps, "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(ROOT / "hooks" / "guard-git-add-all.ps1")],
            [ps, "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(ROOT / "hooks" / "guard-git-history.ps1")],
        ))
    bash = find_working_exe(
        [shutil.which("bash"), r"C:\Program Files\Git\bin\bash.exe", "/bin/bash"],
        ["-c", "echo ok"],
    )
    if bash:
        runners.append((
            "sh",
            [bash, str((ROOT / "hooks" / "guard-git-add-all.sh").as_posix())],
            [bash, str((ROOT / "hooks" / "guard-git-history.sh").as_posix())],
        ))

    if not runners:
        errs.append("no PowerShell or bash runner available to test git hooks")
        return errs

    for label, add_runner, hist_runner in runners:
        for cmd_str, expected in add_cases:
            got = run_hook_case(add_runner, cmd_str)
            if got != expected:
                errs.append(f"guard-git-add-all.{label}({cmd_str!r}): expected {expected}, got {got}")
        for cmd_str, expected in hist_cases:
            got = run_hook_case(hist_runner, cmd_str)
            if got != expected:
                errs.append(f"guard-git-history.{label}({cmd_str!r}): expected {expected}, got {got}")
    return errs


def main() -> int:
    failures: list[str] = []

    steps = [
        ("version parity", check_version_parity),
        ("privacy scrub", check_privacy),
        ("git guard hooks", check_git_hooks),
    ]
    for name, fn in steps:
        errs = fn()
        if errs:
            print(f"[FAIL] {name}")
            for e in errs:
                print(f"  - {e}")
            failures.extend(errs)
        else:
            print(f"[PASS] {name}")

    cmd_checks = [
        ("validate-skills", [sys.executable, "scripts/validate-skills.py"]),
        ("verification-gate self-test", [sys.executable, "skills/verification-gate/scripts/gate_runner.py", "--self-test"]),
    ]
    node = shutil.which("node")
    if node:
        cmd_checks.extend([
            ("common-sense look tests", [node, "--test", "skills/common-sense/scripts/look.test.mjs"]),
            ("common-sense receipt tests", [node, "--test", "skills/common-sense/scripts/receipt.test.mjs"]),
            ("last-mile handoff tests", [node, "--test", "skills/last-mile/scripts/handoff.test.mjs"]),
        ])

    for name, cmd in cmd_checks:
        cp = run(cmd)
        if cp.returncode != 0:
            print(f"[FAIL] {name}")
            out = (cp.stdout + "\n" + cp.stderr).strip()
            print("  " + out.replace("\n", "\n  ")[:800])
            failures.append(f"{name} exited {cp.returncode}")
        else:
            print(f"[PASS] {name}")

    if failures:
        print(f"\nRELEASE CHECK FAILED ({len(failures)} issue(s))")
        return 1
    print("\nRELEASE CHECK PASSED")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
