// Small, dependency-free request protections: rate limiting and a same-origin check.

// Fixed-window in-memory rate limiter. State is per process, which is exactly what a
// single local server needs. `now` is injectable so tests do not have to sleep.
export function createRateLimiter({ windowMs, max, now = () => Date.now() }) {
  const hits = new Map(); // key -> { count, resetAt }

  function sweep(time) {
    if (hits.size < 1000) return;
    for (const [key, entry] of hits) if (entry.resetAt <= time) hits.delete(key);
  }

  return {
    // Returns { ok: true } or { ok: false, retryAfterSeconds }.
    check(key) {
      const time = now();
      sweep(time);
      let entry = hits.get(key);
      if (!entry || entry.resetAt <= time) {
        entry = { count: 0, resetAt: time + windowMs };
        hits.set(key, entry);
      }
      entry.count++;
      if (entry.count > max) {
        return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - time) / 1000)) };
      }
      return { ok: true };
    },
    reset() {
      hits.clear();
    },
  };
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// CSRF mitigation for cookie sessions, on top of SameSite=Lax: a state-changing request
// from a browser must come from our own origin. Browsers always send Origin on cross-origin
// POST/PUT/DELETE; non-browser clients (curl, tests) send neither Origin nor Sec-Fetch-Site and
// cannot ride on a victim's cookie, so they are allowed.
export function isSameOriginRequest(req) {
  if (SAFE_METHODS.has(req.method)) return true;
  const origin = req.headers.origin;
  if (origin) {
    try {
      return new URL(origin).host === req.headers.host;
    } catch {
      return false;
    }
  }
  const fetchSite = req.headers["sec-fetch-site"];
  return !fetchSite || fetchSite === "same-origin" || fetchSite === "none";
}

export function clientKey(req) {
  return req.socket?.remoteAddress || "unknown";
}
