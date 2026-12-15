#!/usr/bin/env python3
"""Flight price collector: MUC -> GRU one-way via Ignav API (free tier only).

Per run: 1 request (cheapest-dates for the whole window) + N requests (exact
one-way search for the N cheapest days). A lifetime request cap protects the
1000 free requests; the script never spends money (no card on the account ->
API answers 402, which aborts the run).

Secrets come from .env only (IGNAV_API_KEY, SUPABASE_URL, SUPABASE_KEY).

    python scraper/collect_flights.py --no-db --out docs/sample_flights.json
    python scraper/collect_flights.py            # also writes to Supabase
"""
import argparse
import json
import os
import sys
from pathlib import Path

import requests

from common import PROJECT_ROOT, load_env

STATE = PROJECT_ROOT / ".state" / "requests_used.json"
API = "https://ignav.com/api/fares"


class Budget:
    """Persistent lifetime request counter with a hard cap."""

    def __init__(self, cap: int):
        self.cap = cap
        STATE.parent.mkdir(exist_ok=True)
        self.used = json.loads(STATE.read_text())["used"] if STATE.exists() else 0
        self.this_run = 0

    def spend(self) -> None:
        if self.used >= self.cap:
            sys.exit(f"Request cap reached ({self.used}/{self.cap}). Aborting.")
        self.used += 1
        self.this_run += 1
        STATE.write_text(json.dumps({"used": self.used}))


def ignav(budget: Budget, endpoint: str, body: dict) -> dict:
    budget.spend()
    response = requests.post(f"{API}/{endpoint}", json=body, timeout=30,
                             headers={"X-Api-Key": os.environ["IGNAV_API_KEY"]})
    if response.status_code in (402, 429):
        sys.exit(f"Ignav HTTP {response.status_code}: free quota/limit reached. "
                 "Do not add a payment method -> aborting at no cost.")
    response.raise_for_status()
    return response.json()


def parse_offer(itinerary: dict, departure_date: str) -> dict:
    """One Ignav one-way itinerary -> one flight_offer row."""
    outbound = itinerary["outbound"]
    segments = outbound["segments"]
    return {
        "departure_date": departure_date,
        "ignav_id": itinerary["ignav_id"],
        "price": itinerary["price"]["amount"],
        "currency": itinerary["price"]["currency"],
        "carrier": outbound.get("carrier"),
        "stops": len(segments) - 1,
        "duration_minutes": outbound.get("duration_minutes"),
        "departs_local": segments[0]["departure_time_local"],
        "arrives_local": segments[-1]["arrival_time_local"],
        "segments": segments,
    }


def parse_day_price(entry: dict) -> dict:
    """One cheapest-dates entry -> one day_price row (price is None if no fare)."""
    price = entry.get("price")
    return {"departure_date": entry["departure_date"],
            "price": price["amount"] if price else None,
            "currency": price["currency"] if price else "USD",
            "price_status": price["status"] if price else None}


def collect(budget: Budget, origin: str, destination: str, start: str, end: str,
            detail_days: int) -> dict:
    calendar = ignav(budget, "cheapest-dates", {
        "origin": origin, "destination": destination,
        "departure_date_range": {"start": start, "end": end}})
    days = [parse_day_price(entry) for entry in calendar["dates"]]

    priced = sorted((day for day in days if day["price"] is not None), key=lambda day: day["price"])
    offers = []
    for day in priced[:detail_days]:
        result = ignav(budget, "one-way", {
            "origin": origin, "destination": destination, "departure_date": day["departure_date"]})
        offers += [parse_offer(itinerary, day["departure_date"]) for itinerary in result["itineraries"]]
    return {"origin": origin, "destination": destination, "window_start": start, "window_end": end,
            "observed_at": calendar["observed_at"], "day_prices": days, "offers": offers}


def write_supabase(run: dict, requests_used: int) -> int:
    base = os.environ["SUPABASE_URL"].rstrip("/") + "/rest/v1"
    headers = {"apikey": os.environ["SUPABASE_KEY"],
               "Authorization": f"Bearer {os.environ['SUPABASE_KEY']}",
               "Content-Type": "application/json", "Prefer": "return=representation"}

    def post(table: str, rows):
        response = requests.post(f"{base}/{table}", headers=headers, json=rows, timeout=30)
        response.raise_for_status()
        return response.json()

    run_id = post("search_run", {
        "origin": run["origin"], "destination": run["destination"],
        "window_start": run["window_start"], "window_end": run["window_end"],
        "requests_used": requests_used})[0]["id"]
    post("day_price", [{**day, "run_id": run_id} for day in run["day_prices"]])
    if run["offers"]:
        post("flight_offer", [{**offer, "run_id": run_id} for offer in run["offers"]])
    return run_id


def main() -> None:
    load_env()
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--origin", default="MUC")
    parser.add_argument("--destination", default="GRU")
    parser.add_argument("--start", default="2027-01-10")
    parser.add_argument("--end", default="2027-01-20")
    parser.add_argument("--detail-days", type=int, default=2,
                        help="exact search for the N cheapest days")
    parser.add_argument("--cap", type=int, default=int(os.environ.get("MAX_REQUESTS", 300)),
                        help="lifetime cap for Ignav requests (free tier: 1000)")
    parser.add_argument("--no-db", action="store_true", help="do not write to Supabase")
    parser.add_argument("--out", help="also save the result as JSON")
    args = parser.parse_args()

    if not os.environ.get("IGNAV_API_KEY"):
        sys.exit("IGNAV_API_KEY missing (see .env.example)")
    budget = Budget(args.cap)
    run = collect(budget, args.origin, args.destination, args.start, args.end, args.detail_days)
    print(f"{len(run['day_prices'])} day prices, {len(run['offers'])} offers, "
          f"{budget.this_run} requests (total {budget.used}/{budget.cap})", file=sys.stderr)

    if args.out:
        Path(args.out).write_text(json.dumps(run, ensure_ascii=False, indent=2) + "\n")
        print(f"JSON -> {args.out}", file=sys.stderr)
    if not args.no_db:
        if not (os.environ.get("SUPABASE_URL") and os.environ.get("SUPABASE_KEY")):
            sys.exit("SUPABASE_URL/SUPABASE_KEY missing in .env (or use --no-db)")
        print(f"Supabase: search_run id={write_supabase(run, budget.this_run)}", file=sys.stderr)


if __name__ == "__main__":
    main()
