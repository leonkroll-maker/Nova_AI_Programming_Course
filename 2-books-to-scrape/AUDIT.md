# Publication audit – 2 Books to Scrape (flight price tracker)

Sanitized record of the publication audit required by the submission guidelines. It contains no secret values, project references or keys.

## How the audit was run

- **Date:** 2026-11-20
- **Tool:** Claude Code (Anthropic). Each round ran in a fresh, read-only agent scoped to this folder, using the course audit prompt ("Audit this project for publication in a public GitHub repository …"). Round 1 used the prompt unchanged. Round 2 used the same prompt plus one instruction: verify each fix listed in this file.
- **Rules:** the agent was not allowed to modify files, execute project code, commit or push.
- **Inputs:** project files, `git status --ignored`, `git ls-files`, and the history of this folder.
- **Review:** I reviewed the findings and classified each one. Fixes were made in separate commits, then the same prompt was run again (round 2).

## What was checked

- Secrets, credentials and personal data in tracked files, images and Git history.
- Files that should be excluded (local config, caches, dependencies, generated files) and the `.gitignore` rules.
- Dependencies, setup instructions and configuration examples.
- README coverage: purpose, data collection, persistence, user interaction, setup, learning, limitations.
- Whether the README's claims match the code.

## Round 1 – findings and decisions

| ID | Finding | Type | Decision | Fix |
|---|---|---|---|---|
| B1 | The README links to `AUDIT.md`, which did not exist yet. | Confirmed | **Action required** | This file. |
| B2 | A `TODO-REVIEW` marker is in the Learning section. | Confirmed | **Accepted, author action** | Done: the Learning section was rewritten from my own answers and the marker removed. |
| B3 | `docs/airline_routes_full.json` was tracked but not documented. | Confirmed (docs) | Fix | README shows how it is generated; attribution (CC BY-SA) already present (`a6b4a19`). |
| R1 | The scraper User-Agent had no contact URL (Wikimedia policy asks for one). | Recommendation | Fix | Repo URL added (`a6b4a19`). |
| R2 | Chart.js was loaded from a CDN without Subresource Integrity. | Recommendation | Fix | `integrity` + `crossorigin` added (`a6b4a19`). |
| R3 | API values were inserted with `innerHTML` in the offers table. | Possible concern (low risk: only the secret key can write) | Fix | Values are now escaped (`a6b4a19`). |
| R4 | The dashboard is fixed to MUC → GRU. | Limitation | Documented | Added to README Limitations. |
| R5 | `--db` without Supabase settings failed with a raw `KeyError`. | Confirmed (usability) | Fix | Clear error message (`a6b4a19`). |
| R6 | `open` works on macOS only; `.env.example` did not explain the variables. | Recommendation | Fix | README note; commented `.env.example` (secret vs publishable key) (`a6b4a19`). |
| R7 | `requirements.txt` has no upper version bounds. | Recommendation | Accepted | Only two stable, widely used packages. Tested with requests 2.34 / beautifulsoup4 4.15. |
| R8 | There is no LICENSE file. | Recommendation | Fix | MIT `LICENSE` added at the repo root. |
| R9 | There were unused `.gitkeep` placeholders. | Recommendation | Fix | Removed (`a6b4a19`). |
| R10 | The origin of the dashboard demo data was undocumented. | Recommendation | Fix | README states it is a copy of a real run (`a6b4a19`). |

**No secrets were found** in tracked files or in the full repository history: no `.env`, `dashboard/config.js` or `.state/` was ever committed, and there is no Supabase project URL, key or JWT. The local `.env`, `dashboard/config.js`, `.state/` and `__pycache__/` are git-ignored (checked with `git check-ignore`). The schema enables Row Level Security with read-only public policies.

## Round 2 – re-check after fixes

All fixes marked as done were confirmed in place: B1, B3, R1–R6, R9 and R10. `AUDIT.md` itself contains no secrets, project reference or email. The ignore rules and the history are clean.

| ID | New finding | Decision | Fix |
|---|---|---|---|
| R2-5 | The schema comment said "service-role key", while the README says "secret key". | Fix | Wording aligned in `supabase/schema.sql`. |
| R2-6 | `innerHTML` is used for KPI cards and filter buttons. | Accepted | Only numbers and formatted dates are inserted there; not exploitable. |
| R2-7 | The accidental live `--db` run is recorded. | Accepted | Transparent, harmless. |

Not verifiable for the auditor (no network): the SRI hash. I checked it separately by computing it from the CDN file and rendering the dashboard in headless Chrome; the charts load.

**Still open after round 2 (my own decisions, outside the code):**
- Decide whether to rewrite the commit author email to a GitHub noreply address before going public.

## Round 3 – code quality and README review

- **Date:** 2026-12-15
- **Tool:** Claude Code (Anthropic), working on the branch `feature/audit-round-3`. Unlike rounds 1 and 2, this round also fixed the findings, so the agent was allowed to edit files and run project code. Every fix is a separate commit, merged via pull request.
- **What was done:**
  - the code was read file by file for structure, duplication, error handling, naming and test coverage
  - the README setup was followed literally on a fresh clone
  - the full Git history of all branches was scanned again for secrets and personal data
  - every screenshot was opened and checked for personal data
- **Privacy re-check:** no secrets and no personal data in tracked files, screenshots (no personal data, metadata empty) or history. All commits in all branches use the GitHub noreply address, so the author-email decision from round 2 is resolved.

**What is good / clean**
- The API budget is protected twice: a persistent lifetime cap counts each request *before* it is sent, and HTTP 402/429 aborts the run ([`scraper/collect_flights.py`](scraper/collect_flights.py)).
- Clear errors for missing configuration, polite scraping (identifying User-Agent, delay, one Wikipedia request per run).
- The schema uses Row Level Security with read-only public policies ([`supabase/schema.sql`](supabase/schema.sql)). The dashboard escapes API values and works offline with demo data.

