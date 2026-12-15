# Course work – Job Search Tool

**Status:** Done, working end to end · **Stack:** Node.js 20.12+ (ESM, no framework), SQLite (`better-sqlite3`), vanilla HTML/JS frontend, free public job APIs · *Additional course work, not one of the three graded projects.*

![Search results](docs/screenshot_search.png)

## Purpose

A small, self-hosted web app for an early-career job search (**junior roles and internships**). It covers four steps:
- **Find:** search jobs across many free sources.
- **Decide:** rank and filter them.
- **Match:** compare a CV against saved jobs with an explainable skill score.
- **Track:** follow applications from "planned" to "offer".

Everything runs locally, costs nothing and needs no API key to get started.

## Data collection

Jobs come from **free public JSON APIs** and are mapped to one common job shape by small provider modules in [`providers/`](providers/). In the unified search, the company lookup (all career-page providers at once) and the job-board search run in parallel; the job boards themselves are queried one after another to stay within their rate limits. Every provider request goes through [`lib/http.mjs`](lib/http.mjs), which sends an identifying User-Agent and aborts after 15 seconds, so one slow API cannot stall a search.

| Source type | Sources |
|---|---|
| Company career pages (no key) | Greenhouse, Ashby, Lever, SmartRecruiters, Workable, Recruitee, Teamtailor |
| Job boards (no key) | Arbeitnow, Remotive, RemoteOK, EURES |
| Job boards (optional free key) | Adzuna, Jooble |

There are three ways to collect jobs:
- the unified search bar
- **Scan now**, which scans the companies in [`config.yml`](config.yml)
- **Search job boards**, which uses the keywords in `config.yml`

HTML descriptions are converted to plain text. LinkedIn and Indeed are not used because their terms forbid automated access. The Bundesagentur für Arbeit API is disabled: it answered HTTP 403 in testing, and no workaround was attempted.

## Data persistence

Data is stored in **SQLite** in `data/jobs.db` (git-ignored, created on first start). A single file database needs no server and fits a local single-machine tool. It still supports users, constraints and migrations.

| Table | Content |
|---|---|
| `jobs` | Shared pool of postings, deduplicated by URL. |
| `users`, `sessions` | scrypt-hashed passwords and random session tokens. |
| `bookmarks`, `user_job_status`, `applications` | Per-user saved jobs, triage and tracker stages/notes. |

- Schema upgrades run as versioned migrations, which are tested.
- **The CV is never stored or uploaded.** It is read in the browser (PDF.js / Tesseract OCR) and only kept in memory.

## User interaction

1. Run `npm start`, open http://localhost:3000 and register a local account.
2. Search for `junior`, `python` or a company name. Filter by level, date or location, sort by relevance, and open **Details**.
3. Mark jobs as *interesting* or *discarded*. Use **Save** and **Track**.
4. In **CV Matching**, paste your CV text or load a PDF, then press *Match saved jobs*.
5. In **Tracker**, move applications through *planned → applied → interview → offer / rejected* and add notes.

## Setup

**Requirements:** Node.js 20.12 or newer (tested with 20.20). On Node 20, `npm install` prints an `EBADENGINE` warning because `pdfjs-dist` declares Node 22.13+. The warning is harmless here: PDF.js is only copied into `public/vendor/` and runs in the browser, never in Node. `better-sqlite3` is a native module: if npm finds no prebuilt binary for your platform it compiles one, which needs build tools (Xcode Command Line Tools on macOS, `build-essential` + Python on Linux). `npm install` runs a `postinstall` step that copies the PDF.js / Tesseract assets (tens of MB) into `public/vendor/` (git-ignored). The optional Deep search needs the `claude` CLI installed and logged in. `scripts/setup-cv.mjs` copies files from `tesseract.js-core`, which npm installs as a dependency of `tesseract.js`.

```bash
cd course-work/job-search-tool
npm install              # better-sqlite3, js-yaml, pdfjs-dist, tesseract.js (+ English OCR data)
cp .env.example .env     # optional: only for Adzuna / Jooble (free keys)
npm test                 # 75 automated tests, no network needed
```

Start the web app (keeps running until Ctrl+C), then open http://localhost:3000 and register a local account:
```bash
npm start
```

Optional one-off runs from the terminal (they call the live job APIs):
```bash
npm run scan             # scan the companies in config.yml
npm run search           # job-board search with the keywords in config.yml
```

## Learning

