import { db } from "./db.mjs";
import { rowToJob } from "./job-mapper.mjs";

export const USER_STATUSES = ["new", "interesting", "discarded"];

const LIST_FOR_USER = db.prepare(`
  SELECT j.*, s.status AS user_status
  FROM jobs j
  LEFT JOIN user_job_status s ON s.job_id = j.id AND s.user_id = ?
`);
const GET_FOR_USER = db.prepare(`
  SELECT j.*, s.status AS user_status
  FROM jobs j
  LEFT JOIN user_job_status s ON s.job_id = j.id AND s.user_id = ?
  WHERE j.id = ?
`);
const JOB_EXISTS = db.prepare(`SELECT 1 FROM jobs WHERE id = ?`);
const COUNT_JOBS = db.prepare(`SELECT COUNT(*) AS n FROM jobs`);
const INSERT_JOB = db.prepare(`
  INSERT INTO jobs (id, title, company, location, url, posted_at, status, first_seen_at,
                    source, remote_type, salary_min, salary_max, salary_currency, salary_raw,
                    employment_type, description)
  VALUES (@id, @title, @company, @location, @url, @postedAt, 'new', @firstSeenAt,
          @source, @remoteType, @salaryMin, @salaryMax, @salaryCurrency, @salaryRaw,
          @employmentType, @description)
`);
// Jobs we already know are never re-inserted (so first_seen_at is stable), but a
// description that a later fetch provides is filled in or refreshed.
const UPDATE_DESCRIPTION = db.prepare(`UPDATE jobs SET description = ? WHERE id = ?`);
const UPSERT_STATUS = db.prepare(`
  INSERT INTO user_job_status (user_id, job_id, status, updated_at) VALUES (?, ?, ?, ?)
  ON CONFLICT(user_id, job_id) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at
`);
const DELETE_STATUS = db.prepare(`DELETE FROM user_job_status WHERE user_id = ? AND job_id = ?`);

const mergeAll = db.transaction((jobs) => {
  let newCount = 0;
  const now = new Date().toISOString();
  for (const job of jobs) {
    if (!job || !job.id || !job.title || !job.url) continue; // malformed provider rows
    if (JOB_EXISTS.get(job.id)) {
      if (job.description) UPDATE_DESCRIPTION.run(job.description, job.id);
      continue;
    }
    INSERT_JOB.run({
      id: job.id,
      title: job.title,
      company: job.company || "Unknown",
      location: job.location ?? "",
      url: job.url,
      postedAt: job.postedAt ?? null,
      firstSeenAt: job.firstSeenAt ?? now,
      source: job.source ?? null,
      remoteType: job.remoteType ?? null,
      salaryMin: job.salaryMin ?? null,
      salaryMax: job.salaryMax ?? null,
      salaryCurrency: job.salaryCurrency ?? null,
      salaryRaw: job.salaryRaw ?? null,
      employmentType: job.employmentType ?? null,
      description: job.description || null,
    });
    newCount++;
  }
  return newCount;
});

// Inserts jobs that are not in the database yet and refreshes descriptions of
// known ones, all in one transaction. Duplicate ids inside `jobs` are handled
// naturally: the second occurrence sees the first one's row.
export function mergeJobs(jobs) {
  const newCount = mergeAll(jobs);
  return { newCount, totalCount: COUNT_JOBS.get().n };
}

export function listJobsForUser(userId) {
  return LIST_FOR_USER.all(userId).map((row) => rowToJob(row));
}

export function getJobForUser(userId, jobId) {
  return rowToJob(GET_FOR_USER.get(userId, jobId), { fullDescription: true });
}

// "new" means "no triage decision": the row is removed instead of storing it.
// Returns the updated job, or null if the job does not exist.
export function setUserJobStatus(userId, jobId, status) {
  if (!USER_STATUSES.includes(status)) throw new RangeError(`Invalid status "${status}"`);
  if (!JOB_EXISTS.get(jobId)) return null;
  if (status === "new") DELETE_STATUS.run(userId, jobId);
  else UPSERT_STATUS.run(userId, jobId, status, new Date().toISOString());
  return getJobForUser(userId, jobId);
}
