# 04 – API Learning

A small, local, interactive course (about 30 minutes) that teaches the essentials of APIs: what they are, how they work and what they are used for.

## Goal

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

## Run it

No build step and no dependencies. From this folder:

```bash
python3 -m http.server 8000
```

Open <http://localhost:8000>.

## Notes

- The "Try it live" widget sends real requests to the free practice API [JSONPlaceholder](https://jsonplaceholder.typicode.com). It needs no API key. Write requests (POST/PUT/PATCH/DELETE) are faked by the service and not persisted.
- If the network is unavailable, the widget falls back to simulated responses and shows an "offline: simulated" badge.
- Progress is stored in the browser's `localStorage` (this device only).
- Course content lives in [js/lessons.js](js/lessons.js) as plain data, so lessons and quiz questions are easy to edit.
- Source notes: [docs/knowledge_base.md](docs/knowledge_base.md).
- No secrets, no paid services.

## Requirements checklist

- [x] Interactive course, local, HTML/CSS/JS only
- [x] About 20–30 minutes of content
- [x] Covers what APIs are, how they work, what they are for
- [x] 100% English
- [x] Based on the provided knowledge base, extended with API keys/secrets, practical tooling and APIs for AI (tool use, MCP)
- [x] Quizzes and progress tracking
- [x] Live API calls with offline fallback

## Proof

Start page and lesson quiz (wrong answer highlighted, correct answer and explanation shown):

![Start page](docs/screenshot-start.png)

![Lesson quiz](docs/screenshot-quiz.png)
