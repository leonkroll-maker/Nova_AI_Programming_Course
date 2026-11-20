# Publication audit – API learning course (additional course work)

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
| A1 | The README links to `AUDIT.md`, which did not exist yet. | Confirmed | **Action required** | This file. |
| A2 | A `TODO-REVIEW` marker is in the Learning section. | Confirmed | **Accepted, author action** | I rewrite the section in my own words and remove the marker. |
| A3 | The start screenshot showed the browser profile name and toolbar. | Confirmed (personal data, low) | Fix | Cropped to the page (`cbe2de9`). |
| A4 | Offline PUT/PATCH with invalid JSON threw an uncaught error and froze the Send button. | Confirmed (bug) | Fix | try/catch, returns 400 like POST (`cbe2de9`). |
| A5 | The commit author email becomes public. | Possible concern | Pending (author decision) | Repo-wide. |
| A6 | There is no LICENSE file. | Recommendation | Pending (author decision) | Repo-wide. |
| A7 | The rights to republish `docs/knowledge_base.md` (course notes) are unclear. | Possible concern | Pending (author check) | I confirm with the course that the notes may be published, or remove the file. |
| A8–A11 | README wording: "always works" was overstated; fallback triggers; reset button; privacy note on the third-party API. | Recommendation | Fix | README updated (`cbe2de9`). |
| A12 | Simulated responses are simplified. | Limitation | Documented | README Limitations. |

**No secrets were found.** The lesson content uses obvious placeholders only (`abc123`, `<token>`, `example.com`). The offline sample user is JSONPlaceholder's public fake data. The page loads no external scripts or fonts.

## Round 2 – re-check after fixes

All fixes marked as done were confirmed in place:
- **A1:** done.
- **A3:** the cropped screenshot is in place.
- **A4:** the try/catch returns 400.
- **A8–A12:** README updates done.

| ID | New finding | Decision | Fix |
|---|---|---|---|
| R2-1 | The uncropped start screenshot (browser profile name) is still in Git history and on the remote. A3 is only fixed in the current version. | Pending (author decision) | A history rewrite would remove it; see Remaining limitations. |
| R2-3 | The tool description said "prompt unchanged", but round 2 added a re-check instruction. | Fix | Wording corrected above. |
| R2-6 | `screenshot-quiz.png` had a small, harmless XMP block. | Fix | Re-encoded without metadata. |

**Still open after round 2 (my own decisions, outside the code):**
- Rewrite the Learning section in my own words and remove the `TODO-REVIEW` marker.
- Decide on a LICENSE for the repository.
- Decide whether to rewrite the commit author email to a GitHub noreply address before going public.
- Confirm that the course notes in `docs/knowledge_base.md` may be published (A7), or remove the file.

## Remaining limitations

- **Old screenshot in history:** the uncropped start screenshot (browser profile name only) remains in the Git history until the history is rewritten.
- **Not executed by the audit:** runtime behaviour was not run by the audit. The A4 fix was checked by reading the code and with a syntax check. There are no automated tests.
- **Author email:** the commit author email (my personal address) is part of the Git metadata of the whole repository. Whether to rewrite it to a GitHub noreply address before publishing is a repo-wide decision I make before the repository goes public.
- **Finding no issues does not prove the project is safe.**
