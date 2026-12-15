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
| A2 | A `TODO-REVIEW` marker is in the Learning section. | Confirmed | **Accepted, author action** | Done: the Learning section was rewritten from my own answers and the marker removed. |
| A3 | The start screenshot showed the browser profile name and toolbar. | Confirmed (personal data, low) | Fix | Cropped to the page (`8a6bf2e`). |
| A4 | Offline PUT/PATCH with invalid JSON threw an uncaught error and froze the Send button. | Confirmed (bug) | Fix | try/catch, returns 400 like POST (`8a6bf2e`). |
| A5 | The commit author email becomes public. | Possible concern | Fix | All commits were rewritten to the GitHub noreply address (see Round 3 and Remaining limitations). |
| A6 | There is no LICENSE file. | Recommendation | Fix | MIT `LICENSE` added at the repo root. |
| A7 | The rights to republish `docs/knowledge_base.md` (course notes) are unclear. | Possible concern | Accepted | The file only contains general API concepts, no secrets or personal data. It is kept. |
| A8–A11 | README wording: "always works" was overstated; fallback triggers; reset button; privacy note on the third-party API. | Recommendation | Fix | README updated (`8a6bf2e`). |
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
| R2-1 | The uncropped start screenshot (browser profile name) is still in Git history and on the remote. A3 is only fixed in the current version. | Fixed (history rewrite) | The history was rewritten before publication: every branch now contains only the cropped screenshot. See Remaining limitations for the PR refs GitHub keeps. |
| R2-3 | The tool description said "prompt unchanged", but round 2 added a re-check instruction. | Fix | Wording corrected above. |
| R2-6 | `screenshot-quiz.png` had a small, harmless XMP block. | Fix | Re-encoded without metadata. |

**Still open after round 2 (my own decisions, outside the code):**
- Rewrite the Learning section in my own words and remove the `TODO-REVIEW` marker.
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
- Course content is plain data ([`js/lessons.js`](js/lessons.js)), separate from the app logic ([`js/app.js`](js/app.js)).
- `innerHTML` is only used for the hand-written course content; all `localStorage` access is wrapped against blocked storage.
- The live widget falls back to simulated responses, so the course also works offline.

**Findings**

| ID | Finding | Category | Decision | Fix |
|---|---|---|---|---|
| A3-1 | The README checklist did not link its proof (lesson ids, minutes, files). | Docs | Fix | Every item links its file; the 27 + 3 minutes come from the lesson data (`f2e0015`). |
| A3-2 | There are no automated tests, and the code is an IIFE script rather than ES modules like the other projects. | Test coverage / consistency | Accepted | A static course page that is opened directly or served by `python3 -m http.server`; its logic is mostly rendering. Manually checked in the browser (screenshots in `docs/`). |

## Round 4 – final re-check with the unchanged course prompt

- **Date:** 2026-12-15
- **Why:** round 3 changed code, tests and READMEs, so the audit was repeated once more before publication, as the guidelines require.
- **Before this round:** commit hashes cited in this file that only existed before the history rewrite were replaced by the current commits with the same changes, and one GitHub web merge commit that still had the private email was rewritten to the noreply address.
- **Tool:** Claude Code (Anthropic). A fresh agent, scoped to this folder, received the course audit prompt **word for word, with no additions** (only the folder path was named). It was read-only: no file changes, no project code run, no commit or push.
- **Result:** no confirmed issues that block publication. I reviewed every finding:

| ID | Finding | Type | Decision | Fix |
|---|---|---|---|---|
| A4-1 | Round-1 row A5 (author email) had the fix text of row A6 (LICENSE). | Confirmed (docs) | Fix | A5 now describes the real fix (`dedaee0`). |
| A4-2 | The final quiz says "You can retake the quiz any time", but clicking "Final quiz" again did not reset it. | Confirmed (bug) | Fix | "Retake quiz" button added (`ddaf68d`). |
| A4-3 | The fetch timeout in the live demo was only cleared on success. | Recommendation | Fix | Cleared in `finally` (`ddaf68d`). |
| A4-4 | The round-3 privacy note said "demo accounts only", but this project has no accounts. | Confirmed (docs) | Fix | Wording corrected in this file. |
| A4-5 | `docs/knowledge_base.md` is course material; its source should be stated. | Possible concern | Accepted | Short notes (47 lines) that the lessons are based on; the README already labels them as course notes. |
| A4-6 | The README could mention opening `index.html` directly (`file://`). | Recommendation | Declined | Not tested; the documented `http.server` way works. |

## Remaining limitations

- **Old screenshot:** the Git history was rewritten, so no branch contains the uncropped start screenshot any more (checked on 2026-12-15). **Not fixable by me:** the read-only pull request refs GitHub keeps for PRs #6 and #7 still point to commits from before the rewrite, which contain the old screenshot (browser profile name only). **Accepted:** the screenshot shows only the browser profile name, no secrets or credentials; only GitHub Support could remove the refs.
- **Not executed by the audit:** runtime behaviour was not run by the audit. The A4 fix was checked by reading the code and with a syntax check. There are no automated tests.
- **Author email:** every commit on every branch uses the GitHub noreply address (re-checked with `git log --all`). One merge commit made in the GitHub web interface after round 3 still used the private address; it was corrected on 2026-12-15 and the web interface now uses the noreply address. **Not fixable by me:** GitHub keeps read-only pull request refs for PRs #1–#7 that still point to the commits from before the history rewrite, which carry the old address. Repository owners cannot delete these refs (only GitHub Support can). **Accepted:** they expose only my email address, no secrets or credentials.
- **Finding no issues does not prove the project is safe.**
