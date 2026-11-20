#!/usr/bin/env python3
"""Isolated price scraper for https://books.toscrape.com (practice shop).

No Supabase dependency: writes JSON only. Example:
    python scraper/scrape_books.py --limit 5 --out docs/sample_observations.json
"""
import argparse
import json
import re
import sys
import time
from datetime import datetime, timezone
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

BASE = "https://books.toscrape.com/catalogue/"
USER_AGENT = "nova-course-scraper/0.1 (educational; +https://github.com/leonkroll-maker/Nova_AI_Programming_Course)"
RATINGS = {"One": 1, "Two": 2, "Three": 3, "Four": 4, "Five": 5}


def parse_listing(html: str, page_url: str) -> list[str]:
    """Product URLs of one listing page."""
    soup = BeautifulSoup(html, "html.parser")
    return [urljoin(page_url, a["href"])
            for a in soup.select("article.product_pod h3 a")]


def parse_product(html: str, url: str) -> dict:
    """One product page -> observation. Raises ValueError on missing fields."""
    soup = BeautifulSoup(html, "html.parser")
    title = soup.select_one("div.product_main h1").get_text(strip=True)

    price_text = soup.select_one("p.price_color").get_text(strip=True)
    m = re.search(r"([£$€])\s*(\d+(?:\.\d+)?)", price_text)
    if not m:
        raise ValueError(f"Could not parse price: {price_text!r}")
    currency = {"£": "GBP", "$": "USD", "€": "EUR"}[m.group(1)]

    avail = soup.select_one("p.availability").get_text(" ", strip=True)
    in_stock = avail.lower().startswith("in stock")
    n = re.search(r"\((\d+) available\)", avail)

    rating_cls = next((c for c in soup.select_one("p.star-rating")["class"]
                       if c in RATINGS), None)
    if rating_cls is None:
        raise ValueError("Rating not found")

    crumbs = [li.get_text(strip=True) for li in soup.select("ul.breadcrumb li")]
    category = crumbs[2] if len(crumbs) >= 4 else None

    return {
        "url": url,
        "title": title,
        "category": category,
        "price": float(m.group(2)),
        "currency": currency,
        "in_stock": in_stock,
        "stock_count": int(n.group(1)) if n else None,
        "rating": RATINGS[rating_cls],
        "scraped_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }


def fetch(session: requests.Session, url: str) -> str:
    r = session.get(url, timeout=15)
    r.raise_for_status()
    r.encoding = "utf-8"  # Site sends no charset -> '£' would be garbled otherwise
    return r.text


def scrape(limit: int, delay: float) -> list[dict]:
    session = requests.Session()
    session.headers["User-Agent"] = USER_AGENT
    results, seen, page = [], set(), 1
    while len(results) < limit:
        page_url = urljoin(BASE, f"page-{page}.html")
        try:
            urls = parse_listing(fetch(session, page_url), page_url)
        except requests.HTTPError:
            break  # no more pages
        for url in urls:
            if url in seen:
                continue
            seen.add(url)
            time.sleep(delay)
            results.append(parse_product(fetch(session, url), url))
            print(f"[{len(results)}/{limit}] {results[-1]['title']} "
                  f"{results[-1]['price']} {results[-1]['currency']}", file=sys.stderr)
            if len(results) >= limit:
                break
        page += 1
    return results


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--limit", type=int, default=5)
    ap.add_argument("--delay", type=float, default=1.0, help="seconds between requests")
    ap.add_argument("--out", default="-", help="output file (JSON) or - for stdout")
    args = ap.parse_args()

    data = scrape(args.limit, args.delay)
    out = json.dumps(data, ensure_ascii=False, indent=2)
    if args.out == "-":
        print(out)
    else:
        with open(args.out, "w", encoding="utf-8") as f:
            f.write(out + "\n")
        print(f"{len(data)} observations -> {args.out}", file=sys.stderr)


if __name__ == "__main__":
    main()
