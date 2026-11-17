import { db } from "./db.mjs";
import { rowToJob } from "./job-mapper.mjs";

// Application tracker: one row per (user, job) with a pipeline stage and free-text notes.
export const STAGES = ["planned", "applied", "interview", "offer", "rejected"];
export const MAX_NOTES_LENGTH = 2000;

const JOB_EXISTS = db.prepare(`SELECT 1 FROM jobs WHERE id = ?`);
const GET = db.prepare(`SELECT * FROM applications WHERE user_id = ? AND job_id = ?`);
const INSERT = db.prepare(`
  INSERT INTO applications (user_id, job_id, stage, notes, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?)
`);
const UPDATE = db.prepare(`
  UPDATE applications SET stage = ?, notes = ?, updated_at = ? WHERE user_id = ? AND job_id = ?
`);
const DELETE = db.prepare(`DELETE FROM applications WHERE user_id = ? AND job_id = ?`);
const LIST = db.prepare(`
  SELECT j.*, a.stage, a.notes, a.created_at AS tracked_at, a.updated_at AS application_updated_at
  FROM applications a
  JOIN jobs j ON j.id = a.job_id
  WHERE a.user_id = ?
  ORDER BY a.updated_at DESC
`);

function toApplication(row) {
  return {
    job: rowToJob(row),
    stage: row.stage,
    notes: row.notes,
    trackedAt: row.tracked_at,
    updatedAt: row.application_updated_at,
  };
}

export function listApplications(userId) {
  return LIST.all(userId).map(toApplication);
}

// Creates the application on first use (stage defaults to "planned"); afterwards only the
// provided fields change. Returns null when the job does not exist.
// Throws RangeError for an unknown stage or over-long notes.
export function upsertApplication(userId, jobId, { stage, notes } = {}) {
  if (stage !== undefined && !STAGES.includes(stage)) {
    throw new RangeError(`stage must be one of: ${STAGES.join(", ")}`);
  }
  if (notes !== undefined && (typeof notes !== "string" || notes.length > MAX_NOTES_LENGTH)) {
    throw new RangeError(`notes must be a string of at most ${MAX_NOTES_LENGTH} characters`);
  }
  if (!JOB_EXISTS.get(jobId)) return null;

  const now = new Date().toISOString();
  const existing = GET.get(userId, jobId);
  if (existing) {
    UPDATE.run(stage ?? existing.stage, notes ?? existing.notes, now, userId, jobId);
  } else {
    INSERT.run(userId, jobId, stage ?? "planned", notes ?? "", now, now);
  }
  return listApplications(userId).find((a) => a.job.id === jobId);
}

export function removeApplication(userId, jobId) {
  return DELETE.run(userId, jobId).changes > 0;
}
