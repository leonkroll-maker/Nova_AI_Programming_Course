import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { useTempDb, sampleJob, Client, startServer } from "./helpers.mjs";

useTempDb();
const { mergeJobs } = await import("../lib/store.mjs");
const app = await startServer();
after(() => app.close());

const JOB_A = sampleJob(1, { description: "<p>We use Python and SQL.</p>" });
const JOB_B = sampleJob(2);
const enc = encodeURIComponent;
// Providers deliver plain text, but make sure nothing in the pipeline breaks on long text.
before(() => mergeJobs([{ ...JOB_A, description: "We use Python and SQL. ".repeat(200) }, JOB_B]));

// These tests are about behaviour, not throttling (see rate-limit.test.mjs), so every new
// client starts with fresh rate-limit counters.
const anon = () => {
  app.resetRateLimits();
  return new Client(app.base);
};

async function loggedIn(email) {
  const client = anon();
  const res = await client.register(email);
  assert.equal(res.status, 200);
  return client;
}

test("every protected API route answers 401 without a session", async () => {
  const id = enc(JOB_A.id);
  const routes = [
    ["GET", "/api/auth/me"],
    ["GET", "/api/jobs"],
    ["GET", `/api/jobs/${id}`],
    ["POST", `/api/jobs/${id}/status`],
    ["GET", "/api/bookmarks"],
    ["POST", `/api/bookmarks/${id}`],
    ["DELETE", `/api/bookmarks/${id}`],
    ["GET", "/api/applications"],
    ["PUT", `/api/applications/${id}`],
    ["DELETE", `/api/applications/${id}`],
    ["POST", "/api/scan"],
    ["POST", "/api/lookup"],
    ["POST", "/api/search"],
    ["POST", "/api/search-jobs"],
    ["POST", "/api/deep-search"],
  ];
  const client = anon();
  for (const [method, path] of routes) {
    const res = await client.request(path, { method, body: method === "GET" || method === "DELETE" ? undefined : {} });
    assert.equal(res.status, 401, `${method} ${path}`);
    assert.equal(res.json.error, "Not authenticated");
  }
});

test("the static UI is public and carries security headers", async () => {
  const res = await anon().request("/");
  assert.equal(res.status, 200);
  assert.match(res.text, /Nova/);
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.equal(res.headers.get("x-frame-options"), "DENY");
  assert.match(res.headers.get("content-type"), /text\/html/);
  const js = await anon().request("/app.js");
  assert.match(js.headers.get("content-type"), /text\/javascript/);
});

test("static file serving blocks path traversal", async () => {
  const status = await new Promise((resolve, reject) => {
    const { port } = new URL(app.base);
    const req = http.request({ host: "127.0.0.1", port, path: "/..%2f..%2fserver.mjs", method: "GET" }, (res) => {
      res.resume();
      resolve(res.statusCode);
    });
    req.on("error", reject);
    req.end();
  });
  assert.ok(status === 403 || status === 404, `got ${status}`);
});

test("registration validates input and rejects duplicates", async () => {
  const c = anon();
  assert.equal((await c.register("not-an-email")).status, 400);
  assert.equal((await c.register("short@example.test", "1234567")).status, 400);
  assert.equal((await c.register("long@example.test", "x".repeat(201))).status, 400);
  const ok = await c.register("dup@example.test");
  assert.equal(ok.status, 200);
  assert.equal(ok.json.email, "dup@example.test");
  assert.equal(ok.json.password_hash, undefined);
  assert.match(ok.setCookie[0], /HttpOnly/);
  assert.match(ok.setCookie[0], /SameSite=Lax/);
  assert.equal((await anon().register("DUP@example.test")).status, 409); // case-insensitive
});

test("login, session lookup and logout", async () => {
  await anon().register("login@example.test", "the-password-1");
  const c = anon();
  const bad = await c.request("/api/auth/login", { method: "POST", body: { email: "login@example.test", password: "wrong-password" } });
  assert.equal(bad.status, 401);
  const unknown = await c.request("/api/auth/login", { method: "POST", body: { email: "ghost@example.test", password: "wrong-password" } });
  assert.equal(unknown.status, 401);
  assert.equal(unknown.json.error, bad.json.error, "same message for unknown email and wrong password");

  const ok = await c.request("/api/auth/login", { method: "POST", body: { email: "login@example.test", password: "the-password-1" } });
  assert.equal(ok.status, 200);
  assert.equal((await c.request("/api/auth/me")).json.email, "login@example.test");

  const stale = c.cookie;
  assert.equal((await c.request("/api/auth/logout", { method: "POST" })).status, 204);
  assert.equal((await c.request("/api/auth/me")).status, 401);
  const reuse = await new Client(app.base);
  reuse.cookie = stale;
  assert.equal((await reuse.request("/api/auth/me")).status, 401, "the old session token no longer works");
});

test("job list shows excerpts, detail shows the full description", async () => {
  const c = await loggedIn("jobs@example.test");
  const list = await c.request("/api/jobs");
  assert.equal(list.status, 200);
  const a = list.json.find((j) => j.id === JOB_A.id);
  assert.equal(a.hasDescription, true);
  assert.ok(a.description.length <= 1500);
  assert.equal(a.status, "new");
  const detail = await c.request(`/api/jobs/${enc(JOB_A.id)}`);
  assert.equal(detail.status, 200);
  assert.ok(detail.json.description.length > 1500);
  assert.equal((await c.request(`/api/jobs/${enc("https://nope.test/x")}`)).status, 404);
});