- **What I learned:** more about how different APIs work and how to combine them. Each job API returns data in its own shape, so a provider layer maps them all to one format.
- **Challenge:** what if the jobs I want do not exist? I want to join an early-stage startup, and those usually have no job postings yet, so a job search tool cannot find them.
- **What I would build instead:** an approach closer to a data-driven VC. Scrape promising new startups in my area, prepare with due diligence and a background check on each one, and then reach out directly.

## Limitations and assistance

**Limitations:**
- Descriptions are missing for EURES and SmartRecruiters and only short for Adzuna/Jooble.
- CV matching is a transparent keyword baseline of about 40 skills. It is not a hiring recommendation.
- There is no cross-source deduplication.
- It only finds jobs that are actually posted. Early-stage startups often have no postings, so this tool does not cover that case.
- There is no password reset and no email verification. The tool is meant for personal, local use.
- The optional "Deep search" uses the local `claude` CLI and its subscription limits. It allows only web search/fetch, explicitly denies file, shell and sub-agent tools, runs in an empty temporary folder, uses no permission bypass, and with `ANTHROPIC_API_KEY` removed from its environment so it can never be billed to an API key.
- `config.yml` holds my personal list of target companies; some slugs are best-effort guesses that are skipped when they do not resolve.
- `tests/fixtures/` and `docs/sample_jobs.json` contain trimmed real job postings returned by the public APIs (RemoteOK data: © remoteok.com, attribution requested by its terms). They are kept as test data only.
- The disabled Bundesagentur provider contains the API key that the official portal publishes for public use; it is not a personal secret.

**Assistance:**
- **AI:** Started as a personal project and hardened for this course with **Claude Code** (Anthropic), which was used for code, tests, docs and the publication audit ([`AUDIT.md`](AUDIT.md)).
- **Libraries:** `better-sqlite3`, `js-yaml`, `pdfjs-dist`, `tesseract.js`, `@tesseract.js-data/eng`.
- **Data:** public job APIs of the listed providers.

---

## Additional details

### Assignment requirements → how they are met

The assignment brief as given in the lesson: *build a job search tool with an interface (plain HTML is enough) that supports the job search overall.* The official wording may differ slightly; the table maps the brief and the course-wide rules to the implementation.

| Requirement | How it is met | Proof |
|---|---|---|
| A job search tool that finds jobs | One search bar queries company career pages (7 ATS APIs) and job-board aggregators (Arbeitnow, Remotive, RemoteOK, EURES; Adzuna/Jooble with optional free keys) at the same time; results are deduplicated by URL and stored in SQLite | [`docs/screenshot_search.png`](docs/screenshot_search.png), [`docs/sample_jobs.json`](docs/sample_jobs.json) |
| A simple interface (plain HTML) | Static HTML + vanilla JS ES modules in [`public/`](public/), no framework, no build step, served by a ~340 line `node:http` server | [`public/index.html`](public/index.html) |
| Supports the job search overall, not just listing | Filters (level, date, location, text), relevance sort, job details with full description, triage (interesting / discarded), saving, **CV matching**, **application tracker** | [`docs/screenshot_details.png`](docs/screenshot_details.png), [`docs/screenshot_tracker.png`](docs/screenshot_tracker.png), [`docs/screenshot_cv_matching.png`](docs/screenshot_cv_matching.png) |
| Tuned for the user's goal (junior / internship) | `config.yml` title filter and keywords use junior, internship, Praktikum, Werkstudent, trainee, graduate; UI derives a seniority level from every title (EN + DE) | [`config.yml`](config.yml), [`public/seniority.mjs`](public/seniority.mjs) |
| Free only, no spend | Only free public APIs; keys optional and free; scoring is rule-based (no paid model calls); the optional "Deep search" runs through the user's Claude subscription login, never an API key | [`.env.example`](.env.example) |
| No secrets in the repo | `.env` and `data/` are git-ignored; `.env.example` lists variables only; docs contain no tokens | [`.gitignore`](.gitignore) |
| Secure by default | Login required for every API route, scrypt password hashing, rate limiting, same-origin (CSRF) check, localhost-only binding, safe link handling | [`docs/auth_proof.md`](docs/auth_proof.md) |
| Verified, not just claimed | 75 automated tests (pure logic, provider mappers on real API fixtures, DB migration, HTTP integration) plus a browser-driven end-to-end run against the live APIs | [`docs/test_run.txt`](docs/test_run.txt) |
| Everything in English | Code, comments, UI text and docs | – |

### What it does

