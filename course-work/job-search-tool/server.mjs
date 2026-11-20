import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { listJobsForUser, getJobForUser, setUserJobStatus, USER_STATUSES } from "./lib/store.mjs";
import { runScan } from "./lib/scan.mjs";
import { lookupCompany } from "./lib/lookup.mjs";
import { deepSearchCompany } from "./lib/deep-search.mjs";
import { runAggregateSearch } from "./lib/aggregate-search.mjs";
import { saveBookmark, removeBookmark, listBookmarks } from "./lib/bookmarks.mjs";
import { listApplications, upsertApplication, removeApplication } from "./lib/applications.mjs";
import { createUser, findUserByEmail, toPublicUser } from "./lib/users.mjs";
import {
  hashPassword,
  verifyPassword,
  createSession,
  destroySession,
  getSessionToken,
  getSessionUser,
  setSessionCookie,
  clearSessionCookie,
} from "./lib/auth.mjs";
import { createRateLimiter, isSameOriginRequest, clientKey } from "./lib/security.mjs";

const PORT = process.env.PORT || 3000;
// Bound to localhost by default: this is a personal tool, not a public service.
const HOST = process.env.HOST || "127.0.0.1";
const PUBLIC_DIR = fileURLToPath(new URL("./public", import.meta.url));
const MAX_BODY_BYTES = 1024 * 1024;
const MAX_PASSWORD_LENGTH = 200; // scrypt cost grows with input size; cap it

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".wasm": "application/wasm",
  ".gz": "application/gzip",
};

// --- Rate limits -----------------------------------------------------------------
// Login/registration are limited per IP (brute-force protection). Everything that calls
// external APIs is limited per user, and the AI deep search (which uses the user's
// Claude subscription) much more strictly.
const limiters = {
  auth: createRateLimiter({ windowMs: 60_000, max: 10 }),
  search: createRateLimiter({ windowMs: 60_000, max: 20 }),
  deepSearch: createRateLimiter({ windowMs: 60 * 60_000, max: 3 }),
};

export function resetRateLimits() {
  for (const limiter of Object.values(limiters)) limiter.reset();
}

// Equalises response time for unknown emails so login does not reveal which addresses exist.
const DUMMY_CREDENTIALS = hashPassword("not-a-real-password");

// --- Helpers ---------------------------------------------------------------------
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, "Request body too large");
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString("utf-8"));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    throw new HttpError(400, "Request body must be valid JSON");
  }
}

function requireUser(req) {
  const user = getSessionUser(req);
  if (!user) throw new HttpError(401, "Not authenticated");
  return user;
}

function enforce(limiter, key) {
  const result = limiter.check(key);
  if (!result.ok) {
    const err = new HttpError(429, `Too many requests, retry in ${result.retryAfterSeconds}s`);
    err.retryAfterSeconds = result.retryAfterSeconds;
    throw err;
  }
}

function decodeId(raw) {
  try {
    return decodeURIComponent(raw);
  } catch {
    throw new HttpError(400, "Malformed id");
  }
}

function requireText(body, field) {
  const value = typeof body[field] === "string" ? body[field].trim() : "";
  if (!value) throw new HttpError(400, `${field} is required`);
  if (value.length > 200) throw new HttpError(400, `${field} is too long`);
  return value;
}

async function serveStatic(req, res) {
  let pathname;
  try {
    pathname = new URL(req.url, "http://localhost").pathname;
    pathname = pathname === "/" ? "/index.html" : decodeURIComponent(pathname);
  } catch {
    res.writeHead(400).end("Bad request");
    return;
  }
  const filePath = path.resolve(PUBLIC_DIR, "." + pathname);
  if (pathname.includes("\0") || !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  try {
    const data = await readFile(filePath);
    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": CONTENT_TYPES[ext] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404).end("Not found");
  }
}

// --- API routes ------------------------------------------------------------------
// Public: register / login / logout / me. Everything else under /api requires a session.
async function handleAuthRoutes(req, res, url) {
  if (url.pathname === "/api/auth/register" && req.method === "POST") {
    enforce(limiters.auth, clientKey(req));
    const body = await readBody(req);
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      throw new HttpError(400, "Valid email is required");
    }
    if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters");
    if (password.length > MAX_PASSWORD_LENGTH) throw new HttpError(400, "Password is too long");
    let user;
    try {
      user = createUser(email, password);
    } catch {
      throw new HttpError(409, "Email already registered");
    }
    setSessionCookie(res, createSession(user.id));
    sendJson(res, 200, toPublicUser(user));
    return true;
  }

  if (url.pathname === "/api/auth/login" && req.method === "POST") {
    enforce(limiters.auth, clientKey(req));
    const body = await readBody(req);
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "").slice(0, MAX_PASSWORD_LENGTH);
    const user = findUserByEmail(email);
    const valid = user
      ? verifyPassword(password, user.password_hash, user.password_salt)
      : (verifyPassword(password, DUMMY_CREDENTIALS.hash, DUMMY_CREDENTIALS.salt), false);
    if (!valid) throw new HttpError(401, "Invalid email or password");
    setSessionCookie(res, createSession(user.id));
    sendJson(res, 200, toPublicUser(user));
    return true;
  }

  if (url.pathname === "/api/auth/logout" && req.method === "POST") {
    destroySession(getSessionToken(req));
    clearSessionCookie(res);
    res.writeHead(204).end();
    return true;
  }

  if (url.pathname === "/api/auth/me" && req.method === "GET") {
    sendJson(res, 200, requireUser(req));
    return true;
  }

  return false;
}

