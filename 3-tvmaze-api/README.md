# 05 – TVmaze Dashboard

**Status:** working locally · **Stack:** vanilla JS (ES modules) + a tiny dependency-free Node server (Node ≥ 20)

A local dashboard around the free [TVmaze API](https://www.tvmaze.com/api): search shows, open detail pages with episodes and cast, browse the TV schedule, keep a watchlist and look at rating statistics. Optional extra info comes from Wikipedia (no key), OMDb and TMDB (free keys, kept server-side).

## Features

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

## Layout

```
05-tvmaze-api/
├── server.mjs        static files + OMDb/TMDB proxy (keys from .env, 1 h cache)
├── package.json      npm start / npm test
├── .env.example      OMDB_API_KEY, TMDB_API_KEY (both optional)
├── public/
│   ├── index.html, css/style.css
│   └── js/           app.js (router), api.js (cache, timeout, 429 back-off), render.js,
│                     store.js (watchlist), mappers.mjs (pure, tested), views/*.js
├── tests/, fixtures/ node --test against trimmed real API responses
└── docs/
```

## Setup & run

```bash
cd 05-tvmaze-api
cp .env.example .env     # optional: add OMDb / TMDB keys
npm start                # http://localhost:8001
npm test                 # unit tests for the data helpers
```

Without keys everything works except the OMDb/TMDB panels, which show "not configured".

## Security and cost

- Everything is free: TVmaze and Wikipedia need no key; OMDb free tier = 1,000 requests/day; TMDB free for non-commercial use.
- Keys live only in `.env` (git-ignored) and are used by the server; they are never sent to the browser or logged.
- The server binds to `127.0.0.1` only, validates IMDb ids (`tt\d+`), blocks path traversal and caches proxy answers for one hour.
- All API strings are HTML-escaped before rendering; only `http(s)` URLs are used in links and images.
- TVmaze limit is about 20 calls per 10 s: the browser caches responses for 5 min, debounces typing, loads episodes and cast in one call and backs off on HTTP 429.

## Limitations

- Watchlist is stored per browser (`localStorage`); use Export/Import to move it.
- The schedule only covers a fixed list of 12 countries.
- Chart.js and the fonts load from a CDN, so charts need an internet connection.
- OMDb/TMDB matching relies on the IMDb id TVmaze provides; some shows have none.

## Requirements checklist

- [x] Search for a series by name
- [x] Results displayed from the TVmaze API
- [x] Runs locally on localhost
- [x] Detail page with episodes and cast
- [x] Schedule, watchlist and rating statistics
- [x] Additional free APIs (Wikipedia, OMDb, TMDB)
- [x] No secrets in the repo (`.env` ignored, `.env.example` provided)
- [x] Unit tests (`npm test`)
- [x] 100% English (code, UI, docs)
- [ ] Screenshots in `docs/` (to be added after a visual check in the browser)

## Credits

Data & imagery provided by [TVmaze API](https://www.tvmaze.com/api) (CC BY-SA). Text from [Wikipedia](https://www.wikipedia.org) (CC BY-SA). Ratings from [OMDb](https://www.omdbapi.com) and [TMDB](https://www.themoviedb.org) (this product uses the TMDB API but is not endorsed or certified by TMDB). Visual style based on `tvmaze_design_system.md` (slim version).
