# 2 – Books to Scrape: Flight price tracker (Munich → São Paulo)

**Status:** Done, working end to end · **Stack:** Python 3, `requests` + BeautifulSoup, Supabase (Postgres + REST), static HTML dashboard (Chart.js)

![Dashboard](docs/dashboard.png)

## Purpose

This is my solution for the **"Books to Scrape"** assignment: collect data, store it in a database, and present it through an interface. I kept the technical pipeline of the assignment but applied it to a topic I actually need. I did not attend the lesson for this assignment (agreed with the professor) and use a use case of my own: I start an exchange semester in São Paulo in January.

The project is a small pipeline that:
- tracks cheap **one-way flights Munich (MUC) → São Paulo (GRU)** for departures **10–20 January 2027**,
- stores every observation in a **Supabase** database,
- shows price calendar, price history and the cheapest itineraries in a Brazil-themed **dashboard**.

The practice-shop scraper for **books.toscrape.com** is included as the first pipeline proof ([`scraper/scrape_books.py`](scraper/scrape_books.py)).

| Assignment requirement | How this project meets it |
|---|---|
| Collect data (scraping) | [`scrape_gru_airlines.py`](scraper/scrape_gru_airlines.py) scrapes an HTML table from Wikipedia. [`scrape_books.py`](scraper/scrape_books.py) scrapes books.toscrape.com (title, category, price, stock, rating). Fares come from the Ignav API (see why below). |
| Store it in a database | Supabase Postgres with 4 tables and Row Level Security: [`supabase/schema.sql`](supabase/schema.sql). |
| Present it through an interface | [`dashboard/index.html`](dashboard/index.html) reads the database with the read-only publishable key. Without a key it shows demo data. |

## Data collection

| Script | Source | Method | Size of one run |
|---|---|---|---|
| `collect_flights.py` | [Ignav](https://ignav.com) flight API (free tier) | JSON API, key in `.env` | 3 requests: 1 cheapest-dates call + 2 exact one-way searches |
| `scrape_gru_airlines.py` | Wikipedia article on São Paulo–Guarulhos Airport | HTML scrape with BeautifulSoup | 1 page request |
| `scrape_books.py` | books.toscrape.com (a practice shop made for scraping) | HTML scrape, listing → product pages | `--limit N` products, with a delay between requests |

Why an API for fares instead of scraping?
- Google Flights and Skyscanner are JavaScript-heavy and bot-protected, and their terms forbid automated access.
- Amadeus Self-Service, the usual free fare API, was shut down in July 2026.

Scraping is therefore done only on sources that allow it. All scrapers send an identifying User-Agent and support small test runs (`--limit`).

## Data persistence

The data is stored in **Supabase (Postgres)**. A hosted database lets the scripts write from my laptop and the dashboard read from anywhere, without running my own server.

| Table | Content |
|---|---|
| `search_run` | One row per collector run: route, date window, requests used. |
| `day_price` | Cheapest estimated fare per departure day and run, which gives the price calendar and history. |
| `flight_offer` | Concrete itineraries: airline, stops, duration, local times, segments as JSONB. |
| `airline_route` | Airlines serving GRU from each origin city (scraped). |

- Observations are **append-only per run**, so the price history grows over time. Airline routes are upserted.
- **Row Level Security:** anyone may read, and only the secret key may write. The secret key is used locally by the scripts and is never committed.
- The books scraper writes **JSON only** (`docs/sample_observations.json`). It was the first proof that the scrape → structured data step works.
- Local files that are not committed:
  - `.state/requests_used.json`: the lifetime API request counter
  - `.env`: the keys
  - `dashboard/config.js`: the publishable key

## User interaction

1. **Collect:** run the scripts from the terminal (commands below). Every script has a small test mode.
2. **View:** open `dashboard/index.html` in a browser. It shows:
   - the cheapest day
   - a price calendar for 10–20 Jan
   - the price history across runs
   - the cheapest concrete flights
   - a cross-check of which airlines serve the route
3. Without `dashboard/config.js` the dashboard shows built-in demo data, so it can be tried without any account. The demo data in `dashboard/sample-data.js` is a copy of a real collector run (`docs/sample_flights.json`).

## Setup

**Requirements:** Python 3.10+. A free Supabase project and a free Ignav key are only needed for live data.

```bash
cd 2-books-to-scrape
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt          # requests, beautifulsoup4
```

**Try it without any account:**
```bash
python scraper/scrape_books.py --limit 5            # scrape 5 books, print JSON
python scraper/scrape_gru_airlines.py --limit 10    # scrape 10 airline rows, print JSON
open dashboard/index.html                           # demo data (macOS; on Linux/Windows open the file in any browser)
```

**Tests** (offline, no account or key needed; run inside the activated venv):
```bash
python -m unittest discover -s tests -v              # 10 tests for the HTML/JSON parsers
```

**Full pipeline with a database:**
1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) once in its SQL editor (on an empty project: it creates the tables and policies and fails if they already exist).
2. Run `cp .env.example .env`, then fill in:
   - `IGNAV_API_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_KEY` (the **secret** key, only used locally)
   - `MAX_REQUESTS` (default 300)
