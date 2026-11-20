# 02 – Focus Tab (Chrome Extension)

**Status:** Implemented (unit-tested logic; UI verified manually, see Proof)

## Goal

Focus Tab is a Manifest V3 extension that replaces the New Tab page with a calm, Momentum-style dashboard: gradient background, greeting, clock, an hourly rotating motivational quote, an If-Then daily goal, a Pomodoro timer, and optional GitHub / Google Calendar widgets.

No build tool, no framework, no npm dependencies, no CDN, no remote fonts. Everything lives in `chrome.storage.local`. The only remote requests are to the optional GitHub and Google Calendar APIs.

![Focus Tab new tab page](docs/screenshots/new-tab.png)

## Setup & run

1. Open `chrome://extensions`, enable **Developer mode**.
2. Click **Load unpacked** and select this folder (`02-chrome-extension`).
3. Open a new tab.

Run the unit tests (pure logic only, Node 18+, no install needed):

```bash
cd 02-chrome-extension
node --test test/
```

## Requirements

- [x] New tab override with gradient background, greeting, 24h clock (`newtab.js`)
- [x] 50 motivational quotes with authors, changing every full hour, also in an open tab (`data/quotes.json`, `quoteIndex` in `js/dates.js`, `test/dates-quotes.test.js`)
- [x] If-Then daily goal saved per local day, Done checkbox, yesterday's goal, multi-tab sync (`js/intentions.js`)
- [x] Pomodoro 25/5 that survives tab close, service-worker alarms and badge (`js/pomodoro-engine.js`, `background.js`, `test/pomodoro-engine.test.js`)
- [x] Session rating modal and weekly SVG charts (`js/pomodoro.js`, `js/pomodoro-chart.js`)
- [x] Optional GitHub top task and streak, 10 min cache, widget absent without token (`js/github.js`, `js/github-widget.js`)
- [x] Optional Google Calendar timeline and "Block 90 min" (`js/gcal.js`, `js/gcal-widget.js`, `test/gcal-slots.test.js`)
- [x] Options page for token and OAuth connect (`options.html`, `options.js`)
- [x] Custom background image upload on the Options page, resized to 1920 px, stored locally (`js/background-image.js`, `test/background-image.test.js`)
- [x] Extension icons (`img/icon-*.png`)
- [x] Unit tests: 23 passing (`node --test test/`)

## Proof

| Screenshot | Shows | Status |
|------------|-------|--------|
| `docs/screenshots/new-tab.png` | New tab with clock, quote, goal, Pomodoro, calendar widget | ✅ captured |
| `docs/screenshots/rating-modal.png` | Rating modal after a finished work session | ☐ to capture |
| `docs/screenshots/options.png` | Options page (background upload, GitHub token, Calendar connect) | ☐ to capture |
| `docs/screenshots/custom-background.png` | New tab with an uploaded background image | ☐ to capture |
| `docs/screenshots/github-widget.png` | GitHub top task and streak (with a token) | ☐ to capture |
| `docs/screenshots/calendar-widget.png` | Calendar timeline after OAuth | ☐ to capture |

Capture the missing ones with `Cmd+Shift+4` and save them under those names; no code changes are needed.

## Features

1. **Skeleton** – weekday gradient, greeting, 24h clock, hourly quote, options page, service worker.
2. **Daily goal** – one goal plus an If-Then plan per local day, "Done" checkbox, yesterday's goal shown faded.
3. **Pomodoro** – 25 min work / 5 min break, survives tab close (absolute timestamps, alarms in the service worker), toolbar badge in minutes, rating modal after each work session, weekly SVG charts.
4. **GitHub (optional)** – top assigned issue (prefers label `focus`) and contribution streak. Token-based; with no token the widget is not rendered and no request is made.
5. **Custom background** – upload an image on the Options page; it is resized and stored locally, Reset returns to the gradient.
6. **Google Calendar (optional)** – today's timeline (06:00–22:00), next event countdown, "Block 90 min" deep-work button.

## File structure

```
manifest.json
background.js          service worker: owns alarms + badge
newtab.html/.css/.js
options.html/.js
data/quotes.json        50 quotes: [{ text, author|null }]
js/storage.js          promise wrapper for chrome.storage.local
js/dates.js            local-date helpers
js/badge.js
js/pomodoro-engine.js  pure state transitions (shared by SW + UI + tests)
js/pomodoro.js         widget + rating modal
js/pomodoro-chart.js   inline SVG charts
js/intentions.js       daily goal widget
js/github.js, github-widget.js
js/gcal.js, gcal-widget.js
test/                  node:test unit tests
```

