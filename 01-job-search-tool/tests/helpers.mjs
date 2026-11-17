import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// Every test file runs in its own process (node --test), so pointing JOBS_DB_PATH at a fresh
// temp file *before* importing any lib module gives each file an isolated database.
export function useTempDb() {
  const dir = mkdtempSync(path.join(tmpdir(), "nova-jobs-test-"));
  process.env.JOBS_DB_PATH = path.join(dir, "test.db");
  return process.env.JOBS_DB_PATH;
}

export function sampleJob(n, overrides = {}) {
  return {
    id: `https://jobs.example.test/${n}`,
    title: `Junior Engineer ${n}`,
    company: "Example Corp",
    location: "Munich",
    url: `https://jobs.example.test/${n}`,
    postedAt: "2026-11-01T10:00:00.000Z",
    source: "test",
    ...overrides,
  };
}

// Minimal HTTP client with a cookie jar, so tests can act as logged-in users.
export class Client {
  constructor(base) {
    this.base = base;
    this.cookie = "";
  }

  async request(pathname, { method = "GET", body, headers = {} } = {}) {
    const res = await fetch(this.base + pathname, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(this.cookie ? { Cookie: this.cookie } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    });
    const setCookie = res.headers.getSetCookie?.() ?? [];
    for (const line of setCookie) {
      const pair = line.split(";")[0];
      this.cookie = pair.endsWith("=") ? "" : pair;
    }
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      /* not JSON (static files) */
    }
    return { status: res.status, headers: res.headers, json, text, setCookie };
  }

  async register(email, password = "correct horse battery") {
    return this.request("/api/auth/register", { method: "POST", body: { email, password } });
  }
}

export async function startServer() {
  const { server, resetRateLimits } = await import("../server.mjs");
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    base,
    resetRateLimits,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
