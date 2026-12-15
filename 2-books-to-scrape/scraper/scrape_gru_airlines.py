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

from common import USER_AGENT, load_env

URL = ("https://en.wikipedia.org/wiki/"
       "S%C3%A3o_Paulo/Guarulhos%E2%80%93Governador_Andr%C3%A9_Franco_Montoro_International_Airport")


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
        for part in (piece.strip() for piece in text.split(",")):
            labelled = re.match(r"(Seasonal charter|Seasonal|Charter):\s*(.*)", part)
            if labelled:
                label, part = labelled.group(1).lower(), labelled.group(2)
            if not part:
                continue
            paren = re.search(r"\((.*?)\)", part)
            city = re.sub(r"\s*\(.*?\)", "", part).strip()
            if city:
                note = "; ".join(item for item in (label, paren.group(1) if paren else None) if item)
                rows.append({"airline": airline, "origin_city": city, "note": note or None})
    return rows


def upsert_supabase(rows: list[dict]) -> None:
    if not (os.environ.get("SUPABASE_URL") and os.environ.get("SUPABASE_KEY")):
        sys.exit("SUPABASE_URL/SUPABASE_KEY missing in .env (see .env.example), or run without --db")
    key = os.environ["SUPABASE_KEY"]
    response = requests.post(
        os.environ["SUPABASE_URL"].rstrip("/") + "/rest/v1/airline_route?on_conflict=airline,origin_city,destination",
        headers={"apikey": key, "Authorization": f"Bearer {key}",
                 "Content-Type": "application/json",
                 "Prefer": "resolution=merge-duplicates,return=minimal"},
        json=rows, timeout=30)
    response.raise_for_status()


def main() -> None:
    load_env()
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--city", help="only rows whose origin city contains this text")
    parser.add_argument("--limit", type=int, help="keep only the first N rows (small test runs)")
    parser.add_argument("--out", help="save the result as JSON")
    parser.add_argument("--db", action="store_true", help="upsert into Supabase (airline_route)")
    args = parser.parse_args()

    response = requests.get(URL, headers={"User-Agent": USER_AGENT}, timeout=30)
    response.raise_for_status()
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    rows = [{**row, "destination": "GRU", "source_url": URL, "scraped_at": now}
            for row in parse_table(response.text)]
    total = len(rows)
    if args.city:
        rows = [row for row in rows if args.city.lower() in row["origin_city"].lower()]
    if args.limit:
        rows = rows[:args.limit]
    print(f"{len(rows)} rows ({total} parsed in total)", file=sys.stderr)

    if args.out:
        with open(args.out, "w", encoding="utf-8") as f:
            json.dump(rows, f, ensure_ascii=False, indent=2)
            f.write("\n")
    else:
        print(json.dumps(rows[:10], ensure_ascii=False, indent=2))
    if args.db:
        upsert_supabase(rows)
        print(f"upserted {len(rows)} rows into Supabase", file=sys.stderr)


if __name__ == "__main__":
    main()