## Storage schema (`chrome.storage.local`)

| Key | Value |
|-----|-------|
| `customBackgroundImage` | optional JPEG data-URL, set from the Options page |
| `intentions.YYYY-MM-DD` | `{ goal, ifThen:{ifPart,thenPart}, done, updatedAt }` (local date) |
| `pomodoro.state` | phase state object |
| `pomodoro.sessions` | completed work sessions, last 500 |
| `pomodoro.pendingRating` | session id awaiting a rating, or `null` |
| `github.token` | string |
| `github.cache.topTask` / `github.cache.streak` | cached API results (10 min) |
| `gcal.cache.events` | cached events (5 min) |

## GitHub setup (optional)

Open the extension's Options page and paste a token. A fine-grained token with read access to Issues is enough for the top task. The streak uses GraphQL `contributionsCollection`, which may need a **classic token with `read:user`**; otherwise the streak line shows a hint. Errors are cached for 10 minutes.

## Google Calendar setup (optional) <a id="gcal-setup"></a>

1. Load the extension unpacked and copy its ID from `chrome://extensions`.
2. In Google Cloud Console, enable the **Google Calendar API**.
3. Create an OAuth client ID of type **Chrome Extension** with that Item ID (configure the consent screen first if asked; Testing mode with your own account as test user is enough).
4. Put the Client ID into `manifest.json` → `oauth2.client_id`, then reload the extension.
5. Open Options and click **Connect**.

Until the placeholder is replaced, the Calendar widget shows "Not connected" and makes no Google calls. "Block 90 min" needs a free gap of the **full 90 minutes** between max(now, 09:00) and 18:00.

## Deviations from the original spec (intentional fixes)

- **Skip** ends the current phase directly via `finishPhase` instead of backdating `phaseStartedAt`.
- **Greeting** refreshes with the clock (every 30 s), so it changes at noon / 18:00.
- **Quote** rotates every full local hour (instead of daily) from a 50-quote list with authors, using the local time zone like the goal date key. The original 12 quotes keep no author because their attribution is unreliable.
- **Options page** links to the Google Cloud Console instead of a non-resolvable `README.md`.

## Known limitations (kept as specified)

- The rating modal has no dismiss; saving without a choice stores `rating: null`.
- The GitHub streak counts today, so a zero today gives a streak of 0.
- Only the primary Google calendar is read.
- No Inter font is bundled (see `fonts/README.md`).
- Quote authors were chosen from well-documented primary sources; widely shared misattributions (e.g. Churchill's "Success is not final") were left out on purpose.

## Manual test plan

**Skeleton**
1. Load unpacked: no errors on the extension card or in the service worker console.
2. New tab shows gradient, overlay, greeting, clock, quote.
3. Gradient differs by weekday (change system date to check).
4. Clock shows `HH:MM` and updates.
5. Quote is stable within an hour and changes at the next full hour (also in an open tab).
6. Options page opens and shows both sections.

**Daily goal**
7. Typing a goal and If-Then persists across reloads.
8. Storage key looks like `intentions.YYYY-MM-DD`.
9. Done checkbox animates the checkmark and strikes the goal through.
10. A second open tab updates when the first changes.
11. The next day starts empty and shows "Yesterday: …".

**Pomodoro**
12. Start shows badge minutes and a ticking countdown.
13. Pause and Resume keep the remaining time.
14. Reloading the extension mid-session keeps the correct remaining time.
15. Skip during work records a session and opens the rating modal, then a break starts.
16. A session finishing while the tab is closed shows the rating modal on the next new tab.
17. Saving a rating closes the modal and updates the charts.
18. "This week" shows the bar chart and rating strip.
19. Skip during break returns to Ready and clears the badge.

**GitHub**
20. With no token the widget is absent from the DOM and no request is made.
21. With a token, an issue title is shown and opens on GitHub.
22. Reload within 10 minutes makes no network request.
23. A bad token shows the error text.
24. Clear in Options removes the widget on the next load.

**Calendar**
25. With the placeholder Client ID the widget shows "Not connected" and does not crash.
26. After OAuth, the timeline shows event bars and a red now-line; "Block 90 min" creates a "Deep Work" event in the next free gap before 18:00.
27. Disconnect returns the widget to "Not connected".
