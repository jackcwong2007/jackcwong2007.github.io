"""Turn Carleton program-map PDFs into src/planner/data/program-maps.json.

Usage:  python scripts/extract_program_maps.py <folder-of-pdfs>

Each map is an 8-column grid (1st-year Fall ... 4th-year Winter). The PDFs are
read with `pdftotext -layout` (poppler must be on PATH); course boxes are placed
into a column by their horizontal offset against the FALL/WINTER headers, and
the notes panel to the right of the grid is ignored.

File names look like `CSE-202630.pdf`, `AERO-A-202530.pdf`, `MECH-202530-1.pdf`.
Only the programs the planner knows about are read.
"""

import json
import pathlib
import re
import subprocess
import sys

# File names are "<PROGRAM>-<catalog>" in one of three styles:
#   CSE-202630.pdf, MECT-202530-May-2026.pdf, BIO-ELEC-202630-1.pdf   (catalog year)
#   CSE-24-25.pdf, SOFT-24-25v2.pdf, BIO-ELEC-23-24-1.pdf             (academic years)
#   23-24-ENG-PHYS.pdf                                                 (academic years, first)
NAME_PATTERNS = [
    re.compile(r"^(?P<yy1>\d{2})-(?P<yy2>\d{2})-(?P<prog>.+?)(?:-\d)?$"),
    re.compile(r"^(?P<prog>.+?)-(?P<yy1>\d{2})-(?P<yy2>\d{2})(?:v\d|-\d)?$"),
    re.compile(r"^(?P<prog>.+?)-(?P<year>2\d{5})(?:-1|-May-2026)?$"),
]


def split_name(stem):
    """(program id, catalog year) from a map file name, or None if it does not look like one."""
    for pat in NAME_PATTERNS:
        m = pat.match(stem)
        if not m:
            continue
        if "year" in m.groupdict():
            year = m.group("year")
        else:
            yy1, yy2 = int(m.group("yy1")), int(m.group("yy2"))
            if yy2 != yy1 + 1:
                return None
            year = f"20{yy1:02d}30"
        return m.group("prog").lower(), year
    return None


CODE_RE = re.compile(r"(?<![A-Za-z])([A-Z]{4}) (\d{4})(?!\d)")
HEADER_RE = re.compile(r"\b(FALL|WINTER)\b")
OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "planner" / "data" / "program-maps.json"

# Words that name an elective box; checked in this order.
ELECTIVE_WORDS = [
    ("Basic Science", "Basic Science"),
    ("Complementary", "Complementary Studies"),
    ("Engineering", "Engineering"),
    ("Science", "Science"),
]


def program_name(text):
    """The title printed at the top right of the map, e.g. 'COMPUTER SYSTEMS ENGINEERING'."""
    first = text.split("\n", 1)[0]
    m = re.search(r"Catalog Year:\s*\d+\s+(.*?)\s{2,}", first)
    return m.group(1).strip() if m else None


def layout_text(pdf):
    out = subprocess.run(["pdftotext", "-layout", str(pdf), "-"], capture_output=True, check=True)
    return out.stdout.decode("utf-8", errors="replace")


def parse(text):
    lines = text.split("\n")
    hdr = next(
        (i for i, l in enumerate(lines) if len(HEADER_RE.findall(l)) == 8),
        None,
    )
    if hdr is None:
        raise ValueError("no 8-column FALL/WINTER header found")
    offs = [m.start() for m in HEADER_RE.finditer(lines[hdr])]
    cutoff = offs[-1] + 20  # anything further right is the notes panel

    def column(x):
        return min(range(8), key=lambda k: abs(offs[k] - x))

    def window(c):
        end = offs[c + 1] - 2 if c < 7 else None
        return slice(max(0, offs[c] - 2), end)

    cells = {c: [] for c in range(8)}
    seen = set()
    last_elective = {}
    for i, line in enumerate(lines[hdr + 1:], start=hdr + 1):
        for m in CODE_RE.finditer(line):
            s = m.start()
            if s > cutoff:
                continue
            if line[:s].rstrip().endswith("/"):  # "SYSC 4907 / ELEC 4907 / ECOR 4907": keep the first
                continue
            code = f"{m.group(1)} {m.group(2)}"
            if code in seen:
                continue
            seen.add(code)
            cells[column(s)].append({"code": code})
        for m in re.finditer(r"\bElective\b", line):
            s = m.start()
            if s > cutoff:
                continue
            c = column(s)
            # A box label wraps over lines ("Complementary" / "Studies Elective"): one box, not two.
            if i - last_elective.get(c, -99) <= 4:
                last_elective[c] = i
                continue
            last_elective[c] = i
            label = "Complementary Studies"
            # The label word sits on a line just above or below the "Elective" word; take the nearest.
            for dist in (0, -1, 1, -2, 2, -3):
                j = i + dist
                if not hdr < j < len(lines):
                    continue
                seg = lines[j][window(c)]
                found = next((v for k, v in ELECTIVE_WORDS if k in seg), None)
                if found:
                    label = found
                    break
            cells[c].append({"elective": label})
    return cells


def main():
    folder = pathlib.Path(sys.argv[1])
    result = {}
    for pdf in sorted(folder.glob("*.pdf")):
        found = split_name(pdf.stem)
        if not found:
            continue
        pid, year = found
        text = layout_text(pdf)
        cells = parse(text)
        columns = [cells[c] for c in range(8)]
        entry = result.setdefault(pid, {"name": program_name(text), "years": {}})
        entry["years"][year] = {"source": pdf.name, "columns": columns}
        counts = [len(c) for c in columns]
        print(f"{pdf.name}: {sum(counts)} boxes, per column {counts}", file=sys.stderr)
    OUT.write_text(json.dumps(dict(sorted(result.items())), indent=1) + "\n", encoding="utf-8")
    print(f"wrote {OUT}", file=sys.stderr)


if __name__ == "__main__":
    main()
