# 01 – Job Search Tool (Nova · Job Search)

**Status:** Done – working end to end · **Stack:** Node.js 20+ (ESM, no framework), SQLite (`better-sqlite3`), vanilla HTML/JS frontend, free public job APIs

A small, self-hosted web app that supports the whole job search for an early-career profile (**junior roles and internships**): it **finds** jobs across many free sources, **ranks and filters** them, **matches a CV** against saved jobs with an explainable skill score, and **tracks applications** from "planned" to "offer". Everything runs locally, costs nothing and needs no API key to get started.

![Search results](docs/screenshot_search.png)

## Assignment requirements → how they are met

The assignment brief as given in the lesson: *build a job search tool with an interface (plain HTML is enough) that supports the job search overall.* The official wording may differ slightly; the table maps the brief and the course-wide rules to the implementation.

| Requirement | How it is met | Proof |
|---|---|---|
| A job search tool that finds jobs | One search bar queries company career pages (7 ATS APIs) and job-board aggregators (Arbeitnow, Remotive, RemoteOK, EURES; Adzuna/Jooble with optional free keys) in parallel; results are deduplicated by URL and stored in SQLite | [`docs/screenshot_search.png`](docs/screenshot_search.png), [`docs/sample_jobs.json`](docs/sample_jobs.json) |
| A simple interface (plain HTML) | Static HTML + vanilla JS ES modules in [`public/`](public/), no framework, no build step, served by a ~340 line `node:http` server | [`public/index.html`](public/index.html) |
| Supports the job search overall, not just listing | Filters (level, date, location, text), relevance sort, job details with full description, triage (interesting / discarded), saving, **CV matching**, **application tracker** | [`docs/screenshot_details.png`](docs/screenshot_details.png), [`docs/screenshot_tracker.png`](docs/screenshot_tracker.png), [`docs/screenshot_cv_matching.png`](docs/screenshot_cv_matching.png) |
| Tuned for the user's goal (junior / internship) | `config.yml` title filter and keywords use junior, internship, Praktikum, Werkstudent, trainee, graduate; UI derives a seniority level from every title (EN + DE) | [`config.yml`](config.yml), [`public/seniority.mjs`](public/seniority.mjs) |
| Free only, no spend | Only free public APIs; keys optional and free; scoring is rule-based (no paid model calls); the optional "Deep search" runs through the user's Claude subscription login, never an API key | [`.env.example`](.env.example) |
| No secrets in the repo | `.env` and `data/` are git-ignored; `.env.example` lists variables only; docs contain no tokens | [`.gitignore`](.gitignore) |
| Secure by default | Login required for every API route, scrypt password hashing, rate limiting, same-origin (CSRF) check, localhost-only binding, safe link handling | [`docs/auth_proof.md`](docs/auth_proof.md) |
| Verified, not just claimed | 70 automated tests (pure logic, provider mappers on real API fixtures, DB migration, HTTP integration) plus a browser-driven end-to-end run against the live APIs | [`docs/test_run.txt`](docs/test_run.txt) |
| Everything in English | Code, comments, UI text and docs | – |

## What it does

1. **Find** – the unified search bar looks up the typed name as a company on Greenhouse, Ashby, Lever, SmartRecruiters, Workable, Recruitee and Teamtailor, *and* searches the job-board APIs for it as a keyword. "Scan now" scans the companies in `config.yml`; "Search job boards" runs the configured keywords. Every provider's job description is converted to plain text and stored.
2. **Decide** – filter by level (internship / entry / senior / lead), posting date and location; sort by relevance (title ×3, company ×2, description ×1) or date; mark jobs *interesting* or *discarded* (private to each user); expand **Details** to read the full description inside the app.
3. **Match** – save jobs, add your CV (PDF or pasted text, read locally in the browser with PDF.js and Tesseract OCR) and get a skill-coverage score per saved job. The descriptions come from the providers, so **no copy & paste is needed** (manual paste remains as a fallback for sources without descriptions).
4. **Track** – press **Track** on a job and move it through *planned → applied → interview → offer / rejected* in the **Tracker** tab, with notes and a stage summary. State is stored per user and survives reloads.

The CV never leaves the browser: it is only held in memory and is never uploaded or stored.

## Architecture

```mermaid
flowchart LR
  subgraph Sources [Free public APIs]
    ATS[Company ATS APIs<br/>Greenhouse, Ashby, Lever, ...]
    AGG[Aggregators<br/>Arbeitnow, Remotive, RemoteOK, EURES<br/>Adzuna and Jooble with free keys]
  end
  ATS --> P[providers/*.mjs<br/>map to one job shape + plain-text description]
  AGG --> P
  P --> M[lib/store.mjs mergeJobs<br/>insert new, refresh descriptions]
  M --> DB[(SQLite data/jobs.db<br/>jobs, users, sessions, bookmarks,<br/>user_job_status, applications)]
  DB --> S[server.mjs<br/>auth, rate limit, CSRF check, JSON API]
  S --> UI[public/ HTML + JS<br/>Find jobs, Tracker, CV Matching]
  CV[CV PDF or text<br/>stays in the browser] --> UI
  UI -. optional .-> DS[Deep search: claude CLI<br/>Claude subscription login]
```

### Data model (`lib/db.mjs`, versioned migrations)
- `jobs` – shared pool of postings (title, company, location, url, posted date, source, `description`, …)
- `users`, `sessions` – scrypt-hashed passwords, random 32-byte session tokens (30 days, HttpOnly cookie)
- `bookmarks` – per-user saved jobs
- `user_job_status` – per-user triage (`interesting` / `discarded`; no row means "new")
- `applications` – per-user tracker rows (`stage`, `notes`) with CHECK constraints on the allowed stages

