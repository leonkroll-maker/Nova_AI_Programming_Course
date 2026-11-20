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
| M1 | The screenshot was a full-desktop capture. It showed open browser tabs, the browser profile name, an unread-mail badge, the Dock and image metadata. | Confirmed (personal data) | **Action required** | Cropped to the page and re-encoded without metadata (`6e31e40`). |
| M2 | The README links to `AUDIT.md`, which did not exist yet. | Confirmed | **Action required** | This file. |
| M3 | A `TODO-REVIEW` marker is in the Learning section. | Confirmed | **Accepted, author action** | I rewrite the Learning section in my own words before submitting and remove the marker. |
| M4 | The file-structure list was missing `js/background-image.js`. | Confirmed (docs) | Fix | Added (`6e31e40`). |
| M5 | The persistence section did not mention the distraction notes or the cached calendar titles, and did not say there is no export. | Confirmed (docs) | Fix | README updated (`6e31e40`). |
| M6 | The GitHub token is stored unencrypted in `chrome.storage.local`. | Possible concern | Accepted, documented | This is the normal pattern for a local extension. The README now recommends a fine-grained, read-only token with an expiry date. |
| M7 | The OAuth `client_id` in `manifest.json` is a placeholder. A real one could be committed by mistake later. | Possible concern | Documented | README note added. A client ID is not a secret. |
| M8 | `.gitignore` is adequate. Packed-extension files could be added. | Recommendation | Fix | Added `*.crx`, `*.pem`, `*.zip` (`6e31e40`). |
| M9 | There is no LICENSE file. | Recommendation | Pending (author decision) | Repo-wide decision, see root README. |
| M11 | `img/.gitkeep` is unnecessary; a large background image uses storage quota. | Recommendation | Fix / documented | `.gitkeep` removed; quota note in README (`6e31e40`). |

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
| R2-2 | The uncropped screenshot is still in Git history. | Pending (author decision) | A history rewrite is needed if it must go; see Remaining limitations. |
| R2-6 | The table skipped M10 (round-1 note: "README covers all topics", no action). | Fix | Noted here. |
| R2-7 | The OAuth scope `calendar.events` includes write access. | Fix | Documented in the Data collection table. |

Tests after all fixes: 23/23 passing.

**Still open after round 2 (my own decisions, outside the code):**
- Rewrite the Learning section in my own words and remove the `TODO-REVIEW` marker.
- Decide on a LICENSE for the repository.
- Decide whether to rewrite the commit author email to a GitHub noreply address before going public.

## Remaining limitations

- **Old screenshot in history:** the old, uncropped screenshot is still in the Git history (commits before `6e31e40`), because the repository had already been pushed (privately). Removing it would require rewriting the published history. I am deciding on this before the repository goes public.
- **Not run by the audit:** the extension behaviour was not executed by the audit, as the prompt forbids it. The unit tests (23/23) were run separately, and the UI is covered by the manual test plan in the README.
- **Rights not verified:** the quote texts and the icons were not checked for rights.
- **Author email:** the commit author email (my personal address) is part of the Git metadata of the whole repository. Whether to rewrite it to a GitHub noreply address is a repo-wide decision I make before the repository goes public.
- **Finding no issues does not prove the project is safe.**
