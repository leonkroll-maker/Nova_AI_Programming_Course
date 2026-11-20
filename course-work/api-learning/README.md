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

<!-- TODO-REVIEW: rewrite this section in your own words before submitting -->

- **What I learned:**
  - Explaining a topic forces you to understand it: status codes, idempotency, pagination and why API keys never belong in frontend code.
  - Keeping content as data (`lessons.js`) separate from the rendering logic makes the course easy to edit.
- **Challenge:** the live demo depends on an external service, which may be down or blocked.
- **How I approached it:** the widget has a fallback with simulated responses and a visible badge, so the course still works without the live API.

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

- [x] Interactive course, local, HTML/CSS/JS only
- [x] About 20–30 minutes of content
- [x] Covers what APIs are, how they work, what they are for
- [x] 100% English
- [x] Based on the provided knowledge base, extended with API keys/secrets, practical tooling and APIs for AI (tool use, MCP)
- [x] Quizzes and progress tracking
- [x] Live API calls with offline fallback