**Findings**

| ID | Finding | Category | Decision | Fix |
|---|---|---|---|---|
| B3-1 | This was the only project without automated tests, although the parsers are pure functions. | Test coverage | Fix | [`tests/test_parsers.py`](tests/test_parsers.py): 10 offline tests with trimmed HTML fixtures (`7a415dc`). |
| B3-2 | The dashboard title was Portuguese ("Voo para São Paulo"), while the repository promises English UI text. | Consistency | Fix | Title changed to "Flights to São Paulo". Screenshot re-taken in demo mode, which shows the real run stored in `sample-data.js` (`7a415dc`). |
| B3-3 | Many one-letter names (`a`, `h`, `o`, `d`, `x`, `r`), and `USER_AGENT` / `load_env` were defined twice. | Readability | Fix | Descriptive names; shared [`scraper/common.py`](scraper/common.py); `parse_day_price` extracted. Behaviour was re-checked with live runs (`7a415dc`). |
| B3-4 | The README checklist did not link its proof. | Docs | Fix | Every item now links the file that proves it; tests and new files added to the setup and layout sections (`7a415dc`). |
| B3-5 | `write_supabase` makes three separate inserts, so a failure after the first leaves a `search_run` without prices. | Robustness | Accepted | Runs are started by hand, one at a time, and the script stops with an error, so a failed run is noticed. Such a run would appear on the dashboard as an empty latest run until its `search_run` row is deleted, and the delete cascades. A database function for atomic writes is out of scope. |
| B3-6 | `.gitignore` lacked the `.env.*` / `!.env.example` rules. | Consistency | Fix | Added (`f2e0015`). |

Tests after round 3: 10/10 passing. Fresh-clone check: venv install, both scrapers live with `--limit`, demo dashboard, and a clear error when the Ignav key is missing.

**Transparency notes**
- While checking the refactored collector, one run with `--no-db` was made by mistake with the local `.env`. It used 3 of the free Ignav requests (local counter now 11 of 300; free quota 1,000). Nothing was written to the database and nothing was charged.
- On 2026-12-15 the Supabase project was paused by Supabase (free tier inactivity). With a local `dashboard/config.js`, the live dashboard shows "Failed to load" until the project is restored. Without `config.js`, which is the case for everyone who clones the repository, it shows the demo data as documented.

## Round 4 – final re-check with the unchanged course prompt

- **Date:** 2026-12-15
- **Why:** round 3 changed code, tests and READMEs, so the audit was repeated once more before publication, as the guidelines require.
- **Before this round:** commit hashes cited in this file that only existed before the history rewrite were replaced by the current commits with the same changes, and one GitHub web merge commit that still had the private email was rewritten to the noreply address.
- **Tool:** Claude Code (Anthropic). A fresh agent, scoped to this folder, received the course audit prompt **word for word, with no additions** (only the folder path was named). It was read-only: no file changes, no project code run, no commit or push.
- **Result:** no confirmed issues that block publication. I reviewed every finding:

| ID | Finding | Type | Decision | Fix |
|---|---|---|---|---|
| B4-1 | The Wikipedia data files are CC BY-SA 4.0, but the README did not say they are excluded from the repository's MIT License. | Possible concern (licensing) | Fix | README names the three files and their licence (`dedaee0`). |
| B4-2 | The default date window (10–20 Jan 2027) will be in the past after January 2027. | Recommendation | Fix | Added to Limitations with the `--start`/`--end` options (`dedaee0`). |
| B4-3 | `supabase/schema.sql` cannot be run twice. | Recommendation | Fix | Setup now says to run it once on an empty project (`dedaee0`). |
| B4-4 | The project `.gitignore` lacked `*.pyc` and `.pytest_cache/` (the root `.gitignore` covered them). | Recommendation | Fix | Added (`dedaee0`). |
| B4-5 | Ignav sample fares are republished in `docs/` without a check of Ignav's terms. | Possible concern | Accepted | Already disclosed in the README Limitations. |
| B4-6 | The README mentions my exchange semester, side hustle and student club. | Possible concern (personal details) | Accepted | Written on purpose as context for the Learning section; no contact data. |
| B4-7 | The round-3 privacy note said "demo accounts only", but this project has no accounts. | Confirmed (docs) | Fix | Wording corrected in this file. |
| B4-8 | The key type in the local, git-ignored `dashboard/config.js` was checked without printing it. | Verification | – | It is a publishable-format key, so the "not verified" item below is resolved. |

## Remaining limitations

- **Not verified by the audit** (read-only, as instructed):
  - the live Supabase RLS configuration (the proof doc records a rejected write with the public key)
  - Ignav's terms for republishing sample fares
- **Live database write during fix verification:** while verifying the R5 fix, `scrape_gru_airlines.py --db` was run once by mistake with the local credentials. It refreshed the `airline_route` rows with current Wikipedia data, which is the documented, idempotent upsert. No API quota was used and nothing was deleted.
- **Author email:** every commit on every branch uses the GitHub noreply address (re-checked with `git log --all`). One merge commit made in the GitHub web interface after round 3 still used the private address; it was corrected on 2026-12-15 and the web interface now uses the noreply address. **Not fixable by me:** GitHub keeps read-only pull request refs for PRs #1–#7 that still point to the commits from before the history rewrite, which carry the old address. Repository owners cannot delete these refs (only GitHub Support can). **Accepted:** they expose only my email address, no secrets or credentials.
- **Finding no issues does not prove the project is safe.**