3. Run the scripts:
   ```bash
   python scraper/collect_flights.py --no-db --out docs/sample_flights.json   # 3 API requests, no DB
   python scraper/collect_flights.py                                         # 3 API requests + write to Supabase
   python scraper/scrape_gru_airlines.py --db                                # upsert airline routes
   ```
4. Run `cp dashboard/config.example.js dashboard/config.js` and enter the project URL and the **publishable** key. Then open `dashboard/index.html`.

Regenerate the full airline list used as proof: `python scraper/scrape_gru_airlines.py --out docs/airline_routes_full.json`.

## Learning

- **Why this topic:** I did not attend the lesson for this assignment (agreed with the professor), so I applied the same technical requirements to a use case of my own: I start an exchange semester in São Paulo in January, and I want to know when flights there are cheap.
- **What I already knew:** I use scraping regularly in small scripts for my own tasks (my side hustle and my role in the Nova Startup Club), and I have worked with Supabase a lot before.
- **What I learned:** how to find and connect a suitable API when the obvious source is not available. Google Flights and Skyscanner may not be scraped, and Amadeus, the usual free fare API, had been shut down, so I compared alternatives and chose Ignav for its free tier. Along the way I learned:
  - to check an API's limits and pricing before the first call, and to build a request cap into the script so a free tier cannot turn into costs
  - to separate keys by role: the secret key only writes, and only on my machine; the publishable key only reads, in the dashboard; Row Level Security enforces this in the database
  - to test the pipeline with a few observations first (5 books, 10 airline rows) before connecting the database
- **Challenge:** the connection to Supabase. I also have an important Supabase project for my startup, so I had to keep this project strictly separate (own project, own keys) and make sure nothing important could be overwritten.
- **API quota:** the free Ignav quota is limited. That is easy to live with: a few requests per run keep the results current without using up my budget (`MAX_REQUESTS` is the safety net).
- **Next time:** for a simple tracker like this, I would build my own SQL database as the backend instead of using a hosted one. I want to learn that.

## Limitations and assistance

**Limitations:**
- The topic is flights instead of books (I was absent from the lesson, agreed with the professor). The books scraper is included but writes to JSON, not to the database.
- Day prices from Ignav are estimates (`price_status = unverified`); only the concrete flights are verified.
- Prices are in USD.
- The Wikipedia table is community-edited and shows which airlines serve a route, not fares.
- Collection runs manually. There is no scheduler.
- The default date window (`--start 2027-01-10 --end 2027-01-20`) is in the past after January 2027; pass `--start` and `--end` to track another window.
- The dashboard is fixed to the route MUC → GRU. Other `--origin` / `--destination` values are stored but not shown.
- Republishing sample fares from the Ignav API in `docs/` was not checked against Ignav's terms of use.
- Live data needs your own Supabase project and Ignav key.