The job pool is shared, everything a user decides about a job is private to that user. Schema upgrades run automatically (v1 → v2 → v3) and are covered by a migration test.

### Sources
| Source | Key needed | Description text | Notes |
|---|---|---|---|
| Greenhouse, Ashby, Lever, Recruitee, Teamtailor, Workable | no | yes | Company career pages; the company is auto-detected from its name |
| SmartRecruiters | no | no | List endpoint has no description |
| Arbeitnow, Remotive, RemoteOK | no | yes | Remote / European boards |
| EURES | no | no | Large EU portal (thousands of hits); open the link to read the posting |
| Adzuna, Jooble | free key (`.env`) | short excerpt | Skipped automatically when the key is missing |
| Bundesagentur für Arbeit | – | – | **Disabled**: answered HTTP 403 for every request in testing, so no workaround was attempted (see `config.yml`) |

LinkedIn and Indeed are intentionally not used (their terms forbid automated access).

## Repository layout
```
server.mjs                 HTTP server: static files + JSON API, auth, rate limits, CSRF check
config.yml                 Company list, junior/internship title filter, search keywords/countries/providers
lib/db.mjs                 SQLite schema + versioned migrations
lib/store.mjs              mergeJobs (insert/refresh), per-user triage status
lib/applications.mjs       Application tracker (stages, notes)
lib/bookmarks.mjs          Per-user saved jobs
lib/auth.mjs, users.mjs    scrypt hashing, sessions, cookies
lib/security.mjs           Rate limiter + same-origin check
lib/html-text.mjs          HTML -> plain text for descriptions
lib/scan.mjs, lookup.mjs, aggregate-search.mjs, deep-search.mjs   Job collection paths
providers/                 One small mapper per API (pure `mapJobs` functions are unit-tested)
public/                    index.html, app.js, tracker.js, workspace.js, CV matching (cv.js, cv-match.mjs)
tests/                     70 tests + fixtures (trimmed real API responses)
docs/                      Screenshots, test log, auth proof, sample data
```

## Setup & run
Requires Node.js 20.6 or newer.

```bash
cd 01-job-search-tool
npm install              # also copies the PDF.js / Tesseract assets into public/vendor
cp .env.example .env     # optional: only needed for Adzuna / Jooble (both free)
npm start                # http://localhost:3000  (register an account on first visit)
```

Other commands:
```bash
npm test                 # 70 automated tests, no network needed
npm run scan             # one-off scan of the companies in config.yml
npm run search           # one-off job-board search with the keywords in config.yml
npm run setup:cv         # re-copy the CV reader assets
```

Typical first session: register → type `junior`, `python` or a company name into the search bar → set the level filter to *Internship* or *Entry-level* → **Details** → **Save** + **Track** a few jobs → open **CV Matching**, paste your CV text and press *Match saved jobs*.

## API (all `/api` routes except `auth/*` require a session)
| Route | Purpose |
|---|---|
| `POST /api/auth/register`, `login`, `logout`; `GET /api/auth/me` | Accounts (10 attempts per minute per IP) |
| `GET /api/jobs`, `GET /api/jobs/:id` | Job list (description excerpt) / full job with description |
| `POST /api/jobs/:id/status` | Per-user triage: `new`, `interesting`, `discarded` |
| `GET /api/bookmarks`, `POST` / `DELETE /api/bookmarks/:id` | Saved jobs, returned with full descriptions |
| `GET /api/applications`, `PUT` / `DELETE /api/applications/:id` | Tracker (`stage`, `notes`) |
| `POST /api/search`, `/api/lookup`, `/api/search-jobs`, `/api/scan` | Collect jobs (20 requests per minute per user) |
| `POST /api/deep-search` | Optional Claude web search (3 per hour per user) |

## Security notes
- Every data route requires a session (before: scan, search and status routes were open). See [`docs/auth_proof.md`](docs/auth_proof.md).
- Passwords: scrypt with per-user salt, constant-time comparison, same error for unknown email and wrong password, length limits.
- Rate limits for login/registration, searches and deep search; request bodies are capped at 1 MB; malformed input returns 4xx, never a stack trace.
- CSRF: state-changing requests must come from the app's own origin (on top of `SameSite=Lax` cookies).
- Job URLs come from third parties, so links only accept `http(s)`; all dynamic text is HTML-escaped or inserted with `textContent`.
- The server binds to `127.0.0.1` by default; set `COOKIE_SECURE=1` behind HTTPS.
- Deep search shells out to the `claude` CLI with `execFile` (no shell, so the company name cannot inject commands) and with web search/fetch as the only allowed tools.

## Known limitations
- Descriptions are missing for EURES and SmartRecruiters and only short for Adzuna/Jooble; those jobs fall back to pasting the description for CV matching.
- CV matching is a transparent keyword baseline (about 40 skills with aliases): no required/optional distinction, no proficiency, no negation handling. It is not a hiring recommendation.
- The same role listed on a company page and on a job board appears twice (no cross-source deduplication).
- The job pool is shared between accounts on one server; there is no password reset or e-mail verification. The tool is meant for personal, local use.
- "Deep search" counts against the Claude subscription's usage limits and takes 1–3 minutes; it is optional and rate limited.

## How it was built
The project started as a personal tool and was then hardened for this submission with Claude Code: API protection, job descriptions from all providers that offer them, the per-user tracker, tests with real API fixtures and these docs. Every claim above was checked by running the code (tests, a live search against the real APIs, and a browser run that produced the screenshots).
