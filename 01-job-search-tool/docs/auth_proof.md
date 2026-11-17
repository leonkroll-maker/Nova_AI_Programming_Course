# Proof: API protection (real run, 2026-11-17)

Server started with `PORT=3113 npm start` against a fresh database. Output below is the unedited
status line, the relevant headers and the body of each response. Quotes around curl arguments were dropped when printing. The session token was redacted.

## 1. Protected routes reject anonymous requests (HTTP 401)

$ curl http://127.0.0.1:3113/api/jobs
HTTP/1.1 401 Unauthorized
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
{"error":"Not authenticated"}

$ curl -X POST http://127.0.0.1:3113/api/scan
HTTP/1.1 401 Unauthorized
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
{"error":"Not authenticated"}

$ curl -X POST http://127.0.0.1:3113/api/deep-search -H Content-Type: application/json -d {"name":"Acme"}
HTTP/1.1 401 Unauthorized
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
{"error":"Not authenticated"}

$ curl http://127.0.0.1:3113/api/applications
HTTP/1.1 401 Unauthorized
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
{"error":"Not authenticated"}

## 2. Registration issues an HttpOnly, SameSite=Lax session cookie; the session unlocks the API

$ curl -c jar3 -X POST http://127.0.0.1:3113/api/auth/register -H Content-Type: application/json -d {"email":"proof@example.com","password":"proof-password-1"}
HTTP/1.1 200 OK
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Set-Cookie: sid=<redacted-session-token>; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000
{"id":"<uuid>","email":"proof@example.com"}

$ curl -b jar3 http://127.0.0.1:3113/api/jobs
HTTP/1.1 200 OK
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
[]

## 3. Cross-origin state-changing request is rejected even with a valid session (CSRF protection)

$ curl -b jar3 -X POST http://127.0.0.1:3113/api/scan -H Origin: http://evil.example
HTTP/1.1 403 Forbidden
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
{"error":"Cross-origin request rejected"}

## 4. Brute-force protection: the 11th login attempt within a minute is blocked (HTTP 429)

(10 failed logins sent first, each answered with 401)

$ curl -X POST http://127.0.0.1:3113/api/auth/login -H Content-Type: application/json -d {"email":"proof@example.com","password":"wrong-password"}
HTTP/1.1 429 Too Many Requests
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Retry-After: 60
{"error":"Too many requests, retry in 60s"}

