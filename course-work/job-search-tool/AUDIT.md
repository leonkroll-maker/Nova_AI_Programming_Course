# Publication audit – Job search tool (additional course work)

Sanitized record of the publication audit required by the submission guidelines. It contains no secret values.

## How the audit was run

- **Date:** 2026-11-20
- **Tool:** Claude Code (Anthropic). Each round ran in a fresh, read-only agent scoped to this folder, using the course audit prompt unchanged ("Audit this project for publication in a public GitHub repository …").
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
| J2 | A `TODO-REVIEW` marker is in the Learning section. | Confirmed | **Accepted, author action** | I rewrite the section in my own words and remove the marker. |
| J3 | The project `.gitignore` relied on the root one for `.env.*`, SQLite files and logs. | Confirmed | Fix | Rules added (`3041898`). |
| J4 | Deep search ran the `claude` CLI with `bypassPermissions`, and a set `ANTHROPIC_API_KEY` could switch it to paid API billing. | Possible concern | Fix | Bypass removed (only WebSearch/WebFetch allowed); `ANTHROPIC_API_KEY` stripped from the child environment (`3041898`). |
| J5 | The disabled Bundesagentur provider contains an API key. | Possible concern | Accepted, documented | It is the key the official portal publishes for public use, not a personal secret. |
| J6 | Test fixtures and sample data contain trimmed real job postings. | Possible concern | Accepted, documented | Used as test data only; source attribution noted in README. |
| J8 | The User-Agent contained a placeholder URL. | Recommendation | Fix | Repo URL (`3041898`). |
| J9 | `.env.example` said Bundesagentur works without a key. | Confirmed (docs) | Fix | Corrected (`3041898`). |
| J10 | There is no LICENSE file. | Recommendation | Pending (author decision) | Repo-wide decision. |
| J11 | Setup notes were missing: native build tools for `better-sqlite3`, postinstall asset size, OCR data dependency, `claude` CLI login. | Recommendation | Fix | README updated (`3041898`). |
| J12 | `config.yml` is a personal company list. | Recommendation | Documented | No secrets in it; noted in README. |
| – | (Found while fixing) `--env-file-if-exists` vs. `engines >=20.6`, same issue as in the TVmaze project. | Possible concern | Fix | `.env` is loaded by a preload module; `engines >=20.12` (`3041898`). |

**No secrets or personal data were found:**
- No `.env`, `data/` or database file was ever committed.
- The docs and screenshots use `demo@example.com` and a fictional CV.
- `docs/auth_proof.md` redacts the session token.

## Round 2 – re-check after fixes

*See below (added after the re-run).*

## Remaining limitations

- **Not verified:** a clean-machine `npm install` was not verified by the audit. Tests (70/70) were run separately.
- **Fixture licensing:** the terms of the job APIs for republishing fixture text were not checked.
- **Author email:** the commit author email (my personal address) is part of the Git metadata of the whole repository. Whether to rewrite it to a GitHub noreply address before publishing is a repo-wide decision I make before the repository goes public.
- **Finding no issues does not prove the project is safe.**