async function handleApi(req, res, url) {
  if (await handleAuthRoutes(req, res, url)) return;

  const user = requireUser(req);
  const { pathname } = url;
  const method = req.method;

  // Jobs (shared table; triage status is per user)
  if (pathname === "/api/jobs" && method === "GET") {
    const status = url.searchParams.get("status");
    if (status && !USER_STATUSES.includes(status)) throw new HttpError(400, "Unknown status");
    const jobs = listJobsForUser(user.id);
    return sendJson(res, 200, status ? jobs.filter((j) => j.status === status) : jobs);
  }

  const statusMatch = pathname.match(/^\/api\/jobs\/(.+)\/status$/);
  if (statusMatch && method === "POST") {
    const body = await readBody(req);
    if (!USER_STATUSES.includes(body.status)) {
      throw new HttpError(400, `status must be one of: ${USER_STATUSES.join(", ")}`);
    }
    const job = setUserJobStatus(user.id, decodeId(statusMatch[1]), body.status);
    if (!job) throw new HttpError(404, "Job not found");
    return sendJson(res, 200, job);
  }

  const jobMatch = pathname.match(/^\/api\/jobs\/(.+)$/);
  if (jobMatch && method === "GET") {
    const job = getJobForUser(user.id, decodeId(jobMatch[1]));
    if (!job) throw new HttpError(404, "Job not found");
    return sendJson(res, 200, job);
  }

  // Bookmarks ("saved jobs", used by the CV matcher)
  if (pathname === "/api/bookmarks" && method === "GET") {
    return sendJson(res, 200, await listBookmarks(user.id));
  }

  const bookmarkMatch = pathname.match(/^\/api\/bookmarks\/(.+)$/);
  if (bookmarkMatch && (method === "POST" || method === "DELETE")) {
    const jobId = decodeId(bookmarkMatch[1]);
    if (method === "POST") {
      if (!(await saveBookmark(user.id, jobId))) throw new HttpError(404, "Job not found");
    } else {
      await removeBookmark(user.id, jobId);
    }
    res.writeHead(204).end();
    return;
  }

  // Application tracker
  if (pathname === "/api/applications" && method === "GET") {
    return sendJson(res, 200, listApplications(user.id));
  }

  const applicationMatch = pathname.match(/^\/api\/applications\/(.+)$/);
  if (applicationMatch && method === "PUT") {
    const body = await readBody(req);
    let application;
    try {
      application = upsertApplication(user.id, decodeId(applicationMatch[1]), body);
    } catch (err) {
      if (err instanceof RangeError) throw new HttpError(400, err.message);
      throw err;
    }
    if (!application) throw new HttpError(404, "Job not found");
    return sendJson(res, 200, application);
  }
  if (applicationMatch && method === "DELETE") {
    if (!removeApplication(user.id, decodeId(applicationMatch[1]))) throw new HttpError(404, "Not tracked");
    res.writeHead(204).end();
    return;
  }

  // Job collection (calls external APIs, so rate limited per user)
  if (pathname === "/api/scan" && method === "POST") {
    enforce(limiters.search, user.id);
    return sendJson(res, 200, await runScan());
  }

  if (pathname === "/api/lookup" && method === "POST") {
    enforce(limiters.search, user.id);
    const name = requireText(await readBody(req), "name");
    return sendJson(res, 200, await lookupCompany(name));
  }

  if (pathname === "/api/search" && method === "POST") {
    enforce(limiters.search, user.id);
    const query = requireText(await readBody(req), "query");
    const [company, jobBoards] = await Promise.all([
      lookupCompany(query),
      runAggregateSearch({ keywords: [query] }),
    ]);
    return sendJson(res, 200, { query, company, jobBoards });
  }

  if (pathname === "/api/search-jobs" && method === "POST") {
    enforce(limiters.search, user.id);
    return sendJson(res, 200, await runAggregateSearch());
  }

  if (pathname === "/api/deep-search" && method === "POST") {
    enforce(limiters.deepSearch, user.id);
    const name = requireText(await readBody(req), "name");
    return sendJson(res, 200, await deepSearchCompany(name));
  }

  throw new HttpError(404, "Not found");
}

export const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");

  try {
    const url = new URL(req.url, "http://localhost");

    if (url.pathname.startsWith("/api/")) {
      if (!isSameOriginRequest(req)) throw new HttpError(403, "Cross-origin request rejected");
      await handleApi(req, res, url);
      return;
    }

    if (req.method === "GET" || req.method === "HEAD") {
      await serveStatic(req, res);
      return;
    }

    res.writeHead(404).end("Not found");
  } catch (err) {
    if (err instanceof HttpError) {
      const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
      if (err.retryAfterSeconds) headers["Retry-After"] = String(err.retryAfterSeconds);
      res.writeHead(err.status, headers).end(JSON.stringify({ error: err.message }));
      return;
    }
    console.error(err);
    sendJson(res, 500, { error: "Internal server error" });
  }
});

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  server.listen(PORT, HOST, () => {
    console.log(`Nova Job Search running at http://${HOST}:${PORT}`);
  });
}
