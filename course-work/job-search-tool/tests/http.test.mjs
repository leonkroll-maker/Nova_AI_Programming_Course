import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { providerFetch, fetchBoard, DEFAULT_HEADERS } from "../lib/http.mjs";

// A local stand-in for a job board API: each path triggers one behaviour.
let server;
let base;
const silent = console.error;

before(async () => {
  server = http.createServer((req, res) => {
    if (req.url === "/headers") return res.end(JSON.stringify(req.headers));
    if (req.url === "/jobs") return res.end(JSON.stringify([{ title: "Junior Developer" }]));
    if (req.url === "/object") return res.end(JSON.stringify({ not: "an array" }));
    if (req.url === "/missing") { res.statusCode = 404; return res.end(); }
    if (req.url === "/broken") { res.statusCode = 500; return res.end(); }
    if (req.url === "/hang") return; // never answers
    res.statusCode = 400;
    res.end();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  console.error = () => {}; // fetchBoard logs expected failures
});

after(() => {
  console.error = silent;
  server.closeAllConnections();
  server.close();
});

const board = (path, extra = {}) =>
  fetchBoard({ source: "test", slug: "acme", url: base + path, map: (data) => data, ...extra });

test("providerFetch sends the default User-Agent and merges extra headers", async () => {
  const res = await providerFetch(`${base}/headers`, { headers: { "X-API-Key": "k" } });
  const headers = await res.json();
  assert.equal(headers["user-agent"], DEFAULT_HEADERS["User-Agent"]);
  assert.equal(headers["x-api-key"], "k");
});

test("fetchBoard maps a successful response", async () => {
  assert.deepEqual(await board("/jobs"), [{ title: "Junior Developer" }]);
});

test("fetchBoard returns null on 404 so auto-detection can skip the provider", async () => {
  assert.equal(await board("/missing"), null);
});

test("fetchBoard returns [] on HTTP errors and unexpected shapes", async () => {
  assert.deepEqual(await board("/broken"), []);
  assert.deepEqual(await board("/object", { isValid: Array.isArray }), []);
});

test("fetchBoard gives up on a board that never answers", async () => {
  const started = Date.now();
  assert.deepEqual(await board("/hang", { timeoutMs: 200 }), []);
  assert.ok(Date.now() - started < 2000, "returned after the timeout, not hanging");
});
