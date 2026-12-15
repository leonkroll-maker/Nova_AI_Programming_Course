# Publication audit – Job search tool (additional course work)

Sanitized record of the publication audit required by the submission guidelines. It contains no secret values.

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
| J1 | The README links to `AUDIT.md`, which did not exist yet. | Confirmed | **Action required** | This file. |
| J2 | A `TODO-REVIEW` marker is in the Learning section. | Confirmed | **Accepted, author action** | Done: the Learning section was rewritten from my own answers and the marker removed. |
| J3 | The project `.gitignore` relied on the root one for `.env.*`, SQLite files and logs. | Confirmed | Fix | Rules added (`1431e20`). |
| J4 | Deep search ran the `claude` CLI with `bypassPermissions`, and a set `ANTHROPIC_API_KEY` could switch it to paid API billing. | Possible concern | Fix | Bypass removed (only WebSearch/WebFetch allowed); `ANTHROPIC_API_KEY` stripped from the child environment (`1431e20`). |
| J5 | The disabled Bundesagentur provider contains an API key. | Possible concern | Accepted, documented | It is the key the official portal publishes for public use, not a personal secret. |
| J6 | Test fixtures and sample data contain trimmed real job postings. | Possible concern | Accepted, documented | Used as test data only; source attribution noted in README. |
| J8 | The User-Agent contained a placeholder URL. | Recommendation | Fix | Repo URL (`1431e20`). |
| J9 | `.env.example` said Bundesagentur works without a key. | Confirmed (docs) | Fix | Corrected (`1431e20`). |
| J10 | There is no LICENSE file. | Recommendation | Fix | MIT `LICENSE` added at the repo root. |
| J11 | Setup notes were missing: native build tools for `better-sqlite3`, postinstall asset size, OCR data dependency, `claude` CLI login. | Recommendation | Fix | README updated (`1431e20`). |
| J12 | `config.yml` is a personal company list. | Recommendation | Documented | No secrets in it; noted in README. |
| – | (Found while fixing) `--env-file-if-exists` vs. `engines >=20.6`, same issue as in the TVmaze project. | Possible concern | Fix | `.env` is loaded by a preload module; `engines >=20.12` (`1431e20`). |

**No secrets or personal data were found:**
- No `.env`, `data/` or database file was ever committed.
- The docs and screenshots use `demo@example.com` and a fictional CV.
- `docs/auth_proof.md` redacts the session token.

## Round 2 – re-check after fixes

All fixes marked as done were confirmed in place: J3, J4, J8, J9 and J11, plus the `.env` preload. `loadEnvFile` keeps real environment variables. The history contains no `.env`, database or vendor files.

| ID | New finding | Decision | Fix |
|---|---|---|---|
| R2-3 | Deep search did not deny the read-only tools (`Read`, `Glob`, `Grep`, `Task`). Prompt-injected web content could in theory read local files. | **Action required** | These tools are now denied too. The CLI runs in an empty temporary folder that is deleted afterwards. Comment and README describe exactly what is enforced. |
| R2-4 | The status line said "Node.js 20+". | Fix | Changed to 20.12+. |
| R2-5 | `load-env.mjs` swallowed every error. | Fix | Only a missing `.env` is ignored; other errors print a warning. |
| R2-6 | `tesseract.js-core` is used by the setup script but is only a transitive dependency. | Documented | Noted in the README Setup section. |

Tests after all fixes: 70/70 passing.

Not verified: the deep-search hardening was not run against the live CLI (it uses subscription quota). It was checked by reading the code and with an import check.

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
- **Privacy re-check:** no secrets and no personal data in tracked files, screenshots (demo accounts only, metadata empty) or history. All commits in all branches use the GitHub noreply address, so the author-email decision from round 2 is resolved.

**What is good / clean**
- Clean layering: providers map each API to one job shape, `lib/` holds storage, auth and search logic, and `public/` is a framework-free frontend.
- Secure by default: login on every API route, scrypt hashing, rate limits, same-origin check, body size limit, localhost binding. `execFile` without a shell is used for the optional Deep search.
- Fresh clone: `npm ci` gives 0 vulnerabilities, and only git-ignored files are created (`node_modules/`, `public/vendor/`, `data/`).

**Findings**

