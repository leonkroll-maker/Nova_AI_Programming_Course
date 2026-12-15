# Nova AI Programming Course

Submission repository for the course. Each project lives in its own folder with its own `README.md` (purpose, data collection, persistence, user interaction, setup, learning, limitations and assistance) and an `AUDIT.md` (publication audit: what was checked, issues found, fixes, remaining limitations).

## Graded projects

| # | Project | Folder | What it is | Stack |
|---|---|---|---|---|
| 1 | **Momentum Dash replica** | [`1-momentum-dash/`](1-momentum-dash/) | *Focus Tab*: a Chrome New Tab extension with greeting, clock, hourly quote, daily goal, Pomodoro and optional GitHub/Calendar widgets | Manifest V3, vanilla JS, `chrome.storage` |
| 2 | **Books to Scrape** | [`2-books-to-scrape/`](2-books-to-scrape/) | Scrape/collect data → store it in a database → dashboard. I missed that lesson (agreed with the professor) and applied the same requirements to my own use case: flight prices Munich → São Paulo for my exchange semester. Includes the books.toscrape.com scraper as the first pipeline proof | Python, BeautifulSoup, Supabase (Postgres), HTML + Chart.js |
| 3 | **TVmaze API** | [`3-tvmaze-api/`](3-tvmaze-api/) | Local TV dashboard on the TVmaze API: search, show details, schedule, watchlist, stats | Vanilla JS, small Node server |

## Additional course work

These were built during the course but are not among the three graded projects. They are documented and audited the same way.

| Project | Folder |
|---|---|
| Job search tool (multi-source search, CV matching, application tracker) | [`course-work/job-search-tool/`](course-work/job-search-tool/) |
| API learning course (interactive, ~30 min) | [`course-work/api-learning/`](course-work/api-learning/) |

## Quick start for reviewers

Every project runs offline in demo mode and needs **no account and no API key** to be tried or tested. Keys only unlock optional live data (see each project's `.env.example`).

| Project | Requirements | Run the tests (from the repository root) | Try it |
|---|---|---|---|
| 1 Focus Tab | Chrome; Node.js 18+ for tests | `cd 1-momentum-dash && node --test test/` (23 tests) | Load the folder as an unpacked extension |
| 2 Flight tracker | Python 3.10+ | `cd 2-books-to-scrape && python3 -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt && python -m unittest discover -s tests` (10 tests) | Open `dashboard/index.html` (demo data) |
| 3 TVmaze dashboard | Node.js 20.12+ | `cd 3-tvmaze-api && npm test` (8 tests) | `npm start`, then http://localhost:8001 |
| Job search tool | Node.js 20.12+ | `cd course-work/job-search-tool && npm ci && npm test` (75 tests) | `npm start`, then http://localhost:3000 |
| API learning course | Any browser, Python 3 | No automated tests (static course content) | `python3 -m http.server 8000`, then http://localhost:8000 |

`npm start` and `http.server` keep running until stopped with Ctrl+C. Run them last or in a separate terminal. All commands above were verified on a fresh clone (macOS, Node.js 20.20, Python 3.14).

## Repository conventions

- **One folder per project.** Each folder is self-contained: it has its own dependencies, README, `.gitignore` and tests where they apply.
- **No secrets in the repository.** Real keys only live in git-ignored files (`.env`, `dashboard/config.js`). The committed `.env.example` and `config.example.js` files contain placeholders only.
- **Proof** (screenshots, sample data, test logs) lives in each project's `docs/` folder.
- **Process:** each project was built on its own feature branch and merged via pull request (see the [closed PRs](../../pulls?q=is%3Apr+is%3Aclosed)).
- Everything in this repository (code, comments, docs, UI text) is written in English.

## License

The code is released under the [MIT License](LICENSE). Third-party data keeps its own terms: TVmaze and Wikipedia content is CC BY-SA, OMDb/TMDB data and the Ignav fares belong to their providers (see the credits in each project README).

## Publication audit

Before publishing, every project was audited with the course audit prompt:

1. **Round 1:** a coding assistant inspected the project's files, Git status and tracked files for secrets, files that should be excluded, `.gitignore` rules, setup instructions and README completeness. It did not modify or execute anything.
2. **Review:** each finding was classified as *action required*, *accepted* (with a reason) or *false positive*.
3. **Fixes:** relevant issues were fixed in separate commits.
4. **Round 2:** the audit was repeated to confirm the fixes.
5. **Round 3 (code quality and README review):** the code of every project was reviewed for structure, duplication, error handling and test coverage; every README was followed literally on a fresh clone; the full Git history of all branches was scanned again for secrets and personal data. Findings and fixes are recorded per project.
6. **Round 4 (final re-check):** because round 3 changed code and READMEs, the unchanged course prompt was run once more in a fresh, read-only agent per project folder. No finding blocked publication; the relevant ones were fixed and every decision is recorded per project.

Results (sanitized, no secret values):

- [`1-momentum-dash/AUDIT.md`](1-momentum-dash/AUDIT.md)
- [`2-books-to-scrape/AUDIT.md`](2-books-to-scrape/AUDIT.md)
- [`3-tvmaze-api/AUDIT.md`](3-tvmaze-api/AUDIT.md)
- [`course-work/job-search-tool/AUDIT.md`](course-work/job-search-tool/AUDIT.md)
- [`course-work/api-learning/AUDIT.md`](course-work/api-learning/AUDIT.md)

## AI assistance

The projects were built with **Claude Code** (Anthropic) as a coding assistant: it was used for code, tests, documentation and the publication audits. I defined the goals and made the decisions (scope, data sources, storage, trade-offs), and I reviewed and tested the results. Details are in the *Limitations and assistance* section of each project README.
