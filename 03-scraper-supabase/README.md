# 03 – Scraper + Supabase: Flight price tracker (Munich → São Paulo)

**Status:** Done – working end to end · **Stack:** Python 3, Supabase (Postgres + REST), static HTML dashboard (Chart.js)

A small pipeline that tracks cheap **one-way flights Munich (MUC) → São Paulo (GRU)** for departures **10–20 January 2027**, stores every observation in Supabase and shows the current state in a Brazil-themed dashboard. A second, HTML-scraped source (Wikipedia) cross-checks which airlines serve the route.

## Assignment requirements → how they are met

| Requirement (from the lesson notes) | How it is met | Proof |
|---|---|---|
| Build the scraper with AI, as an isolated script Claude can run | Three standalone scripts, each runnable with one command, no shared state except `.env` | [`scraper/`](scraper/) |
| Make sure data flows with only 5–10 observations first (a wrong run is expensive) | Every script has `--limit` / small-run modes; first runs used 5–10 items and were checked by hand against the source | [`docs/sample_observations.json`](docs/sample_observations.json), [`docs/sample_airline_routes.json`](docs/sample_airline_routes.json), [`docs/sample_flights.json`](docs/sample_flights.json) |
| Create an account in Supabase | Project `Flight_Scanner_SaoPaulo` (eu-west-1) | – |
| Test the connection: write to the database and read it back | Collector wrote `search_run` + 11 `day_price` + 23 `flight_offer` rows; read back via REST with the public key; a write with the public key is rejected (HTTP 401) | [`docs/connection_proof.md`](docs/connection_proof.md) |
| Merge Supabase with the scraper; design a schema; put the schema into Supabase | Schema designed around "one collector run → many observations"; applied as migrations; the same SQL is kept in the repo | [`supabase/schema.sql`](supabase/schema.sql) |

## Architecture

```mermaid
flowchart LR
  A[Ignav flight API<br/>cheapest-dates + one-way] -->|JSON| C[collect_flights.py]
  W[Wikipedia GRU article<br/>HTML table] -->|HTML scrape| S[scrape_gru_airlines.py]
  C -->|secret key, local only| DB[(Supabase Postgres<br/>RLS: public read-only)]
  S -->|secret key, local only| DB
  DB -->|publishable key, read-only| D[Dashboard<br/>dashboard/index.html]
```

### Data model (`supabase/schema.sql`)
- `search_run` – one row per collector run (route, date window, requests used)
- `day_price` – cheapest estimated fare for each departure day (1 row per day per run) → price calendar and history
- `flight_offer` – concrete itineraries (airline, stops, duration, local times, segments as JSONB) for the cheapest days
- `airline_route` – airlines serving GRU from each origin city, HTML-scraped from Wikipedia

Observations are **append-only per run**, so the price history builds up over time. Row Level Security is on for every table: anyone may read, only the secret key (used locally by the scripts) may write.

### Why an API for fares and scraping for reference data?
- Google Flights/Skyscanner are JavaScript-heavy, bot-protected and their terms forbid automated access (Google's `robots.txt` also disallows `/travel/flights/search`). Scraping them would be fragile and not permitted.
- Amadeus Self-Service, the usual free fare API, was shut down in July 2026.
- [Ignav](https://ignav.com) offers a free tier (1,000 requests, one-time). One run costs **3 requests** (1 `cheapest-dates` call for the whole window + 2 exact `one-way` searches for the cheapest days). No payment method is attached, so the API cannot bill (it answers HTTP 402 instead).
- HTML scraping is demonstrated on sources that explicitly allow it: `books.toscrape.com` (practice shop, first pipeline proof) and Wikipedia (public pages, CC BY-SA 4.0).

## Repository layout
```
scraper/collect_flights.py       Ignav API -> JSON and/or Supabase (request cap built in)
scraper/scrape_gru_airlines.py   Wikipedia HTML table -> JSON and/or Supabase (upsert)
scraper/scrape_books.py          First pipeline proof: books.toscrape.com -> JSON
supabase/schema.sql              Database schema (applied to the project)
dashboard/index.html             Dashboard (demo data without config.js, live data with it)
docs/                            Proof: sample data, connection proof, screenshots
```

## Setup & run
```bash
cd 03-scraper-supabase
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env     # fill in IGNAV_API_KEY, SUPABASE_URL, SUPABASE_KEY (secret key)

python scraper/scrape_books.py --limit 5                       # smallest possible test
python scraper/scrape_gru_airlines.py --limit 10               # 10 scraped rows, prints JSON
python scraper/collect_flights.py --no-db --out docs/sample_flights.json   # 3 API requests, no DB
python scraper/collect_flights.py                              # 3 API requests + write to Supabase
python scraper/scrape_gru_airlines.py --db                     # upsert all airline routes

cp dashboard/config.example.js dashboard/config.js   # publishable key only
open dashboard/index.html                            # without config.js it shows demo data
```

## Security & cost
- **No secrets in this repository.** `.env` and `dashboard/config.js` are git-ignored; `.env.example` and `dashboard/config.example.js` hold placeholders. The dashboard only ever uses the publishable key.
- **No spending.** Free tier only, a local lifetime cap (`MAX_REQUESTS`, default 300) stops the collector, and an HTTP 402/429 from the API aborts the run.

## Limitations
- Day prices from Ignav are estimates (`price_status = unverified`); the concrete flights come from the exact search and are verified.
- Prices are in USD as returned by the API.
- The Wikipedia table is community-edited; it shows which airlines serve a route, not fares.

## Requirements checklist
- [x] Scraper built with AI (isolated scripts)
- [x] Data flow verified with 5–10 observations first
- [x] Supabase project created
- [x] Connection tested (write + read back)
- [x] Schema designed and applied in Supabase
- [x] Scrapers connected to Supabase
- [x] Dashboard screenshot: [`docs/dashboard.png`](docs/dashboard.png)

## Attribution
Airline/route data © Wikipedia contributors, CC BY-SA 4.0. Fare data: Ignav API.
