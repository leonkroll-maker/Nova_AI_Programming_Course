# API Mastery: Source Knowledge Base

Source material for the course (provided notes). The course content in `js/lessons.js` is based on this file and extended with research on API keys/secrets, practical tooling (curl/fetch/Postman) and APIs for AI (tool use, MCP).

## 1. Core Concepts
- **API** = Application Programming Interface: rules and protocols that let software applications talk to each other.
- Restaurant analogy: client = customer, API = waiter, server = kitchen.
- Why APIs matter: reusability, modularity, abstraction, ecosystems (Stripe, Twilio, Google Maps).
- Request-response cycle: the client sends an HTTP request, the server returns a response.
- Statelessness: every request carries all information needed to process it.

## 2. Paradigms
| Paradigm | Data | Use case | Traits |
|---|---|---|---|
| REST | JSON/XML | Web & mobile, public APIs | Resource-oriented, stateless, cacheable |
| GraphQL | JSON | Complex frontends | Single endpoint, client picks fields |
| gRPC | Protobuf (binary) | Microservices | HTTP/2, typed, fast, streaming |
| WebSockets | JSON/text/binary | Real-time | Full-duplex persistent connection |
| Webhooks | JSON/form | Event notifications | Server pushes to your URL |
| SOAP | XML | Legacy enterprise | Strict standards, heavy |

## 3. HTTP Essentials
- Request = URL (base, path, query) + method + headers + optional body.
- Methods: GET (read, safe, idempotent), POST (create), PUT (replace, idempotent), PATCH (partial update), DELETE (remove, idempotent).
- Status codes: 2xx success (200, 201, 204), 3xx redirect (301, 304), 4xx client error (400, 401, 403, 404, 405, 409, 422, 429), 5xx server error (500, 502, 503, 504).

## 4. JSON
Types: string, number, boolean, null, object, array.

## 5. Authentication & Authorization
AuthN = who are you; AuthZ = what may you do. Methods: API keys, Basic auth (HTTPS only), Bearer/JWT, OAuth 2.0 (access + refresh tokens).

## 6. REST Design
Nouns not verbs, plural, kebab-case, max two nesting levels. Pagination: offset vs cursor. Filtering/sorting via query params. Versioning: URI path (`/v1`) or header.

## 7. Security & Reliability
HTTPS everywhere, rate limiting (`Retry-After`), CORS, input validation, caching (`Cache-Control`, `ETag`), retries with exponential backoff + jitter.

## 8. Lifecycle & Tools
API-first design, OpenAPI/Swagger, Postman/Insomnia/Bruno/curl/HTTPie, Swagger UI/Redoc, API gateways.

## 9. Quiz seeds
1. POST success creating a user -> `201 Created`.
2. 401 = not authenticated; 403 = authenticated but not allowed.
3. Partial update -> `PATCH`.
4. GraphQL solves over-fetching and under-fetching.
5. Exponential backoff on 429 -> avoid hammering an overloaded server, respect recovery windows.
