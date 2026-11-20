import { test } from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { useTempDb } from "./helpers.mjs";

// Build a database exactly as the first released version (schema v1) left it,
// including old global bookmarks and an existing job, then let lib/db.mjs upgrade it.
const dbPath = useTempDb();
const legacy = new Database(dbPath);
legacy.exec(`
  CREATE TABLE schema_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  INSERT INTO schema_meta VALUES ('version', '1');
  CREATE TABLE jobs (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, company TEXT NOT NULL, location TEXT NOT NULL DEFAULT '',
    url TEXT NOT NULL, posted_at TEXT, status TEXT NOT NULL DEFAULT 'new', first_seen_at TEXT NOT NULL,
    source TEXT, remote_type TEXT, salary_min REAL, salary_max REAL, salary_currency TEXT, salary_raw TEXT,
    employment_type TEXT
  );
  CREATE TABLE bookmarks (job_id TEXT PRIMARY KEY, saved_at TEXT NOT NULL);
  INSERT INTO jobs (id, title, company, url, first_seen_at) VALUES ('legacy-1', 'Old job', 'Acme', 'https://old.test/1', '2026-01-01');
  INSERT INTO bookmarks VALUES ('legacy-1', '2026-01-02');
`);
legacy.close();

const { db, CURRENT_SCHEMA_VERSION } = await import("../lib/db.mjs");
const columns = (table) => db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);

test("upgrades a v1 database to the current schema version", () => {
  const version = db.prepare("SELECT value FROM schema_meta WHERE key = 'version'").get().value;
  assert.equal(Number(version), CURRENT_SCHEMA_VERSION);
  assert.equal(CURRENT_SCHEMA_VERSION, 3);
});

test("keeps existing jobs and adds the description column", () => {
  assert.ok(columns("jobs").includes("description"));
  const job = db.prepare("SELECT * FROM jobs WHERE id = 'legacy-1'").get();
  assert.equal(job.title, "Old job");
  assert.equal(job.description, null);
});

test("rebuilds bookmarks per user (old global bookmarks are dropped)", () => {
  assert.deepEqual(columns("bookmarks").sort(), ["job_id", "saved_at", "user_id"]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM bookmarks").get().n, 0);
});

test("creates the per-user status and application tables with constraints", () => {
  assert.ok(columns("user_job_status").includes("status"));
  assert.ok(columns("applications").includes("stage"));
  db.prepare("INSERT INTO users (id, email, password_hash, password_salt, created_at) VALUES ('u', 'u@x.test', 'h', 's', 'now')").run();
  assert.throws(
    () => db.prepare("INSERT INTO applications (user_id, job_id, stage, created_at, updated_at) VALUES ('u', 'legacy-1', 'hired', 'n', 'n')").run(),
    /CHECK constraint/
  );
});
