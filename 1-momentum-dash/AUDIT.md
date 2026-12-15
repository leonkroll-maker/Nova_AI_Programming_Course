# Publication audit – 1 Momentum Dash replica (Focus Tab)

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
- Whether the README's claims (storage keys, numbers, test count) match the code.

## Round 1 – findings and decisions

| ID | Finding | Type | Decision | Fix |
|---|---|---|---|---|
| M1 | The screenshot was a full-desktop capture. It showed open browser tabs, the browser profile name, an unread-mail badge, the Dock and image metadata. | Confirmed (personal data) | **Action required** | Cropped to the page and re-encoded without metadata (`3f43265`). |
| M2 | The README links to `AUDIT.md`, which did not exist yet. | Confirmed | **Action required** | This file. |
| M3 | A `TODO-REVIEW` marker is in the Learning section. | Confirmed | **Accepted, author action** | Done: the Learning section was rewritten from my own answers and the marker removed. |
| M4 | The file-structure list was missing `js/background-image.js`. | Confirmed (docs) | Fix | Added (`3f43265`). |
| M5 | The persistence section did not mention the distraction notes or the cached calendar titles, and did not say there is no export. | Confirmed (docs) | Fix | README updated (`3f43265`). |
| M6 | The GitHub token is stored unencrypted in `chrome.storage.local`. | Possible concern | Accepted, documented | This is the normal pattern for a local extension. The README now recommends a fine-grained, read-only token with an expiry date. |
| M7 | The OAuth `client_id` in `manifest.json` is a placeholder. A real one could be committed by mistake later. | Possible concern | Documented | README note added. A client ID is not a secret. |
| M8 | `.gitignore` is adequate. Packed-extension files could be added. | Recommendation | Fix | Added `*.crx`, `*.pem`, `*.zip` (`3f43265`). |
| M9 | There is no LICENSE file. | Recommendation | Fix | MIT `LICENSE` added at the repo root. |
| M11 | `img/.gitkeep` is unnecessary; a large background image uses storage quota. | Recommendation | Fix / documented | `.gitkeep` removed; quota note in README (`3f43265`). |

**No secrets were found** in tracked files or in the folder's history. The OAuth client ID is a placeholder. The README claims (23 tests, 10 storage keys, cache durations, timer values) matched the code.

## Round 2 – re-check after fixes

All fixes marked as done were confirmed in place:
- The screenshot now shows only the page and has no metadata (M1).
- `AUDIT.md` exists (M2).
- The file list (M4), persistence notes (M5) and `.gitignore` (M8) are updated.
- `.gitkeep` is removed (M11).

No secrets or personal data were found in tracked files or in history.

| ID | New finding | Decision | Fix |
|---|---|---|---|
| R2-2 | The uncropped screenshot is still in Git history. | Fixed (history rewrite) | The history was rewritten before publication: every branch now contains only the cropped screenshot. See Remaining limitations for the PR refs GitHub keeps. |
| R2-6 | The table skipped M10 (round-1 note: "README covers all topics", no action). | Fix | Noted here. |
| R2-7 | The OAuth scope `calendar.events` includes write access. | Fix | Documented in the Data collection table. |

Tests after all fixes: 23/23 passing.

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
- Clear ownership: the service worker is the only place that creates alarms and sets the badge, and the UI only writes state ([`background.js`](background.js)).
- The Pomodoro timer logic is pure functions with absolute timestamps, so it is unit-tested without a browser ([`js/pomodoro-engine.js`](js/pomodoro-engine.js)).
- `innerHTML` is only used for static templates and internal chart labels; no user or API text goes through it.
- No dependencies, no build step, no remote font requests, minimal permissions (`storage`, `alarms`, `identity`).

**Findings**

| ID | Finding | Category | Decision | Fix |
|---|---|---|---|---|
| M3-1 | `.gitignore` lacked the `.env.*` / `!.env.example` rules that the other projects use (the root `.gitignore` already covered them). | Consistency | Fix | Same rules added (`f2e0015`). |
| M3-2 | The GitHub token is stored unencrypted in `chrome.storage.local`. | Security note | Accepted | Usual for extensions: the data stays in the local browser profile. The README tells the user to use a fine-grained, read-only token with an expiry date. |
| M3-3 | Setup and tests were re-run on a fresh clone. | Verification | – | Worked as documented: 23/23 tests passing. |

## Round 4 – final re-check with the unchanged course prompt

- **Date:** 2026-12-15
- **Why:** round 3 changed code, tests and READMEs, so the audit was repeated once more before publication, as the guidelines require.
- **Before this round:** commit hashes cited in this file that only existed before the history rewrite were replaced by the current commits with the same changes, and one GitHub web merge commit that still had the private email was rewritten to the noreply address.
- **Tool:** Claude Code (Anthropic). A fresh agent, scoped to this folder, received the course audit prompt **word for word, with no additions** (only the folder path was named). It was read-only: no file changes, no project code run, no commit or push.
- **Result:** no confirmed issues that block publication. I reviewed every finding:

| ID | Finding | Type | Decision | Fix |
|---|---|---|---|---|
| M4-1 | The README says "50 quotes with authors", but 12 of the 50 have no author. | Confirmed (docs) | Fix | README now says "38 of them with an author" in all three places (`dedaee0`). |
| M4-2 | `package.json` does not state the Node 18+ requirement for the tests. | Recommendation | Fix | `engines.node >=18` added (`dedaee0`). |
| M4-3 | The round-3 privacy note said "demo accounts only", but this project has no accounts. | Confirmed (docs) | Fix | Wording corrected in this file. |
| M4-4 | The OAuth `client_id` placeholder is in a tracked file, so a real ID could be committed by mistake. | Possible concern | Accepted | A client ID is not a secret, and the README already warns about committing it. |
| M4-5 | The GitHub token is stored unencrypted in `chrome.storage.local`. | Possible concern | Accepted | Same as M6/M3-2. |
| M4-6 | Old GitHub PR refs (#1–#7) still hold the pre-rewrite commits. | Possible concern | Accepted | See Remaining limitations. |

## Remaining limitations

- **Old screenshot:** the Git history was rewritten, so no branch contains the uncropped screenshot any more (checked on 2026-12-15: a single version of `docs/screenshots/new-tab.png` exists in all branches). **Not fixable by me:** the read-only pull request ref GitHub keeps for PR #3 still points to the commit from before the rewrite, which contains the old screenshot. **Accepted:** the screenshot shows browser tabs, the browser profile name and an unread-mail badge, but no secrets or credentials; only GitHub Support could remove the ref.
- **Not run by the audit:** the extension behaviour was not executed by the audit, as the prompt forbids it. The unit tests (23/23) were run separately, and the UI is covered by the manual test plan in the README.
- **Rights not verified:** the quote texts and the icons were not checked for rights.
- **Author email:** every commit on every branch uses the GitHub noreply address (re-checked with `git log --all`). One merge commit made in the GitHub web interface after round 3 still used the private address; it was corrected on 2026-12-15 and the web interface now uses the noreply address. **Not fixable by me:** GitHub keeps read-only pull request refs for PRs #1–#7 that still point to the commits from before the history rewrite, which carry the old address. Repository owners cannot delete these refs (only GitHub Support can). **Accepted:** they expose only my email address, no secrets or credentials.
- **Finding no issues does not prove the project is safe.**
