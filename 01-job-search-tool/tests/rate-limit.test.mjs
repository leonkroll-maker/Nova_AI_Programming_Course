import { test, after } from "node:test";
import assert from "node:assert/strict";
import { useTempDb, Client, startServer } from "./helpers.mjs";

useTempDb();
const app = await startServer();
after(() => app.close());

test("login attempts are rate limited per IP (brute-force protection)", async () => {
  const c = new Client(app.base);
  const attempt = () => c.request("/api/auth/login", { method: "POST", body: { email: "victim@example.test", password: "guess-guess" } });

  for (let i = 0; i < 10; i++) assert.equal((await attempt()).status, 401, `attempt ${i + 1}`);
  const blocked = await attempt();
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get("retry-after")) >= 1);
  assert.match(blocked.json.error, /Too many requests/);
});

test("registration shares the same limiter and recovers after a reset", async () => {
  const c = new Client(app.base);
  assert.equal((await c.register("late@example.test")).status, 429);
  app.resetRateLimits();
  assert.equal((await c.register("late@example.test")).status, 200);
});

test("expensive search endpoints are limited per user", async () => {
  const c = new Client(app.base);
  app.resetRateLimits();
  await c.register("search@example.test");
  // An empty name fails validation (400) *after* the rate limiter ran, so this exercises the
  // limiter without calling any external API.
  for (let i = 0; i < 20; i++) assert.equal((await c.request("/api/lookup", { method: "POST", body: {} })).status, 400);
  assert.equal((await c.request("/api/lookup", { method: "POST", body: {} })).status, 429);
});

test("deep search (uses the Claude subscription) has a much stricter limit", async () => {
  const c = new Client(app.base);
  app.resetRateLimits();
  await c.register("deep@example.test");
  for (let i = 0; i < 3; i++) assert.equal((await c.request("/api/deep-search", { method: "POST", body: {} })).status, 400);
  assert.equal((await c.request("/api/deep-search", { method: "POST", body: {} })).status, 429);
});
