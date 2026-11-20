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
| B2 | A `TODO-REVIEW` marker is in the Learning section. | Confirmed | **Accepted, author action** | I rewrite the section in my own words and remove the marker. |
| B3 | `docs/airline_routes_full.json` was tracked but not documented. | Confirmed (docs) | Fix | README shows how it is generated; attribution (CC BY-SA) already present (`ba3f62a`). |
| R1 | The scraper User-Agent had no contact URL (Wikimedia policy asks for one). | Recommendation | Fix | Repo URL added (`ba3f62a`). |
| R2 | Chart.js was loaded from a CDN without Subresource Integrity. | Recommendation | Fix | `integrity` + `crossorigin` added (`ba3f62a`). |
| R3 | API values were inserted with `innerHTML` in the offers table. | Possible concern (low risk: only the secret key can write) | Fix | Values are now escaped (`ba3f62a`). |
| R4 | The dashboard is fixed to MUC → GRU. | Limitation | Documented | Added to README Limitations. |
| R5 | `--db` without Supabase settings failed with a raw `KeyError`. | Confirmed (usability) | Fix | Clear error message (`ba3f62a`). |
| R6 | `open` works on macOS only; `.env.example` did not explain the variables. | Recommendation | Fix | README note; commented `.env.example` (secret vs publishable key) (`ba3f62a`). |
| R7 | `requirements.txt` has no upper version bounds. | Recommendation | Accepted | Only two stable, widely used packages. Tested with requests 2.34 / beautifulsoup4 4.15. |
| R8 | There is no LICENSE file. | Recommendation | Pending (author decision) | Repo-wide decision. |
| R9 | There were unused `.gitkeep` placeholders. | Recommendation | Fix | Removed (`ba3f62a`). |
| R10 | The origin of the dashboard demo data was undocumented. | Recommendation | Fix | README states it is a copy of a real run (`ba3f62a`). |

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
- Rewrite the Learning section in my own words and remove the `TODO-REVIEW` marker.
- Decide on a LICENSE for the repository.
- Decide whether to rewrite the commit author email to a GitHub noreply address before going public.

## Remaining limitations

- **Not verified by the audit** (read-only, as instructed):
  - the live Supabase RLS configuration (the proof doc records a rejected write with the public key)
  - the content of the local `dashboard/config.js`
  - Ignav's terms for republishing sample fares
- **Live database write during fix verification:** while verifying the R5 fix, `scrape_gru_airlines.py --db` was run once by mistake with the local credentials. It refreshed the `airline_route` rows with current Wikipedia data, which is the documented, idempotent upsert. No API quota was used and nothing was deleted.
- **Author email:** the commit author email (my personal address) is part of the Git metadata of the whole repository. Whether to rewrite it to a GitHub noreply address before publishing is a repo-wide decision I make before the repository goes public.
- **Finding no issues does not prove the project is safe.**
