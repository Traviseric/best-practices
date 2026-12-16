"""Run an installer in a disposable home. Pass bash, pwsh, or powershell."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
shell = sys.argv[1]
is_bash = Path(shell).stem == "bash"


def run(mode, expected):
    env = dict(os.environ, HOME=str(home), KIT_TEST_HOME=str(home))
    if is_bash:
        cmd = [shell, "./install.sh"] + (["--" + mode] if mode else [])
    else:
        arg = "-" + mode if mode else ""
        cmd = [shell, "-NoProfile", "-Command",
               "$ErrorActionPreference='Stop'; Set-Variable HOME $env:KIT_TEST_HOME -Force; "
               "if ($HOME -ne $env:KIT_TEST_HOME) {exit 99}; "
               f"& ./install.ps1 {arg}; exit $LASTEXITCODE"]
    result = subprocess.run(cmd, cwd=root, env=env, capture_output=True, text=True)
    if result.returncode != expected:
        raise AssertionError((mode, result.returncode, result.stdout, result.stderr))


with tempfile.TemporaryDirectory(prefix="kit test ") as temp:
    home = Path(temp)
    (home / ".codex").mkdir()
    run("check", 1)
    assert not (home / ".claude").exists()
    run("copy", 0)
    run("check", 0)
    run("", 0)
    for agent in [".claude", ".codex"]:
        assert (home / agent / "skills/first-run/SKILL.md").is_file()
    custom = home / ".codex/skills/first-run/my notes.md"
    custom.write_text("keep this")
    run("check", 1)
    run("copy", 1)
    assert custom.read_text() == "keep this"
    if not is_bash or os.name != "nt":
        # Windows Git Bash may emulate symlinks by copying the target.
        custom.unlink()
        dest = custom.parent
        dest.rename(home / "other")
        try:
            dest.symlink_to(home / "other", target_is_directory=True)
        except OSError:
            print("Link test skipped on a host without symlink support")
        else:
            run("check", 1)
            run("", 1)
            assert dest.is_symlink()
            dest.unlink()
            dest.symlink_to(root / "skills/first-run", target_is_directory=True)
            run("check", 0)
print("PASS", shell)

# Provenance: installer review, 2026-12-15.
# Next: README.md
