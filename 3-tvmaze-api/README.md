# 3 – TVmaze API: TV dashboard

**Status:** Working locally · **Stack:** vanilla JavaScript (ES modules) + a small dependency-free Node server (Node ≥ 20.12)

![Show details](docs/screenshot-show.png)

## Purpose

A local dashboard that connects to the free [TVmaze API](https://www.tvmaze.com/api). You can:
- search TV shows
- open a detail page with seasons, episodes and cast
- browse today's TV/streaming schedule per country
- keep a watchlist with per-episode "watched" checkboxes
- look at rating statistics

Optional extra panels add a Wikipedia intro (no key) plus ratings, trailer and streaming providers from OMDb and TMDB (free keys, used only by the local server).

## Data collection

All data is fetched **live from public APIs at the moment you use the app**. Nothing is collected in advance.

| Data | API | Called from |
|---|---|---|
| Search results | TVmaze `/search/shows?q=` | Browser (CORS, no key) |
| Show, episodes, cast | TVmaze `/shows/:id?embed[]=episodes&embed[]=cast` (one call) | Browser |
| Schedule | TVmaze `/schedule`, `/schedule/web` | Browser |
| Intro text | Wikipedia REST API | Browser (no key) |
| IMDb/Metascore/RT, awards | OMDb (optional key) | Local server proxy `/api/omdb`, key from `.env` |
| TMDB score, trailer, providers | TMDB (optional key) | Local server proxy `/api/tmdb`, key from `.env` |

TVmaze allows about 20 calls per 10 s. The app stays well below that:
- responses are cached in memory (TVmaze 5 min, Wikipedia/OMDb/TMDB 1 h)
- typing in the search box is debounced (300 ms)
- episodes and cast are embedded in one call
- on HTTP 429 the app backs off and retries

## Data persistence

- **Watchlist:** stored in the browser's **`localStorage`** under the key `tvmaze.watchlist.v1`. It holds show ids, basic show info and watched episodes. It is personal, small and needs no account, so a database would add setup without any benefit. **Export/Import** as JSON lets you move it to another browser.
- **API responses:** cached only temporarily in memory (browser: 5 min for TVmaze, 1 h for Wikipedia/OMDb/TMDB; server proxy: 1 h). They are not stored on disk.
- **API keys:** only in `.env` on your machine (git-ignored). They are never sent to the browser.

## User interaction

1. Run `npm start` and open http://localhost:8001.
2. **Search:** type a show name. Press `/` to focus the search box. Click a card to open its details.
3. **Show details:** read the facts and summary, switch season tabs, see episode ratings and cast. Press **♡ Add to watchlist**.
4. **Schedule:** pick country, date and TV or streaming, and filter by show or network.
5. **Watchlist:** tick watched episodes, export or import the list.
6. **Stats:** see episode ratings per season and the genre/status distribution of your watchlist.

![Schedule view](docs/screenshot-schedule.png)

## Setup

**Requirements:** Node.js 20.12 or newer (tested with 20.20). There are no npm dependencies, so `npm install` is not needed.

```bash
cd 3-tvmaze-api
cp .env.example .env     # optional: OMDB_API_KEY, TMDB_API_KEY (both free)
npm start                # http://localhost:8001
npm test                 # 8 unit tests for the data mappers (offline fixtures)
```

Without keys everything works except the OMDb/TMDB panels, which show "Not configured". The port can be changed with `PORT=` in `.env`.

## Learning

<!-- TODO-REVIEW: rewrite this section in your own words before submitting -->

- **What I learned:**
  - How to read API documentation and use query parameters such as `embed[]` to save requests.
  - How CORS decides what the browser may call directly.
  - Why API keys belong on a server and never in frontend code.
  - How to keep data mapping pure (`mappers.mjs`) so it can be tested against saved real responses instead of the live API.
- **Challenge:** OMDb and TMDB need API keys, and a static page would expose the keys to every visitor.
- **How I approached it:**
  - I added a tiny Node server (`server.mjs`, no dependencies) that serves the files and proxies only those two APIs.
  - It reads the keys from `.env`, validates the IMDb id (`tt\d+`) and caches answers for one hour.
  - TVmaze and Wikipedia need no key, so they stay direct browser calls.

## Limitations and assistance

**Limitations:**
- The watchlist is per browser (`localStorage`). There is no sync and no account.
- The schedule covers a fixed list of 12 countries.
- Chart.js and the fonts load from a CDN, so charts need an internet connection. Loading Google Fonts sends the visitor's IP address to Google; self-hosting the fonts would avoid that.
- OMDb/TMDB matching needs the IMDb id that TVmaze provides, and some shows have none.
- The app is designed for local use only (the server binds to `127.0.0.1`).

**Assistance:**
- **AI:** Built with **Claude Code** (Anthropic), which was used for code, tests, docs and the publication audit ([`AUDIT.md`](AUDIT.md)). Features were checked by hand in the browser.
- **Libraries:** [Chart.js](https://www.chartjs.org) (CDN), Google Fonts.
- **Data:**
  - Data and imagery from the [TVmaze API](https://www.tvmaze.com/api) (CC BY-SA).
  - Text from [Wikipedia](https://www.wikipedia.org) (CC BY-SA).
  - Ratings from [OMDb](https://www.omdbapi.com) and [TMDB](https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB.
- **Design:** the visual style follows a slim version of a TVmaze-inspired design system (`tvmaze_design_system.md`, not included).

---

## Additional details

### Features

| View | What it does | Data source |
|---|---|---|
| **Search** | Live search (300 ms debounce, press `/` to focus), poster cards | TVmaze `/search/shows` |
| **Show details** | Facts, summary, season tabs, episodes with ratings, cast | TVmaze `/shows/:id?embed[]=episodes&embed[]=cast` |
| **More about the show** | Wikipedia intro, IMDb/Metascore/Rotten Tomatoes/awards, TMDB score, streaming providers (US/DE), trailer link | Wikipedia REST, OMDb, TMDB |
| **Schedule** | EPG-style day view by country, TV or streaming, filter, "now" marker | TVmaze `/schedule`, `/schedule/web` |
| **Watchlist** | Heart button, per-episode "watched" checkboxes, JSON export/import | `localStorage` |
| **Stats** | Episode ratings, season averages, genre and status distribution of the watchlist | TVmaze `/shows/:id/episodes` + Chart.js |

```mermaid
flowchart LR
  B[Browser<br/>public/ ES modules] -->|CORS, no key| T[TVmaze API]
  B -->|CORS, no key| W[Wikipedia REST]
  B -->|/api/omdb, /api/tmdb| S[server.mjs<br/>127.0.0.1:8001]
  S -->|key from .env| O[OMDb]
  S -->|key from .env| M[TMDB]
  B --- L[(localStorage<br/>watchlist)]
```

### Layout

```
3-tvmaze-api/
├── server.mjs        static files + OMDb/TMDB proxy (keys from .env, 1 h cache)
├── package.json      npm start / npm test
├── .env.example      OMDB_API_KEY, TMDB_API_KEY (both optional)
├── public/
│   ├── index.html, css/style.css
│   └── js/           app.js (router), api.js (cache, timeout, 429 back-off), render.js,
│                     store.js (watchlist), mappers.mjs (pure, tested), views/*.js
├── tests/, fixtures/ node --test against trimmed real API responses
└── docs/             screenshots
```

### Security and cost

- Everything is free: TVmaze and Wikipedia need no key; OMDb free tier = 1,000 requests/day; TMDB free for non-commercial use.
- Keys live only in `.env` (git-ignored) and are used by the server; they are never sent to the browser or logged.
- The server binds to `127.0.0.1` only, validates IMDb ids (`tt\d+`), blocks path traversal and caches proxy answers for one hour.
- All API strings are HTML-escaped before rendering; only `http(s)` URLs are used in links and images.
- TVmaze limit is about 20 calls per 10 s: the browser caches responses for 5 min, debounces typing, loads episodes and cast in one call and backs off on HTTP 429.

### Requirements checklist

- [x] Search for a series by name
- [x] Results displayed from the TVmaze API
- [x] Runs locally on localhost
- [x] Detail page with episodes and cast
- [x] Schedule, watchlist and rating statistics
- [x] Additional free APIs (Wikipedia, OMDb, TMDB)
- [x] No secrets in the repo (`.env` ignored, `.env.example` provided)
- [x] Unit tests (`npm test`)
- [x] 100% English (code, UI, docs)
- [x] Screenshots in `docs/`
