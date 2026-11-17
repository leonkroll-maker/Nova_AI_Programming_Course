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

ROOT = Path(__file__).resolve().parent.parent
STATE = ROOT / ".state" / "requests_used.json"
API = "https://ignav.com/api/fares"


def load_env(path: Path = ROOT / ".env") -> None:
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip())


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
    r = requests.post(f"{API}/{endpoint}", json=body, timeout=30,
                      headers={"X-Api-Key": os.environ["IGNAV_API_KEY"]})
    if r.status_code in (402, 429):
        sys.exit(f"Ignav HTTP {r.status_code}: free quota/limit reached. "
                 "Do not add a payment method -> aborting at no cost.")
    r.raise_for_status()
    return r.json()


def parse_offer(it: dict, departure_date: str) -> dict:
    out = it["outbound"]
    segs = out["segments"]
    return {
        "departure_date": departure_date,
        "ignav_id": it["ignav_id"],
        "price": it["price"]["amount"],
        "currency": it["price"]["currency"],
        "carrier": out.get("carrier"),
        "stops": len(segs) - 1,
        "duration_minutes": out.get("duration_minutes"),
        "departs_local": segs[0]["departure_time_local"],
        "arrives_local": segs[-1]["arrival_time_local"],
        "segments": segs,
    }


def collect(budget: Budget, o: str, d: str, start: str, end: str, detail_days: int) -> dict:
    cal = ignav(budget, "cheapest-dates", {
        "origin": o, "destination": d,
        "departure_date_range": {"start": start, "end": end}})
    days = [{"departure_date": x["departure_date"],
             "price": x["price"]["amount"] if x.get("price") else None,
             "currency": x["price"]["currency"] if x.get("price") else "USD",
             "price_status": x["price"]["status"] if x.get("price") else None}
            for x in cal["dates"]]

    priced = sorted((x for x in days if x["price"] is not None), key=lambda x: x["price"])
    offers = []
    for x in priced[:detail_days]:
        res = ignav(budget, "one-way", {
            "origin": o, "destination": d, "departure_date": x["departure_date"]})
        offers += [parse_offer(it, x["departure_date"]) for it in res["itineraries"]]
    return {"origin": o, "destination": d, "window_start": start, "window_end": end,
            "observed_at": cal["observed_at"], "day_prices": days, "offers": offers}


def write_supabase(run: dict, requests_used: int) -> int:
    base = os.environ["SUPABASE_URL"].rstrip("/") + "/rest/v1"
    h = {"apikey": os.environ["SUPABASE_KEY"],
         "Authorization": f"Bearer {os.environ['SUPABASE_KEY']}",
         "Content-Type": "application/json", "Prefer": "return=representation"}

    def post(table: str, rows):
        r = requests.post(f"{base}/{table}", headers=h, json=rows, timeout=30)
        r.raise_for_status()
        return r.json()

    run_id = post("search_run", {
        "origin": run["origin"], "destination": run["destination"],
        "window_start": run["window_start"], "window_end": run["window_end"],
        "requests_used": requests_used})[0]["id"]
    post("day_price", [{**x, "run_id": run_id} for x in run["day_prices"]])
    if run["offers"]:
        post("flight_offer", [{**x, "run_id": run_id} for x in run["offers"]])
    return run_id


def main() -> None:
    load_env()
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--origin", default="MUC")
    ap.add_argument("--destination", default="GRU")
    ap.add_argument("--start", default="2027-01-10")
    ap.add_argument("--end", default="2027-01-20")
    ap.add_argument("--detail-days", type=int, default=2,
                    help="exact search for the N cheapest days")
    ap.add_argument("--cap", type=int, default=int(os.environ.get("MAX_REQUESTS", 300)),
                    help="lifetime cap for Ignav requests (free tier: 1000)")
    ap.add_argument("--no-db", action="store_true", help="do not write to Supabase")
    ap.add_argument("--out", help="also save the result as JSON")
    a = ap.parse_args()

    if not os.environ.get("IGNAV_API_KEY"):
        sys.exit("IGNAV_API_KEY missing (see .env.example)")
    budget = Budget(a.cap)
    run = collect(budget, a.origin, a.destination, a.start, a.end, a.detail_days)
    print(f"{len(run['day_prices'])} day prices, {len(run['offers'])} offers, "
          f"{budget.this_run} requests (total {budget.used}/{budget.cap})", file=sys.stderr)

    if a.out:
        Path(a.out).write_text(json.dumps(run, ensure_ascii=False, indent=2) + "\n")
        print(f"JSON -> {a.out}", file=sys.stderr)
    if not a.no_db:
        if not (os.environ.get("SUPABASE_URL") and os.environ.get("SUPABASE_KEY")):
            sys.exit("SUPABASE_URL/SUPABASE_KEY missing in .env (or use --no-db)")
        print(f"Supabase: search_run id={write_supabase(run, budget.this_run)}", file=sys.stderr)


if __name__ == "__main__":
    main()