| ID | Finding | Category | Decision | Fix |
|---|---|---|---|---|
| J3-1 | None of the 14 provider requests had a timeout. One API that accepts the connection but never answers would stall a whole scan or search. | Robustness | Fix | `providerFetch()` in [`lib/http.mjs`](lib/http.mjs) adds a 15 s timeout and the default headers to every provider request (`5d1714b`). |
| J3-2 | The six company-board providers repeated the same ~15 lines (fetch, 404 → null, error → [], catch). | Duplication | Fix | Shared `fetchBoard()` documents the null / [] / Job[] contract once. 5 new tests run against a local server, including the timeout (`5d1714b`). |
| J3-3 | The README said all sources are "queried in parallel", but the job boards run one after another. | Docs accuracy | Fix | The wording now describes exactly what runs in parallel. Test counts updated and `docs/test_run.txt` regenerated (`5d1714b`). |
| J3-4 | In the README, `npm start` came before `npm test` in the same block. | Docs / agent-friendliness | Fix | Separate blocks for tests, the server and the optional live runs (`f2e0015`). |

Tests after round 3: 75/75 passing. Live re-check after the refactor: Greenhouse (existing board → jobs, unknown slug → null), Lever (unknown slug → null), RemoteOK (100 jobs).

## Round 4 – final re-check with the unchanged course prompt

- **Date:** 2026-12-15
- **Why:** round 3 changed code, tests and READMEs, so the audit was repeated once more before publication, as the guidelines require.
- **Before this round:** commit hashes cited in this file that only existed before the history rewrite were replaced by the current commits with the same changes, and one GitHub web merge commit that still had the private email was rewritten to the noreply address.
- **Tool:** Claude Code (Anthropic). A fresh agent, scoped to this folder, received the course audit prompt **word for word, with no additions** (only the folder path was named). It was read-only: no file changes, no project code run, no commit or push.
- **Result:** no confirmed issues that block publication. I reviewed every finding:

| ID | Finding | Type | Decision | Fix |
|---|---|---|---|---|
| J4-1 | `pdfjs-dist` 6.x declares Node 22.13+, while the README and `engines` say Node 20.12+, so `npm install` on Node 20 prints an `EBADENGINE` warning. | Confirmed (inconsistency) | Fix (documented) | PDF.js only runs in the browser, so Node 20 works; the README now explains the warning (`dedaee0`). |
| J4-2 | "Remaining limitations" said 70/70 tests, elsewhere 75/75. | Confirmed (docs) | Fix | Corrected to 75/75 (`dedaee0`). The 70/70 in round 2 is the count at that time. |
| J4-3 | `--max-budget-usd` in `lib/deep-search.mjs` could be read as spending. | Possible concern | Accepted | The code removes `ANTHROPIC_API_KEY`, so runs use the subscription and nothing is billed; the flag is an extra cap. |
| J4-4 | Test fixtures and `docs/sample_jobs.json` contain trimmed real job postings. | Possible concern | Accepted | Already disclosed; public job ads, no applicant data. |
| J4-5 | `config.yml` is a personal list of target companies. | Possible concern | Accepted | Documented in the README; contains no personal data. |
| J4-6 | `npm test` uses a glob, which may fail in Windows cmd with Node 20. | Recommendation | Accepted | Tested on macOS; Windows is not a target. |
| J4-7 | The project `.gitignore` lacks `*.sqlite*` and editor folders (the root `.gitignore` covers them). | Recommendation | Accepted | The folder is only published inside this repository. |

## Remaining limitations

- **Not verified:** a clean-machine `npm install` was not verified by the audit. Tests (75/75) were run separately.
- **Fixture licensing:** the terms of the job APIs for republishing fixture text were not checked.
- **Author email:** every commit on every branch uses the GitHub noreply address (re-checked with `git log --all`). One merge commit made in the GitHub web interface after round 3 still used the private address; it was corrected on 2026-12-15 and the web interface now uses the noreply address. **Not fixable by me:** GitHub keeps read-only pull request refs for PRs #1–#7 that still point to the commits from before the history rewrite, which carry the old address. Repository owners cannot delete these refs (only GitHub Support can). **Accepted:** they expose only my email address, no secrets or credentials.
- **Finding no issues does not prove the project is safe.**
