# Publication audit – 3 TVmaze API dashboard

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
| T1 | The README links to `AUDIT.md`, which did not exist yet. | Confirmed | **Action required** | This file. |
| T2 | A `TODO-REVIEW` marker is in the Learning section. | Confirmed | **Accepted, author action** | Done: the Learning section was rewritten from my own answers and the marker removed. |
| T3 | `npm start` used `--env-file-if-exists`, which early Node 20 releases do not support, while `engines` allowed any Node ≥ 20. | Possible concern | Fix | `server.mjs` loads `.env` with `process.loadEnvFile()`; `engines` is now `>=20.12` (`bea04f4`). |
| T4 | The README said "5 min" cache for all browser calls; Wikipedia/OMDb/TMDB use 1 h. | Confirmed (docs) | Fix | README corrected (`bea04f4`). |
| T5 | The screenshot shows a show poster served by TVmaze. | Possible concern | Accepted | Normal for a non-commercial demo; TVmaze is credited. |
| T6 | There is no LICENSE file. | Recommendation | Fix | MIT `LICENSE` added at the repo root. |
| T7 | Chart.js was injected from a CDN without Subresource Integrity. | Recommendation | Fix | `integrity` + `crossOrigin` set (`bea04f4`). |
| T8 | The project `.gitignore` relied on the root one for `.env.*`/logs. | Recommendation | Fix | Rules added (`bea04f4`). |
| T9 | A malformed URL hash (e.g. `#/search/%E0`) threw outside the `try` and left a blank view. | Confirmed (bug) | Fix | Safe decoding (`bea04f4`). |

**No secrets were found.** The local `.env` is git-ignored and was never committed. `.env.example` contains empty placeholders. Keys stay on the local server, which only logs whether a key is set.

## Round 2 – re-check after fixes

All fixes marked as done were confirmed in place: T1, T3, T4, T7, T8 and T9. `process.loadEnvFile()` does not override variables that are already set. The `.env` is ignored and absent from all history.

| ID | New finding | Decision | Fix |
|---|---|---|---|
| R2-5 | Google Fonts sends the visitor's IP address to Google. | Documented | Added to Limitations (local-only app). |
| R2-6 | A code comment referred to a folder outside the project. | Fix | Comment reworded (`public/js/store.js`). |
| R2-7 | `tvmaze_design_system.md` is referenced but not included. | Accepted | The README says so explicitly. |

Checked separately (the auditor cannot run code):
- The Stats view loads Chart.js with the SRI hash (headless Chrome).
- The server reports keys from `.env` as set.
- Tests: 8/8 passing.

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
- No framework and no npm dependencies; the code is small, focused ES modules (`api`, `store`, `mappers`, one file per view).
- OMDb/TMDB keys never reach the browser: [`server.mjs`](server.mjs) proxies them, validates the IMDb id, caches responses and strips keys from error messages.
- The static file server blocks path traversal (checked on a fresh clone: `/../server.mjs` → 404). The API client has a timeout, a cache and a 429 back-off ([`public/js/api.js`](public/js/api.js)).

**Findings**

| ID | Finding | Category | Decision | Fix |
|---|---|---|---|---|
| T3-1 | In the README, `npm start` (runs until Ctrl+C) came before `npm test` in the same block, so running the block from top to bottom would hang. | Docs / agent-friendliness | Fix | `npm start` moved to its own block (`f2e0015`). |
| T3-2 | The README checklist did not link its proof. | Docs | Fix | Every item links the implementing file or screenshot (`f2e0015`). |
| T3-3 | Only the data mappers are unit-tested; `server.mjs` has no automated tests, because the server starts when the module is imported. | Test coverage | Accepted | Small, manually verified surface (static files, two proxy routes, id validation). Testing it would need a refactor that is not worth it for this size. |
| T3-4 | The browser-side cache in `api.js` has no size limit. | Robustness | Accepted | It only lives as long as the tab, holds one entry per viewed URL, and entries expire after 5 minutes. |
| T3-5 | Screenshots show a TV poster and a Wikipedia summary. | Third-party content | Accepted | Shown as API output for documentation, with credits to TVmaze and Wikipedia (CC BY-SA) in the README. |

Tests after round 3: 8/8 passing (fresh clone).

## Round 4 – final re-check with the unchanged course prompt

- **Date:** 2026-12-15
- **Why:** round 3 changed code, tests and READMEs, so the audit was repeated once more before publication, as the guidelines require.
- **Before this round:** commit hashes cited in this file that only existed before the history rewrite were replaced by the current commits with the same changes, and one GitHub web merge commit that still had the private email was rewritten to the noreply address.
- **Tool:** Claude Code (Anthropic). A fresh agent, scoped to this folder, received the course audit prompt **word for word, with no additions** (only the folder path was named). It was read-only: no file changes, no project code run, no commit or push.
- **Result:** no confirmed issues that block publication. I reviewed every finding:

| ID | Finding | Type | Decision | Fix |
|---|---|---|---|---|
| T4-1 | The round-3 privacy note said "demo accounts only", but this app has no accounts. | Confirmed (docs) | Fix | Wording corrected in this file. |
| T4-2 | Screenshots show a TVmaze poster and Wikipedia text. | Possible concern | Accepted | Same as T5/T3-5, credited in the README. |
| T4-3 | Google Fonts and the Chart.js CDN make external requests. | Possible concern | Accepted | Documented in Limitations; Chart.js uses SRI. |
| T4-4 | The project `.gitignore` has no editor folders (the root `.gitignore` covers them). | Recommendation | Accepted | The folder is only published inside this repository. |

## Remaining limitations

- **Not executed by the audit:** the app was not run by the audit, as the prompt forbids it. Tests (8/8) and a local smoke test were run separately.
- **Third-party rights:** licence terms of third-party images in screenshots were not verified.
- **Author email:** every commit on every branch uses the GitHub noreply address (re-checked with `git log --all`). One merge commit made in the GitHub web interface after round 3 still used the private address; it was corrected on 2026-12-15 and the web interface now uses the noreply address. **Not fixable by me:** GitHub keeps read-only pull request refs for PRs #1–#7 that still point to the commits from before the history rewrite, which carry the old address. Repository owners cannot delete these refs (only GitHub Support can). **Accepted:** they expose only my email address, no secrets or credentials.
- **Finding no issues does not prove the project is safe.**
