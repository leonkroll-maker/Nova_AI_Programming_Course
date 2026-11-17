import { db } from "./db.mjs";
import { rowToJob } from "./job-mapper.mjs";

const JOB_EXISTS = db.prepare(`SELECT 1 FROM jobs WHERE id = ?`);
const INSERT = db.prepare(
  `INSERT OR IGNORE INTO bookmarks (job_id, user_id, saved_at) VALUES (?, ?, ?)`
);
const DELETE = db.prepare(`DELETE FROM bookmarks WHERE job_id = ? AND user_id = ?`);
const IS_SAVED = db.prepare(`SELECT 1 FROM bookmarks WHERE job_id = ? AND user_id = ?`);
const LIST = db.prepare(`
  SELECT j.*, s.status AS user_status, b.saved_at AS bookmark_saved_at
  FROM bookmarks b
  JOIN jobs j ON j.id = b.job_id
  LEFT JOIN user_job_status s ON s.job_id = j.id AND s.user_id = b.user_id
  WHERE b.user_id = ?
  ORDER BY b.saved_at DESC
`);

// Returns false when the job does not exist (instead of a raw FOREIGN KEY error).
export async function saveBookmark(userId, jobId) {
  if (!JOB_EXISTS.get(jobId)) return false;
  INSERT.run(jobId, userId, new Date().toISOString());
  return true;
}

export async function removeBookmark(userId, jobId) {
  DELETE.run(jobId, userId);
}

export async function isBookmarked(userId, jobId) {
  return !!IS_SAVED.get(jobId, userId);
}

// Saved jobs carry their full description so the CV matcher works without any
// copy & paste.
export async function listBookmarks(userId) {
  return LIST.all(userId).map((row) => ({
    ...rowToJob(row, { fullDescription: true }),
    savedAt: row.bookmark_saved_at,
  }));
}