test("triage status is validated and private to each user", async () => {
  const one = await loggedIn("status1@example.test");
  const two = await loggedIn("status2@example.test");
  const path = `/api/jobs/${enc(JOB_A.id)}/status`;

  assert.equal((await one.request(path, { method: "POST", body: { status: "bogus" } })).status, 400);
  assert.equal((await one.request(`/api/jobs/${enc("https://nope.test/x")}/status`, { method: "POST", body: { status: "interesting" } })).status, 404);

  const res = await one.request(path, { method: "POST", body: { status: "interesting" } });
  assert.equal(res.status, 200);
  assert.equal(res.json.status, "interesting");

  const mine = (await one.request("/api/jobs?status=interesting")).json;
  assert.deepEqual(mine.map((j) => j.id), [JOB_A.id]);
  assert.equal((await two.request("/api/jobs?status=interesting")).json.length, 0);
  assert.equal((await two.request("/api/jobs")).json.find((j) => j.id === JOB_A.id).status, "new");
  assert.equal((await one.request("/api/jobs?status=bogus")).status, 400);
});

test("bookmarks are private and include the full description for CV matching", async () => {
  const one = await loggedIn("bm1@example.test");
  const two = await loggedIn("bm2@example.test");
  assert.equal((await one.request(`/api/bookmarks/${enc("https://nope.test/x")}`, { method: "POST" })).status, 404);
  assert.equal((await one.request(`/api/bookmarks/${enc(JOB_A.id)}`, { method: "POST" })).status, 204);
  const saved = (await one.request("/api/bookmarks")).json;
  assert.equal(saved.length, 1);
  assert.ok(saved[0].description.length > 1500);
  assert.deepEqual((await two.request("/api/bookmarks")).json, []);
  assert.equal((await one.request(`/api/bookmarks/${enc(JOB_A.id)}`, { method: "DELETE" })).status, 204);
  assert.deepEqual((await one.request("/api/bookmarks")).json, []);
});

test("application tracker: create, update stage and notes, validate, delete, stay private", async () => {
  const one = await loggedIn("track1@example.test");
  const two = await loggedIn("track2@example.test");
  const path = `/api/applications/${enc(JOB_B.id)}`;

  const created = await one.request(path, { method: "PUT", body: {} });
  assert.equal(created.status, 200);
  assert.equal(created.json.stage, "planned");

  const updated = await one.request(path, { method: "PUT", body: { stage: "interview", notes: "Call on Friday" } });
  assert.equal(updated.json.stage, "interview");
  assert.equal(updated.json.notes, "Call on Friday");
  assert.equal(updated.json.job.id, JOB_B.id);

  assert.equal((await one.request(path, { method: "PUT", body: { stage: "hired" } })).status, 400);
  assert.equal((await one.request(path, { method: "PUT", body: { notes: "x".repeat(2001) } })).status, 400);
  assert.equal((await one.request(`/api/applications/${enc("https://nope.test/x")}`, { method: "PUT", body: {} })).status, 404);

  assert.equal((await one.request("/api/applications")).json.length, 1);
  assert.equal((await two.request("/api/applications")).json.length, 0);
  assert.equal((await two.request(path, { method: "DELETE" })).status, 404, "cannot delete someone else's application");

  assert.equal((await one.request(path, { method: "DELETE" })).status, 204);
  assert.equal((await one.request(path, { method: "DELETE" })).status, 404);
  assert.equal((await one.request("/api/applications")).json.length, 0);
});

test("cross-origin state-changing requests are rejected even with a valid session", async () => {
  const c = await loggedIn("csrf@example.test");
  const path = `/api/applications/${enc(JOB_B.id)}`;
  const evil = await c.request(path, { method: "PUT", body: {}, headers: { Origin: "http://evil.example" } });
  assert.equal(evil.status, 403);
  const crossSite = await c.request(path, { method: "PUT", body: {}, headers: { "Sec-Fetch-Site": "cross-site" } });
  assert.equal(crossSite.status, 403);
  const own = await c.request(path, { method: "PUT", body: {}, headers: { Origin: app.base } });
  assert.equal(own.status, 200);
  assert.equal((await c.request("/api/applications")).json.length, 1, "the rejected requests changed nothing");
});

test("malformed or oversized request bodies produce 4xx, not 500", async () => {
  const c = await loggedIn("body@example.test");
  assert.equal((await c.request("/api/lookup", { method: "POST", body: "{not json" })).status, 400);
  assert.equal((await c.request("/api/lookup", { method: "POST", body: {} })).status, 400);
  assert.equal((await c.request("/api/lookup", { method: "POST", body: { name: "x".repeat(500) } })).status, 400);
  const big = JSON.stringify({ name: "a".repeat(1024 * 1024 + 10) });
  assert.equal((await c.request("/api/lookup", { method: "POST", body: big })).status, 413);
  assert.equal((await c.request(`/api/jobs/%E0%A4%A`)).status, 400, "malformed percent-encoding");
  assert.equal((await c.request("/api/does-not-exist")).status, 404);
});