1. **Find** – the unified search bar looks up the typed name as a company on Greenhouse, Ashby, Lever, SmartRecruiters, Workable, Recruitee and Teamtailor, *and* searches the job-board APIs for it as a keyword. "Scan now" scans the companies in `config.yml`; "Search job boards" runs the configured keywords. Every provider's job description is converted to plain text and stored.
2. **Decide** – filter by level (internship / entry / senior / lead), posting date and location; sort by relevance (title ×3, company ×2, description ×1) or date; mark jobs *interesting* or *discarded* (private to each user); expand **Details** to read the full description inside the app.
3. **Match** – save jobs, add your CV (PDF or pasted text, read locally in the browser with PDF.js and Tesseract OCR) and get a skill-coverage score per saved job. The descriptions come from the providers, so **no copy & paste is needed** (manual paste remains as a fallback for sources without descriptions).
4. **Track** – press **Track** on a job and move it through *planned → applied → interview → offer / rejected* in the **Tracker** tab, with notes and a stage summary. State is stored per user and survives reloads.

The CV never leaves the browser: it is only held in memory and is never uploaded or stored.

### Architecture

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

#### Data model (`lib/db.mjs`, versioned migrations)
- `jobs` – shared pool of postings (title, company, location, url, posted date, source, `description`, …)
- `users`, `sessions` – scrypt-hashed passwords, random 32-byte session tokens (30 days, HttpOnly cookie)
- `bookmarks` – per-user saved jobs
- `user_job_status` – per-user triage (`interesting` / `discarded`; no row means "new")
- `applications` – per-user tracker rows (`stage`, `notes`) with CHECK constraints on the allowed stages

The job pool is shared, everything a user decides about a job is private to that user. Schema upgrades run automatically (v1 → v2 → v3) and are covered by a migration test.

#### Sources
| Source | Key needed | Description text | Notes |
|---|---|---|---|
| Greenhouse, Ashby, Lever, Recruitee, Teamtailor, Workable | no | yes | Company career pages; the company is auto-detected from its name |
| SmartRecruiters | no | no | List endpoint has no description |
| Arbeitnow, Remotive, RemoteOK | no | yes | Remote / European boards |
| EURES | no | no | Large EU portal (thousands of hits); open the link to read the posting |
| Adzuna, Jooble | free key (`.env`) | short excerpt | Skipped automatically when the key is missing |
| Bundesagentur für Arbeit | – | – | **Disabled**: answered HTTP 403 for every request in testing, so no workaround was attempted (see `config.yml`) |

LinkedIn and Indeed are intentionally not used (their terms forbid automated access).

### Repository layout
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
tests/                     75 tests + fixtures (trimmed real API responses)
docs/                      Screenshots, test log, auth proof, sample data
```

### API (all `/api` routes except `auth/*` require a session)
| Route | Purpose |
|---|---|
| `POST /api/auth/register`, `login`, `logout`; `GET /api/auth/me` | Accounts (10 attempts per minute per IP) |
| `GET /api/jobs`, `GET /api/jobs/:id` | Job list (description excerpt) / full job with description |
| `POST /api/jobs/:id/status` | Per-user triage: `new`, `interesting`, `discarded` |
| `GET /api/bookmarks`, `POST` / `DELETE /api/bookmarks/:id` | Saved jobs, returned with full descriptions |
| `GET /api/applications`, `PUT` / `DELETE /api/applications/:id` | Tracker (`stage`, `notes`) |
| `POST /api/search`, `/api/lookup`, `/api/search-jobs`, `/api/scan` | Collect jobs (20 requests per minute per user) |
| `POST /api/deep-search` | Optional Claude web search (3 per hour per user) |

### Security notes
- Every data route requires a session (before: scan, search and status routes were open). See [`docs/auth_proof.md`](docs/auth_proof.md).
- Passwords: scrypt with per-user salt, constant-time comparison, same error for unknown email and wrong password, length limits.
- Rate limits for login/registration, searches and deep search; request bodies are capped at 1 MB; malformed input returns 4xx, never a stack trace.
- CSRF: state-changing requests must come from the app's own origin (on top of `SameSite=Lax` cookies).
- Job URLs come from third parties, so links only accept `http(s)`; all dynamic text is HTML-escaped or inserted with `textContent`.
- The server binds to `127.0.0.1` by default; set `COOKIE_SECURE=1` behind HTTPS.
- Deep search shells out to the `claude` CLI with `execFile` (no shell, so the company name cannot inject commands) allows only web search/fetch, denies file/shell/sub-agent tools and runs in an empty temporary folder.

