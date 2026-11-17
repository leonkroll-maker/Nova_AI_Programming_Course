import { test } from "node:test";
import assert from "node:assert/strict";
import { createRateLimiter, isSameOriginRequest } from "../lib/security.mjs";

test("rate limiter allows `max` hits per window, then blocks with a retry hint", () => {
  let now = 1_000;
  const limiter = createRateLimiter({ windowMs: 60_000, max: 3, now: () => now });
  assert.equal(limiter.check("ip").ok, true);
  assert.equal(limiter.check("ip").ok, true);
  assert.equal(limiter.check("ip").ok, true);
  const blocked = limiter.check("ip");
  assert.equal(blocked.ok, false);
  assert.ok(blocked.retryAfterSeconds >= 1 && blocked.retryAfterSeconds <= 60);
});

test("rate limiter tracks keys independently and resets after the window", () => {
  let now = 0;
  const limiter = createRateLimiter({ windowMs: 1_000, max: 1, now: () => now });
  assert.equal(limiter.check("a").ok, true);
  assert.equal(limiter.check("a").ok, false);
  assert.equal(limiter.check("b").ok, true);
  now = 1_001;
  assert.equal(limiter.check("a").ok, true);
});

test("rate limiter reset() clears all counters", () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 1 });
  limiter.check("a");
  assert.equal(limiter.check("a").ok, false);
  limiter.reset();
  assert.equal(limiter.check("a").ok, true);
});

const request = (method, headers = {}) => ({ method, headers: { host: "localhost:3000", ...headers } });

test("same-origin check: safe methods are always allowed", () => {
  assert.equal(isSameOriginRequest(request("GET", { origin: "http://evil.test" })), true);
});

test("same-origin check: state-changing requests need a matching Origin", () => {
  assert.equal(isSameOriginRequest(request("POST", { origin: "http://localhost:3000" })), true);
  assert.equal(isSameOriginRequest(request("POST", { origin: "http://evil.test" })), false);
  assert.equal(isSameOriginRequest(request("DELETE", { origin: "not a url" })), false);
});

test("same-origin check: falls back to Sec-Fetch-Site, allows non-browser clients", () => {
  assert.equal(isSameOriginRequest(request("PUT", { "sec-fetch-site": "cross-site" })), false);
  assert.equal(isSameOriginRequest(request("PUT", { "sec-fetch-site": "same-origin" })), true);
  assert.equal(isSameOriginRequest(request("PUT")), true); // curl / scripts: no cookie to ride on
});
