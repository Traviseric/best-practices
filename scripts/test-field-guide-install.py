"""Exercise the public command in a fresh folder. Never touch the operator's installed tools."""
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

INSTALL = Path(__file__).resolve().parents[1] / "field-guides" / "install.py"


class FieldGuides(unittest.TestCase):
    def setUp(self):
        scratch = TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name)
        self.parent = self.root / "tools with spaces"
        self.copy = self.parent / "before-you-hit-send"

    def call(self, *args, expect=0):
        p = subprocess.run([sys.executable, "-B", INSTALL, "--to", self.parent, *args],
                           cwd=self.root, capture_output=True, text=True, timeout=120)
        self.assertEqual(p.returncode, expect, p.stderr)
        return p

    def test_a_check_alone_creates_nothing(self):
        self.call("--check", expect=1)
        self.assertFalse(self.parent.exists())

    def test_install_verify_and_repeat_without_touching_another_skill(self):
        other = self.parent / "another-tool" / "SKILL.md"
        other.parent.mkdir(parents=True)
        other.write_text("keep")
        result = json.loads(self.call("--json").stdout)
        start = self.copy / "SKILL.md"
        self.assertEqual(result["status"], "installed")
        self.assertEqual(Path(result["skill"]), start)
        self.assertEqual(result["guides"], 5)
        self.assertEqual(result["files"], 17)
        self.assertGreater(result["checks"], result["guides"])
        times = {p: p.stat().st_mtime_ns for p in self.copy.rglob("*") if p.is_file()}
        self.assertEqual(len(times), 17)
        self.assertTrue(all(p.name in {"README.md","SKILL.md","check.py"} for p in times))
        for p in times:
            source = INSTALL.parent / p.relative_to(self.copy)
            self.assertEqual(p.read_bytes(), source.read_bytes())
        self.assertEqual(json.loads(self.call("--check","--json").stdout)["status"], "current")
        self.assertIn("SKILL.md", self.call().stdout)
        self.assertEqual(times, {p:p.stat().st_mtime_ns for p in times})
        self.assertEqual(other.read_text(), "keep")

    def test_never_run_or_overwrite_a_changed_copy(self):
        self.call()
        path = self.copy / "05-did-anyone-use-it" / "check.py"
        changed = "open('ran.txt','w').close()"
        path.write_text(changed)
        for args in [(),("--check",)]:
            result = self.call(*args, expect=1)
            self.assertIn("fresh",result.stderr)
            self.assertIn("05-did-anyone-use-it",result.stderr)
            self.assertEqual(result.stdout, "")
        self.assertEqual(path.read_text(),changed)
        self.assertEqual(list(self.root.rglob("ran.txt")), [])

    def test_a_partial_copy_is_not_a_working_installation(self):
        self.copy.mkdir(parents=True)
        (self.copy / "notes.txt").write_text("keep")
        self.call(expect=1)
        self.assertEqual([p.name for p in self.copy.iterdir()], ["notes.txt"])

    def test_compare_two_exports_from_outside_the_repository(self):
        self.parent = self.root / "agent-skills"
        self.call()
        approved = self.root / "approved.txt"
        received = self.root / "received.txt"
        originals = {approved: b"Invoice ready. Send a copy.", received: b"Invoice ready.\nSend the original."}
        for path, contents in originals.items():
            path.write_bytes(contents)
        command = "agent-skills/before-you-hit-send/02-is-it-the-same-file/check.py approved.txt received.txt"
        self.assertIn("python " + command, (INSTALL.parents[1] / "README.md").read_text(encoding="utf8"))
        run = subprocess.run([sys.executable, *command.split()], cwd=self.root,
                             capture_output=True, text=True, timeout=30)
        self.assertEqual(run.returncode, 1, run.stderr)
        result = json.loads(run.stdout)
        self.assertEqual(result["result"], "different_words")
        self.assertEqual(result["first_change"], {"word": 4})
        self.assertNotIn("Invoice", run.stdout)
        self.assertEqual({p: p.read_bytes() for p in originals}, originals)


if __name__ == "__main__":
    unittest.main()

# Provenance: repeat and interrupted installations of the December 2026 public guides.
# Next: field-guides/README.md