**Assistance:**
- **AI:** Built with **Claude Code** (Anthropic), which was used for scripts, schema, dashboard, docs and the publication audit ([`AUDIT.md`](AUDIT.md)). The first runs were checked by hand against the sources ([`docs/connection_proof.md`](docs/connection_proof.md)).
- **Libraries:** `requests`, `beautifulsoup4`, [Chart.js](https://www.chartjs.org) (CDN, dashboard).
- **Data:**
  - Fares: Ignav API.
  - Airline and route data © Wikipedia contributors, CC BY-SA 4.0. The files with this data (`docs/airline_routes_full.json`, `docs/sample_airline_routes.json`, `tests/fixtures/gru_airlines.html`) stay under CC BY-SA 4.0 and are not covered by the repository's MIT License.
  - books.toscrape.com is a public practice site.

---

## Additional details

### Architecture

```mermaid
flowchart LR
  A[Ignav flight API<br/>cheapest-dates + one-way] -->|JSON| C[collect_flights.py]
  W[Wikipedia GRU article<br/>HTML table] -->|HTML scrape| S[scrape_gru_airlines.py]
  C -->|secret key, local only| DB[(Supabase Postgres<br/>RLS: public read-only)]
  S -->|secret key, local only| DB
  DB -->|publishable key, read-only| D[Dashboard<br/>dashboard/index.html]
```

#### Data model (`supabase/schema.sql`)
- `search_run` – one row per collector run (route, date window, requests used)
- `day_price` – cheapest estimated fare for each departure day (1 row per day per run) → price calendar and history
- `flight_offer` – concrete itineraries (airline, stops, duration, local times, segments as JSONB) for the cheapest days
- `airline_route` – airlines serving GRU from each origin city, HTML-scraped from Wikipedia

Observations are **append-only per run**, so the price history builds up over time. Row Level Security is on for every table: anyone may read, only the secret key (used locally by the scripts) may write.

#### Why an API for fares and scraping for reference data?
- Google Flights/Skyscanner are JavaScript-heavy, bot-protected and their terms forbid automated access (Google's `robots.txt` also disallows `/travel/flights/search`). Scraping them would be fragile and not permitted.
- Amadeus Self-Service, the usual free fare API, was shut down in July 2026.
- [Ignav](https://ignav.com) offers a free tier (1,000 requests, one-time). One run costs **3 requests** (1 `cheapest-dates` call for the whole window + 2 exact `one-way` searches for the cheapest days). No payment method is attached, so the API cannot bill (it answers HTTP 402 instead).
- HTML scraping is demonstrated on sources that explicitly allow it: `books.toscrape.com` (practice shop, first pipeline proof) and Wikipedia (public pages, CC BY-SA 4.0).

### Repository layout
```
scraper/collect_flights.py       Ignav API -> JSON and/or Supabase (request cap built in)
scraper/scrape_gru_airlines.py   Wikipedia HTML table -> JSON and/or Supabase (upsert)
scraper/scrape_books.py          First pipeline proof: books.toscrape.com -> JSON
scraper/common.py                Shared .env loader and User-Agent
tests/test_parsers.py            Offline unit tests for the parsers (fixtures in tests/fixtures/)
supabase/schema.sql              Database schema (applied to the project)
dashboard/index.html             Dashboard (demo data without config.js, live data with it)
docs/                            Proof: sample data, connection proof, screenshots
```

### Security & cost
- **No secrets in this repository.** `.env` and `dashboard/config.js` are git-ignored; `.env.example` and `dashboard/config.example.js` hold placeholders. The dashboard only ever uses the publishable key.
- **No spending.** Free tier only, a local lifetime cap (`MAX_REQUESTS`, default 300) stops the collector, and an HTTP 402/429 from the API aborts the run.

### Requirements checklist
- [x] Scraper built with AI, as isolated scripts: [`scraper/`](scraper/)
- [x] Data flow verified with 5–10 observations first: [`docs/sample_observations.json`](docs/sample_observations.json) (5 books), [`docs/sample_airline_routes.json`](docs/sample_airline_routes.json)
- [x] Supabase project created and connection tested (write + read back): [`docs/connection_proof.md`](docs/connection_proof.md)
- [x] Schema designed and applied in Supabase: [`supabase/schema.sql`](supabase/schema.sql)
- [x] Scrapers connected to Supabase: `write_supabase` in [`scraper/collect_flights.py`](scraper/collect_flights.py), `upsert_supabase` in [`scraper/scrape_gru_airlines.py`](scraper/scrape_gru_airlines.py)
- [x] Dashboard: [`dashboard/index.html`](dashboard/index.html), screenshot [`docs/dashboard.png`](docs/dashboard.png) (rendered from the real collector run in `dashboard/sample-data.js`)
- [x] Parsers covered by offline unit tests: [`tests/test_parsers.py`](tests/test_parsers.py) (10 tests)
