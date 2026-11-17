import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

// JOBS_DB_PATH lets tests (and curious users) point at another file or ":memory:".
const DATA_DIR = fileURLToPath(new URL("../data", import.meta.url));
const DB_FILE = process.env.JOBS_DB_PATH || path.join(DATA_DIR, "jobs.db");
if (!process.env.JOBS_DB_PATH) mkdirSync(DATA_DIR, { recursive: true });

export const db = new Database(DB_FILE);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Base schema (version 1 shape). Later versions are applied by the migrations below,
// so a brand-new database and an upgraded old one end up with the same structure.
db.exec(`
CREATE TABLE IF NOT EXISTS schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS jobs (
  id              TEXT PRIMARY KEY,
  title           TEXT NOT NULL,
  company         TEXT NOT NULL,
  location        TEXT NOT NULL DEFAULT '',
  url             TEXT NOT NULL,
  posted_at       TEXT,
  status          TEXT NOT NULL DEFAULT 'new',
  first_seen_at   TEXT NOT NULL,
  source          TEXT,
  remote_type     TEXT,
  salary_min      REAL,
  salary_max      REAL,
  salary_currency TEXT,
  salary_raw      TEXT,
  employment_type TEXT
);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_posted_at ON jobs(posted_at);
CREATE INDEX IF NOT EXISTS idx_jobs_source ON jobs(source);

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS bookmarks (
  user_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id   TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  saved_at TEXT NOT NULL,
  PRIMARY KEY (user_id, job_id)
);
`);

db.prepare(`INSERT OR IGNORE INTO schema_meta (key, value) VALUES ('version', '1')`).run();

export const CURRENT_SCHEMA_VERSION = 3;

function getVersion() {
  return Number(db.prepare(`SELECT value FROM schema_meta WHERE key = 'version'`).get()?.value ?? 1);
}

function setVersion(version) {
  db.prepare(`UPDATE schema_meta SET value = ? WHERE key = 'version'`).run(String(version));
}

function hasColumn(table, column) {
  return db.prepare(`PRAGMA table_info(${table})`).all().some((col) => col.name === column);
}

// Each migration runs once, inside a transaction, and bumps schema_meta.version.
const MIGRATIONS = [
  {
    // v1 -> v2: bookmarks used to be keyed only by job_id (no per-user column, and a PK
    // that made a job bookmarkable by just one user at all). Rebuild it per user; the old
    // global bookmarks can't be assigned to a specific user, so they are dropped.
    version: 2,
    up() {
      if (!hasColumn("bookmarks", "user_id")) {
        db.exec(`DROP TABLE bookmarks`);
        db.exec(`
          CREATE TABLE bookmarks (
            user_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            job_id   TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
            saved_at TEXT NOT NULL,
            PRIMARY KEY (user_id, job_id)
          );
        `);
      }
    },
  },
  {
    // v2 -> v3: job descriptions, per-user triage status and the application tracker.
    // jobs.status is kept for backwards compatibility but is no longer read: the
    // job table is shared by all users, so triage state now lives in user_job_status.
    version: 3,
    up() {
      if (!hasColumn("jobs", "description")) {
        db.exec(`ALTER TABLE jobs ADD COLUMN description TEXT`);
      }
      db.exec(`
        CREATE TABLE IF NOT EXISTS user_job_status (
          user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          job_id     TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
          status     TEXT NOT NULL CHECK (status IN ('interesting', 'discarded')),
          updated_at TEXT NOT NULL,
          PRIMARY KEY (user_id, job_id)
        );

        CREATE TABLE IF NOT EXISTS applications (
          user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          job_id     TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
          stage      TEXT NOT NULL CHECK (stage IN ('planned', 'applied', 'interview', 'offer', 'rejected')),
          notes      TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          PRIMARY KEY (user_id, job_id)
        );
        CREATE INDEX IF NOT EXISTS idx_applications_user ON applications(user_id, stage);
      `);
    },
  },
];

for (const migration of MIGRATIONS) {
  if (getVersion() < migration.version) {
    db.transaction(() => {
      migration.up();
      setVersion(migration.version);
    })();
  }
}
