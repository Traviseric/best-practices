"""Compare text exports or find a last edit in reader files. Python 3.10+. PDF needs PyMuPDF or pypdf."""
import argparse
import hashlib
from io import BytesIO
from itertools import zip_longest
import json
from pathlib import Path
import xml.etree.ElementTree as ET
from zipfile import ZipFile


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


def edit_phrases(path):
    try:
        data = json.loads(path.read_text(encoding="utf-8-sig"))
    except (OSError, ValueError) as exc:
        raise ValueError("Use a UTF-8 edit file with approved and previous wording") from exc
    keys = ("approved", "previous")
    if (not isinstance(data, dict) or set(data) != set(keys)
            or not all(isinstance(data[k], str) and data[k].strip() for k in keys)):
        raise ValueError("Give one approved and one previous phrase")
    phrases = {key: " ".join(data[key].split()) for key in keys}
    if phrases["approved"] == phrases["previous"]:
        raise ValueError("The phrases match after reflow. Pick a wording change")
    return phrases


def xml_part(package, path):
    data = package.read(path)
    if b"<!ENTITY" in data:
        raise ValueError
    return ET.fromstring(data)


def word_sections(package):
    doc = xml_part(package, "word/document.xml")
    for p in doc.findall(".//{*}body//{*}p"):
        pieces = []
        for el in p.iter():
            tag = el.tag.rsplit("}", 1)[-1]
            if tag == "t":
                pieces.append(el.text or "")
            elif tag in ("tab", "br", "cr"):
                pieces.append(" ")
        yield "".join(pieces)


def chapter_text(node):
    # Join across inline styling, including a word split by italics.
    tag = node.tag.rsplit("}", 1)[-1].lower()
    if tag in {"script", "style", "template"} or "hidden" in node.attrib:
        return
    block = tag in {"article", "blockquote", "br", "div", "h1", "h2", "h3", "h4", "h5", "h6",
                    "hr", "li", "p", "pre", "section", "td", "th", "tr"}
    if block:
        yield " "
    yield node.text or ""
    for child in node:
        yield from chapter_text(child)
        yield child.tail or ""
    if block:
        yield " "


def epub_sections(package):
    import posixpath
    from urllib.parse import unquote, urlsplit

    root = xml_part(package, "META-INF/container.xml").find(".//{*}rootfile")
    opf = root.attrib["full-path"]
    doc = xml_part(package, opf)
    manifest = {item.attrib["id"]: item for item in doc.findall("{*}manifest/{*}item")}
    for ref in doc.findall("{*}spine/{*}itemref"):
        item = manifest[ref.attrib["idref"]]
        href = urlsplit(item.attrib["href"])
        if href.scheme or href.netloc or item.get("media-type") != "application/xhtml+xml":
            raise ValueError
        path = posixpath.normpath(posixpath.join(posixpath.dirname(opf), unquote(href.path)))
        body = xml_part(package, path).find("{*}body")
        yield "".join(chapter_text(body))


def sections(raw, suffix, record):
    if suffix in (".txt", ".md"):
        yield " ".join(words(raw))
    elif suffix == ".pdf":
        try:
            import pymupdf
        except ImportError:
            from pypdf import PdfReader

            record["extractor"] = "pypdf"
            book = PdfReader(BytesIO(raw))
            if book.is_encrypted:
                raise ValueError
            for page in book.pages:
                yield page.extract_text()
        else:
            record["extractor"] = "pymupdf"
            with pymupdf.open(stream=raw, filetype="pdf") as book:
                if book.needs_pass:
                    raise ValueError
                for page in book:
                    yield page.get_text()
    else:
        with ZipFile(BytesIO(raw)) as package:
            if suffix == ".epub":
                yield from epub_sections(package)
            else:
                yield from word_sections(package)


UNITS = {".txt": "file", ".md": "file", ".pdf": "page", ".docx": "paragraph", ".epub": "spine item"}


def find_edit(path, number, phrases):
    suffix = path.suffix.lower()
    record = {"copy": number, "result": "unreadable"}
    if suffix not in UNITS:
        return {**record, "reason": "Use DOCX, EPUB, PDF, TXT or MD"}
    try:
        raw = path.read_bytes()
        record.update(format=suffix[1:], unit=UNITS[suffix], extractor="stdlib", sha256=hashlib.sha256(raw).hexdigest())
        hits = {k: [] for k in phrases}
        blank = []
        count = 0
        for count, text in enumerate(sections(raw, suffix, record), 1):
            line = " ".join(text.split())
            if not line:
                blank.append(count)
                continue
            for key, phrase in phrases.items():
                if f" {phrase} " in f" {line} ":
                    hits[key].append(count)
        if count == len(blank):
            return {**record, "reason": "No readable text. Inspect the original visually"}
    except ImportError:
        return {**record, "reason": "For PDF text install PyMuPDF with python -m pip install pymupdf"}
    except Exception:
        # Parsers can include private paths or passages in exceptions. Preserve other copies.
        if record.get("extractor") == "pypdf":
            return {**record, "reason": "pypdf could not read this copy. Inspect it visually or try PyMuPDF"}
        return {**record, "reason": "Cannot read this export. Check its format and try a fresh copy"}
    found = [key for key, places in hits.items() if places]
    result = found[0] + "_only" if len(found) == 1 else "both" if found else "neither"
    return {**record, "result": result, "units": count, "without_text": blank, **hits}


def check_edit(edit, files):
    phrases = edit_phrases(edit)
    rows = [find_edit(path, i, phrases) for i, path in enumerate(files, 1)]
    return {
        "result": ("unreadable" if any(r["result"] == "unreadable" for r in rows) else
                   "approved_only" if all(r["result"] == "approved_only" for r in rows) else "compare"),
        "copies": rows,
        "scope": "One edit in extracted text. Locations start at 1. A match cannot certify the whole file.",
        "next": "Inspect the reported locations and any image-only pages in the files the reader receives.",
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    mode = p.add_mutually_exclusive_group()
    mode.add_argument("--self-test", action="store_true")
    mode.add_argument("--demo", action="store_true")
    mode.add_argument("--edit", type=Path, help="JSON with approved and previous phrases to find in each copy")
    p.add_argument("files", nargs="*", type=Path, metavar="file")
    args = p.parse_args()
    if args.edit:
        if not args.files:
            p.error("Give at least one reader file after the edit")
        try:
            result = check_edit(args.edit, args.files)
        except ValueError as exc:
            p.error(str(exc))
        print(json.dumps(result, indent=2))
        return {"approved_only": 0, "compare": 1, "unreadable": 2}[result["result"]]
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
