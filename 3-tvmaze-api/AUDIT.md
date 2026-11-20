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
| T2 | A `TODO-REVIEW` marker is in the Learning section. | Confirmed | **Accepted, author action** | I rewrite the section in my own words and remove the marker. |
| T3 | `npm start` used `--env-file-if-exists`, which early Node 20 releases do not support, while `engines` allowed any Node ≥ 20. | Possible concern | Fix | `server.mjs` loads `.env` with `process.loadEnvFile()`; `engines` is now `>=20.12` (`34b4f87`). |
| T4 | The README said "5 min" cache for all browser calls; Wikipedia/OMDb/TMDB use 1 h. | Confirmed (docs) | Fix | README corrected (`34b4f87`). |
| T5 | The screenshot shows a show poster served by TVmaze. | Possible concern | Accepted | Normal for a non-commercial demo; TVmaze is credited. |
| T6 | There is no LICENSE file. | Recommendation | Pending (author decision) | Repo-wide decision. |
| T7 | Chart.js was injected from a CDN without Subresource Integrity. | Recommendation | Fix | `integrity` + `crossOrigin` set (`34b4f87`). |
| T8 | The project `.gitignore` relied on the root one for `.env.*`/logs. | Recommendation | Fix | Rules added (`34b4f87`). |
| T9 | A malformed URL hash (e.g. `#/search/%E0`) threw outside the `try` and left a blank view. | Confirmed (bug) | Fix | Safe decoding (`34b4f87`). |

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
- Rewrite the Learning section in my own words and remove the `TODO-REVIEW` marker.
- Decide on a LICENSE for the repository.
- Decide whether to rewrite the commit author email to a GitHub noreply address before going public.

## Remaining limitations

- **Not executed by the audit:** the app was not run by the audit, as the prompt forbids it. Tests (8/8) and a local smoke test were run separately.
- **Third-party rights:** licence terms of third-party images in screenshots were not verified.
- **Author email:** the commit author email (my personal address) is part of the Git metadata of the whole repository. Whether to rewrite it to a GitHub noreply address before publishing is a repo-wide decision I make before the repository goes public.
- **Finding no issues does not prove the project is safe.**
