"""Scrape prerequisites from Carleton's undergraduate calendar into
src/planner/data/prerequisites.json.

Usage:  python scripts/scrape_carleton_calendar.py
"""

import html
import json
import pathlib
import re
import time

import requests

SUBJECTS = ["SYSC", "ELEC", "ECOR", "MATH", "PHYS", "CHEM", "CCDP", "BIOL", "MECH", "MAAE", "AERO", "MECT", "COMP", "STAT", "ERTH"]
URL = "https://calendar.carleton.ca/undergrad/courses/{}/"
OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "planner" / "data" / "prerequisites.json"
CODE = re.compile(r"\b([A-Z]{4}) (\d{4})\b")


def parse(page):
    out = {}
    for blk in page.split('<div class="courseblock">')[1:]:
        m = re.search(r'courseblockcode[^>]*>\s*([A-Z]{4})&#160;(\d{4})</span> \[([\d.]+) credit', blk)
        if not m:
            continue
        text = html.unescape(re.sub(r"<[^>]+>", "", re.sub(r"<br\s*/?>", "\n", blk))).replace("\xa0", " ")
        title = re.search(r"\d{4} \[[\d.]+ credits?\]\s*\n(.*)", text)
        pre = re.search(r"Prerequisite\(s\):\s*(.*)", text)
        pre_text = pre.group(1).strip() if pre else ""
        out[f"{m.group(1)} {m.group(2)}"] = {
            "title": title.group(1).strip() if title else "",
            "credits": float(m.group(3)),
            "prerequisites": pre_text,
            "mentions": sorted({" ".join(c) for c in CODE.findall(pre_text)}),
        }
    return out


def main():
    db = {}
    for subj in SUBJECTS:
        r = requests.get(URL.format(subj), timeout=60, headers={"User-Agent": "course-planner-scraper"})
        r.raise_for_status()
        db.update(parse(r.text))
        time.sleep(0.5)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(dict(sorted(db.items())), indent=1) + "\n", encoding="utf-8")
    print(f"wrote {OUT} ({len(db)} courses)")


if __name__ == "__main__":
    main()
