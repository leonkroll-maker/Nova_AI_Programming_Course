# 1 – Momentum Dash replica: Focus Tab (Chrome extension)

**Status:** Done · **Stack:** Manifest V3 Chrome extension, vanilla JavaScript, no dependencies, no build step

![Focus Tab new tab page](docs/screenshots/new-tab.png)

## Purpose

My version of the [Momentum Dash](https://momentumdash.com) browser extension. Focus Tab replaces Chrome's New Tab page with a calm dashboard:

- a weekday gradient background (or your own uploaded image)
- a greeting and a 24 h clock
- a motivational quote that changes every full hour
- an If-Then daily goal
- a Pomodoro timer with session ratings and weekly charts
- optional GitHub and Google Calendar widgets

## Data collection

| Data | Source | How it is obtained |
|---|---|---|
| Quotes (50, with authors) | [`data/quotes.json`](data/quotes.json), bundled with the extension | Read locally with `fetch(chrome.runtime.getURL(...))`. No network request is made. |
| Daily goal, Pomodoro sessions, ratings, optional "What distracted you?" note | The user | Typed or clicked on the New Tab page. |
| Custom background | The user | Image upload on the Options page, resized to 1920 px in the browser. |
| GitHub top task + streak (optional) | GitHub REST and GraphQL API | `fetch` with the user's own token, cached for 10 min. No token means no request. |
| Calendar events (optional) | Google Calendar API | `chrome.identity` OAuth with the user's own Google account, cached for 5 min. The scope `calendar.events` includes write access, which only **Block 90 min** uses to create an event. |

## Data persistence

Everything is stored in **`chrome.storage.local`** in the user's own browser profile. There is no server and no database: the extension is personal, works offline, and `chrome.storage` survives browser restarts and is readable from the service worker, which `localStorage` is not. The full list of keys is in [Storage schema](#storage-schema-chromestoragelocal) below.

- **Goals** are stored per local day (`intentions.YYYY-MM-DD`), so yesterday's goal can be shown.
- **Pomodoro sessions** keep the last 500 sessions. The timer state uses absolute timestamps, so a closed tab does not lose time.
- **Calendar events** (titles and times) are cached for 5 minutes in `gcal.cache.events`.
- **The GitHub token** is stored unencrypted in the same browser profile and never leaves it except in requests to `api.github.com`. Use a fine-grained, read-only token with an expiry date.
- There is no export and no "delete all" button: the Options page can reset the background and clear the token, and uninstalling the extension deletes all of its stored data.
- A custom background is stored as a JPEG data URL (up to a few MB) inside the default `chrome.storage.local` quota.

## User interaction

1. Open a new tab: the dashboard appears.
2. Type today's goal and an If-Then plan, then tick **Done** when it is finished.
3. Press **Start** on the Pomodoro timer. The toolbar badge shows the remaining minutes. After each work session a modal asks for a rating, and **This week** shows the charts.
4. Optional: open the Options page (right-click the icon → *Options*) to:
   - upload a background image
   - paste a GitHub token
   - connect Google Calendar, then use **Block 90 min** to create a deep-work event

## Setup

**Requirements:** Google Chrome (or another Chromium browser). There are no dependencies to install.

1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select this folder (`1-momentum-dash`).
3. Open a new tab.

**Configuration (optional):**
- GitHub: paste a token on the Options page ([details](#github-setup-optional)).
- Google Calendar: replace the placeholder `YOUR_CLIENT_ID` in `manifest.json` with your own OAuth client ID ([steps](#gcal-setup)). A client ID is not a secret, but do not commit your own one back to a public repo.

Without either, those widgets stay hidden or show "Not connected".

**Tests** (pure logic, Node 18+, no install needed):

```bash
cd 1-momentum-dash
node --test test/        # 23 tests
```

## Learning

<!-- TODO-REVIEW: rewrite this section in your own words before submitting -->

- **What I learned:**
  - How a Manifest V3 extension is split into a New Tab page, an Options page and a background service worker.
  - Why `chrome.storage` is used instead of `localStorage`.
  - How to keep pure logic (Pomodoro state transitions, date keys, calendar gap search) in separate modules so it can be unit-tested with `node --test` without a browser.
- **Challenge:** the Pomodoro timer has to keep running when the New Tab page is closed. A simple `setInterval` countdown in the page would stop with the tab, and Chrome also stops idle MV3 service workers after a short time, so the background script cannot just keep counting either.
- **How I approached it:**
  - The timer now stores absolute timestamps (`phaseStartedAt`, duration) and computes the remaining time from the clock instead of counting.
  - The phase end is scheduled with `chrome.alarms` in the service worker, which wakes up even if no tab is open.
  - A finished session that happened while no tab was open shows its rating modal on the next new tab.
  - The state transitions live in `js/pomodoro-engine.js` and are covered by tests.

## Limitations and assistance

**Incomplete or limited:**
- Only one screenshot is included (cropped to the page). Further screenshots (rating modal, options page, widgets) were not captured.
- The rating modal cannot be dismissed without saving.
- Only the primary Google calendar is read.
- The GitHub streak may need a classic token with `read:user`.
- No Inter font is bundled.
- See also [Known limitations](#known-limitations-kept-as-specified).

**Assistance:**
- **AI:** Built with **Claude Code** (Anthropic), which was used to write and refactor code, write tests and docs, and run the publication audit (see [`AUDIT.md`](AUDIT.md)). I reviewed and tested the results myself (manual test plan below, plus unit tests).
- **External code:** none. There are no libraries and no CDN.
- **APIs:** GitHub REST/GraphQL, Google Calendar API.
- **Inspiration:** the look and feature set of Momentum Dash. No code or assets were copied from it.

---

## Additional details

### Requirements checklist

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

### Features

1. **Skeleton** – weekday gradient, greeting, 24h clock, hourly quote, options page, service worker.
2. **Daily goal** – one goal plus an If-Then plan per local day, "Done" checkbox, yesterday's goal shown faded.
3. **Pomodoro** – 25 min work / 5 min break, survives tab close (absolute timestamps, alarms in the service worker), toolbar badge in minutes, rating modal after each work session, weekly SVG charts.
4. **GitHub (optional)** – top assigned issue (prefers label `focus`) and contribution streak. Token-based; with no token the widget is not rendered and no request is made.
5. **Custom background** – upload an image on the Options page; it is resized and stored locally, Reset returns to the gradient.
6. **Google Calendar (optional)** – today's timeline (06:00–22:00), next event countdown, "Block 90 min" deep-work button.

### File structure

```
manifest.json
background.js          service worker: owns alarms + badge
newtab.html/.css/.js
options.html/.js
data/quotes.json        50 quotes: [{ text, author|null }]
js/storage.js          promise wrapper for chrome.storage.local
js/background-image.js custom background: resize + store (Options page)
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

### Storage schema (`chrome.storage.local`)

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

### GitHub setup (optional)

Open the extension's Options page and paste a token. A fine-grained token with read access to Issues is enough for the top task. The streak uses GraphQL `contributionsCollection`, which may need a **classic token with `read:user`**; otherwise the streak line shows a hint. Errors are cached for 10 minutes.

### Google Calendar setup (optional) <a id="gcal-setup"></a>

1. Load the extension unpacked and copy its ID from `chrome://extensions`.
2. In Google Cloud Console, enable the **Google Calendar API**.
3. Create an OAuth client ID of type **Chrome Extension** with that Item ID (configure the consent screen first if asked; Testing mode with your own account as test user is enough).
4. Put the Client ID into `manifest.json` → `oauth2.client_id`, then reload the extension.
5. Open Options and click **Connect**.

Until the placeholder is replaced, the Calendar widget shows "Not connected" and makes no Google calls. "Block 90 min" needs a free gap of the **full 90 minutes** between max(now, 09:00) and 18:00.

### Deviations from the original spec (intentional fixes)

- **Skip** ends the current phase directly via `finishPhase` instead of backdating `phaseStartedAt`.
- **Greeting** refreshes with the clock (every 30 s), so it changes at noon / 18:00.
- **Quote** rotates every full local hour (instead of daily) from a 50-quote list with authors, using the local time zone like the goal date key. The original 12 quotes keep no author because their attribution is unreliable.
- **Options page** links to the Google Cloud Console instead of a non-resolvable `README.md`.

### Known limitations (kept as specified)

- The rating modal has no dismiss; saving without a choice stores `rating: null`.
- The GitHub streak counts today, so a zero today gives a streak of 0.
- Only the primary Google calendar is read.
- No Inter font is bundled (see `fonts/README.md`).
- Quote authors were chosen from well-documented primary sources; widely shared misattributions (e.g. Churchill's "Success is not final") were left out on purpose.

### Manual test plan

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
