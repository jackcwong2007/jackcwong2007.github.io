"""Scrape Carleton's public class schedule into src/planner/data/offerings.json.

Usage:  python scripts/scrape_carleton_schedule.py

Reads https://central.carleton.ca/prod/bwysched.p_select_term?wsea_code=EXT,
queries every term currently listed for the subjects the CSE program map uses,
and records which undergraduate courses run in which term. Re-run each term to
refresh the database; previous terms already in the JSON are kept, so the file
accumulates history over time.
"""

import datetime
import html
import json
import pathlib
import re
import sys
import time

import requests

BASE = "https://central.carleton.ca/prod/"
SUBJECTS = ["SYSC", "ELEC", "ECOR", "MATH", "PHYS", "CHEM", "CCDP", "BIOL", "COMP", "MECH", "MAAE", "AERO", "MECT", "ERTH", "CIVE", "ENVE", "SREE", "ACSE", "ARCH", "ARCC", "CDNS"]
OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "planner" / "data" / "offerings.json"

DUMMIES = [
    "sel_aud", "sel_subj", "sel_camp", "sel_sess", "sel_attr", "sel_levl", "sel_schd",
    "sel_insm", "sel_link", "sel_wait", "sel_day", "sel_begin_hh", "sel_begin_mi",
    "sel_begin_am_pm", "sel_end_hh", "sel_end_mi", "sel_end_am_pm", "sel_instruct",
    "sel_special", "sel_resd", "sel_breadth",
]

ROW_RE = re.compile(
    r'<font color="blue">([A-Z]{4} \d{4})</font></a>\s*</td>\s*'
    r'<td[^>]*>([^<]*)</td>\s*'                      # section
    r'<td[^>]*>\s*<a[^>]*><font color="blue">([^<]*)</font></a>\s*</td>\s*'  # title
    r'<td[^>]*>([^<]*)</td>\s*'                      # credits
    r'<td[^>]*>([^<]*)</td>',                        # schedule type
)


def season_of(term_code):
    return {"10": "W", "20": "S", "30": "F"}[term_code[-2:]]


def list_terms(session):
    r = session.get(BASE + "bwysched.p_select_term?wsea_code=EXT", timeout=60)
    r.raise_for_status()
    sid = re.search(r'session_id" value="(\d+)', r.text).group(1)
    terms = re.findall(r'<option value="(\d{6})"[^>]*>([^<]+)</option>', r.text)
    return sid, terms


def search(session, sid, term, subject):
    session.post(
        BASE + "bwysched.p_search_fields",
        data={"wsea_code": "EXT", "session_id": sid, "term_code": term},
        timeout=60,
    )
    data = [("wsea_code", "EXT"), ("term_code", term), ("session_id", sid), ("ws_numb", "")]
    data += [(d, "dummy") for d in DUMMIES]
    data += [
        ("sel_levl", "UG"), ("sel_subj", subject), ("sel_number", ""), ("sel_crn", ""),
        ("sel_special", "N"), ("sel_sess", ""), ("sel_schd", ""), ("sel_instruct", ""),
        ("sel_begin_hh", "0"), ("sel_begin_mi", "0"), ("sel_begin_am_pm", "a"),
        ("sel_end_hh", "0"), ("sel_end_mi", "0"), ("sel_end_am_pm", "a"),
    ]
    data += [("sel_day", d) for d in "mtwrfsu"]
    data.append(("block_button", ""))
    r = session.post(BASE + "bwysched.p_course_search", data=data, timeout=120)
    r.raise_for_status()
    return r.text


def main():
    db = {"source": BASE + "bwysched.p_select_term?wsea_code=EXT", "terms": {}, "courses": {}}
    if OUT.exists():
        db = json.loads(OUT.read_text(encoding="utf-8"))

    session = requests.Session()
    session.headers["User-Agent"] = "course-planner-scraper"
    sid, terms = list_terms(session)
    for term, label in terms:
        print(f"{term} {label}", file=sys.stderr)
        found = {}
        for subj in SUBJECTS:
            page = search(session, sid, term, subj)
            for code, section, title, credits, kind in ROW_RE.findall(page):
                entry = found.setdefault(code, {"title": html.unescape(title).strip(), "credits": credits.strip(), "types": set(), "sections": 0})
                entry["types"].add(kind.strip())
                entry["sections"] += 1
            time.sleep(0.5)
        db["terms"][term] = {
            "label": label.strip(),
            "season": season_of(term),
            "scraped": datetime.date.today().isoformat(),
            "courses": sorted(found),
        }
        for code, e in found.items():
            c = db["courses"].setdefault(code, {"title": e["title"], "credits": e["credits"]})
            c["title"] = e["title"]
            c["credits"] = e["credits"]

    # Season summary per course: which of F / W / S it has been seen in.
    for code, c in db["courses"].items():
        c["seasons"] = sorted(
            {t["season"] for t in db["terms"].values() if code in t["courses"]},
            key="FWS".index,
        )

    db["terms"] = dict(sorted(db["terms"].items()))
    db["courses"] = dict(sorted(db["courses"].items()))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(db, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {OUT} ({len(db['courses'])} courses)", file=sys.stderr)


if __name__ == "__main__":
    main()
