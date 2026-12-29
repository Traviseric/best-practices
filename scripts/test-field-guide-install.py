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

    def test_find_an_edit_in_real_container_structures_after_install(self):
        from zipfile import ZipFile

        self.call()
        tool = self.copy / "02-is-it-the-same-file" / "check.py"
        edit = self.root / "edit.json"
        edit.write_text(json.dumps({"previous": "Send the original.", "approved": "Send a copy."}))
        doc = self.root / "draft with spaces.docx"
        with ZipFile(doc, "w") as z:
            z.writestr("word/document.xml", (
                '<w:document xmlns:w="urn:word"><w:body><w:p><w:r><w:t>Notice</w:t></w:r></w:p>'
                '<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Send a co</w:t></w:r><w:r><w:t>py.</w:t></w:r>'
                '<w:del><w:r><w:delText> Send the original.</w:delText></w:r></w:del></w:p></w:tc></w:tr>'
                '</w:tbl></w:body></w:document>'))
            z.writestr("word/header1.xml", "<p>Send the original.</p>")
        ebook = self.root / "sent.epub"
        with ZipFile(ebook, "w") as z:
            z.writestr("META-INF/container.xml", '<container><rootfile full-path="OPS/book.opf"/></container>')
            z.writestr("OPS/book.opf", (
                '<package xmlns="urn:opf"><manifest>'
                '<item id="A" href="p%201.xhtml" media-type="application/xhtml+xml"/>'
                '<item id="B" href="p2.xhtml" media-type="application/xhtml+xml"/>'
                '</manifest><spine><itemref idref="B"/><itemref idref="A"/></spine></package>'))
            z.writestr("OPS/p 1.xhtml", "<html><body>Send the <i>orig</i>inal.</body></html>")
            z.writestr("OPS/p2.xhtml", (
                "<html><head><title>Send a copy.</title></head><body>"
                "<script>Send a copy.</script><p hidden='hidden'>Send a copy.</p></body></html>"))
        both = self.root / "checklist.txt"
        both.write_text("Send a\ncopy.\nAt the desk: Send the original.", encoding="utf-8-sig")
        other = self.root / "earlier.md"
        other.write_text("Resend a copy. Send a copy.1")
        bad = self.root / "damaged.epub"
        bad.write_bytes(b"not a book")
        files = [doc, ebook, both, other, bad]
        originals = {path: path.read_bytes() for path in files}

        def call(copies, expect):
            p = subprocess.run([sys.executable, "-B", tool, "--edit", edit, *copies],
                               cwd=self.root, capture_output=True, text=True, timeout=30)
            self.assertEqual(p.returncode, expect, p.stderr)
            for private in ("Send", "original.", "draft with spaces", "damaged.epub", str(self.root)):
                self.assertNotIn(private, p.stdout + p.stderr)
            return json.loads(p.stdout)["copies"]

        self.assertEqual(call([doc], 0)[0]["approved"], [2])
        self.assertEqual(call([ebook], 1)[0]["previous"], [2])
        copies = call(files, 2)
        self.assertEqual([r["result"] for r in copies],
                         ["approved_only", "previous_only", "both", "neither", "unreadable"])
        self.assertEqual(copies[1]["unit"], "spine item")
        self.assertEqual(copies[2]["approved"], [1])
        self.assertEqual(originals, {path: path.read_bytes() for path in files})

    def test_page_turn_and_scan_are_not_missing_words(self):
        try:
            import pymupdf
        except ImportError:
            self.skipTest("Optional PDF reader unavailable")
        tool = INSTALL.parent / "02-is-it-the-same-file" / "check.py"
        edit = self.root / "edit.json"
        edit.write_text('{"approved": "Send a copy.", "previous": "Send the original."}')
        paper = self.root / "proof.pdf"
        empty = self.root / "no-text.pdf"
        with pymupdf.open() as file:
            file.new_page()
            file.save(empty)
            file.new_page().insert_text((72, 80), "Send a\ncopy.")
            file.new_page().insert_text((72, 80), "Send the original.")
            file.save(paper)
        run = subprocess.run([sys.executable, "-B", tool, "--edit", edit, paper, empty],
                             cwd=self.root, capture_output=True, text=True, timeout=30)
        self.assertEqual(run.returncode, 2)
        both, blank = json.loads(run.stdout)["copies"]
        self.assertEqual(both["result"], "both")
        self.assertEqual((both["approved"], both["previous"], both["without_text"]), ([2], [3], [1]))
        self.assertEqual(blank["result"], "unreadable")
        self.assertEqual(both["extractor"], "pymupdf")
        self.assertNotIn("original.", run.stdout)

    def test_an_edit_must_distinguish_the_two_versions(self):
        edit = self.root / "edit.json"
        for data in ({"approved": "same words", "previous": "same\nwords"},
                     {"approved": "text", "previous": " "}, {"previous": "text"}):
            edit.write_text(json.dumps(data))
            p = subprocess.run([sys.executable, INSTALL.parent / "02-is-it-the-same-file" / "check.py",
                                "--edit", edit, "copy.txt"], cwd=self.root, capture_output=True, timeout=30)
            self.assertEqual(p.returncode, 2)
            self.assertFalse(p.stdout)


if __name__ == "__main__":
    unittest.main()

# Provenance: repeat and interrupted installations of the December 2026 public guides.
# Next: field-guides/README.md
