#!/usr/bin/env python3
"""HTML scraper: airlines and origin cities serving Sao Paulo-Guarulhos (GRU).

Source: the "Airlines and destinations" table on the English Wikipedia article
(public page, allowed by robots.txt, content licensed CC BY-SA 4.0).
One page request per run, identifying User-Agent. Used to cross-check the
fares from the Ignav API (e.g. does a nonstop Munich-GRU airline exist?).

    python scraper/scrape_gru_airlines.py --limit 10 --out docs/sample_airline_routes.json
    python scraper/scrape_gru_airlines.py --city Munich        # filter
    python scraper/scrape_gru_airlines.py --db                 # also upsert into Supabase
"""
import argparse
import json
import os
import re
import sys
from datetime import datetime, timezone

import requests
from bs4 import BeautifulSoup

from collect_flights import load_env

URL = ("https://en.wikipedia.org/wiki/"
       "S%C3%A3o_Paulo/Guarulhos%E2%80%93Governador_Andr%C3%A9_Franco_Montoro_International_Airport")
USER_AGENT = "nova-course-scraper/0.1 (educational; +https://github.com/leonkroll-maker/Nova_AI_Programming_Course)"


def parse_table(html: str) -> list[dict]:
    """Parse the passenger airlines/destinations table into (airline, city, note) rows."""
    soup = BeautifulSoup(html, "html.parser")
    anchor = soup.find(id="Airlines_and_destinations")
    table = anchor.find_next("table", class_="wikitable") if anchor else None
    if table is None:
        raise ValueError("Airlines/destinations table not found (page layout changed?)")
    rows = []
    for tr in table.select("tr"):
        cells = tr.find_all(["th", "td"])
        if len(cells) < 2 or cells[0].name == "th" and cells[0].get_text(strip=True) == "Airlines":
            continue
        for sup in cells[1].select("sup, style, .reference"):
            sup.decompose()  # drop footnote markers like [ 187 ]
        airline = cells[0].get_text(" ", strip=True)
        text = re.sub(r"\[\s*\d+\s*\]", "", cells[1].get_text(" ", strip=True))
        # Inline labels ("Salta Seasonal: Punta del Este") apply to the cities after them.
        text = re.sub(r"\s+(Seasonal charter|Seasonal|Charter):", r", \1:", text)
        label = None
        for part in (p.strip() for p in text.split(",")):
            m = re.match(r"(Seasonal charter|Seasonal|Charter):\s*(.*)", part)
            if m:
                label, part = m.group(1).lower(), m.group(2)
            if not part:
                continue
            paren = re.search(r"\((.*?)\)", part)
            city = re.sub(r"\s*\(.*?\)", "", part).strip()
            if city:
                note = "; ".join(x for x in (label, paren.group(1) if paren else None) if x)
                rows.append({"airline": airline, "origin_city": city, "note": note or None})
    return rows


def upsert_supabase(rows: list[dict]) -> None:
    if not (os.environ.get("SUPABASE_URL") and os.environ.get("SUPABASE_KEY")):
        sys.exit("SUPABASE_URL/SUPABASE_KEY missing in .env (see .env.example), or run without --db")
    key = os.environ["SUPABASE_KEY"]
    r = requests.post(
        os.environ["SUPABASE_URL"].rstrip("/") + "/rest/v1/airline_route?on_conflict=airline,origin_city,destination",
        headers={"apikey": key, "Authorization": f"Bearer {key}",
                 "Content-Type": "application/json",
                 "Prefer": "resolution=merge-duplicates,return=minimal"},
        json=rows, timeout=30)
    r.raise_for_status()


def main() -> None:
    load_env()
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--city", help="only rows whose origin city contains this text")
    ap.add_argument("--limit", type=int, help="keep only the first N rows (small test runs)")
    ap.add_argument("--out", help="save the result as JSON")
    ap.add_argument("--db", action="store_true", help="upsert into Supabase (airline_route)")
    a = ap.parse_args()

    r = requests.get(URL, headers={"User-Agent": USER_AGENT}, timeout=30)
    r.raise_for_status()
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    rows = [{**x, "destination": "GRU", "source_url": URL, "scraped_at": now}
            for x in parse_table(r.text)]
    total = len(rows)
    if a.city:
        rows = [x for x in rows if a.city.lower() in x["origin_city"].lower()]
    if a.limit:
        rows = rows[:a.limit]
    print(f"{len(rows)} rows ({total} parsed in total)", file=sys.stderr)

    if a.out:
        with open(a.out, "w", encoding="utf-8") as f:
            json.dump(rows, f, ensure_ascii=False, indent=2)
            f.write("\n")
    else:
        print(json.dumps(rows[:10], ensure_ascii=False, indent=2))
    if a.db:
        upsert_supabase(rows)
        print(f"upserted {len(rows)} rows into Supabase", file=sys.stderr)


if __name__ == "__main__":
    main()
