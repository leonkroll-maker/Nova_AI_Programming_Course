# Course work – API Learning (interactive course)

**Status:** Done · **Stack:** static HTML/CSS/JavaScript, no dependencies · *Additional course work, not one of the three graded projects.*

![Start page](docs/screenshot-start.png)

## Purpose

A small, local, interactive course (about 30 minutes) that teaches a beginner what APIs are, how they work and what they are used for. It has 8 lessons with short quizzes, a 10-question final quiz, a key-takeaways page and a "Try it live" widget that sends real HTTP requests.

## Data collection

- **Course content** is written by hand as plain data in [`js/lessons.js`](js/lessons.js), based on the course notes in [`docs/knowledge_base.md`](docs/knowledge_base.md).
- **Live widget:** sends real requests to the free practice API [JSONPlaceholder](https://jsonplaceholder.typicode.com). It needs no key, and write requests are faked by the service. When the request fails (offline, blocked by an ad-blocker or firewall, or a 6 s timeout), the widget falls back to simulated responses and shows an "offline: simulated" badge. Live requests reveal the user's IP address and the request content to that third-party service.

## Data persistence

- **Quiz progress** is stored in the browser's `localStorage` under the key `api-course-progress-v1`, on this device only.
- No server and no database are used: the course is a single-user static page, so local storage is enough. The **Reset progress** button on the *Key takeaways* page, or clearing the site data, resets it.

## User interaction

1. Open the page.
2. Work through the lessons in the sidebar.
3. Answer the quiz after each lesson. Wrong answers are highlighted and the correct answer is explained.
4. Try requests in the live widget.
5. Finish with the final quiz and the takeaways page.

![Lesson quiz](docs/screenshot-quiz.png)

## Setup

**Requirements:** any modern browser plus Python 3 (only for the local web server). There is no build step and nothing to install.

```bash
cd course-work/api-learning
python3 -m http.server 8000      # then open http://localhost:8000
```

## Learning

- **What I learned:** I learned something about the content itself (what APIs are, how requests, status codes and authentication work) and about the technical nature of APIs. Understanding that helps me when I build things that use or provide an API.
- **Design point:** the live demo depends on an external practice API, which can be down or blocked. That is why the widget falls back to simulated responses with a visible badge.

## Limitations and assistance

**Limitations:**
- Progress is per browser.
- There are no accounts and no tracking of results.
- Content is in English only.
- There are no automated tests; the course was checked by hand.
- Simulated responses are simplified (e.g. unknown GET paths return 200 with a note instead of 404).
- `docs/knowledge_base.md` contains the course notes the lesson was based on.

**Assistance:**
- **AI:** Built with **Claude Code** (Anthropic), which was used for content drafting, code and the publication audit ([`AUDIT.md`](AUDIT.md)).
- **External:** JSONPlaceholder as a practice API. There are no libraries.

---

## Additional details

### Course outline

Give a beginner a fast, hands-on overview of APIs:

1. What is an API?
2. Speaking HTTP (URLs, methods, headers, body) with a live request
3. Status codes and errors
4. JSON
5. Designing clean REST APIs (naming, pagination, versioning, idempotency keys, OpenAPI)
6. Authentication and keeping keys safe (API keys, JWT, OAuth, `.env`, rate limits)
7. Calling APIs in practice (curl, fetch, Python, Postman/Bruno, debugging, backoff)
8. Beyond REST and APIs for AI (GraphQL, WebSockets, webhooks, gRPC, LLM APIs, tool use, MCP)

Each lesson has a short quiz, followed by a 10-question final quiz and a key-takeaways page.

### Requirements checklist

- [x] Interactive course, local, HTML/CSS/JS only: [`index.html`](index.html), [`js/app.js`](js/app.js), [`css/style.css`](css/style.css) (no dependencies, no build step)
- [x] About 20–30 minutes of content: 8 lessons of 3–4 minutes (27 min, see the `minutes` fields in [`js/lessons.js`](js/lessons.js)) plus a 3-minute final quiz
- [x] Covers what APIs are, how they work, what they are for: lessons `what-is-an-api`, `speaking-http`, `status-codes`, `json`, `rest-design`, `in-practice` in [`js/lessons.js`](js/lessons.js)
- [x] Based on the provided knowledge base ([`docs/knowledge_base.md`](docs/knowledge_base.md)), extended with API keys/secrets (`auth-and-keys`), practical tooling and APIs for AI, tool use and MCP (`beyond-rest-and-ai`)
- [x] Quizzes and progress tracking: per-lesson quizzes and `finalQuiz` in [`js/lessons.js`](js/lessons.js); progress saved in `localStorage` by [`js/app.js`](js/app.js); screenshot [`docs/screenshot-quiz.png`](docs/screenshot-quiz.png)
- [x] Live API calls with offline fallback: "Try it live" widget in [`js/app.js`](js/app.js) calls JSONPlaceholder and falls back to the simulated responses in `SIM` when the request fails
- [x] 100% English
