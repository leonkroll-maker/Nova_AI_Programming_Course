// Maps between the snake_case `jobs` table row shape and the camelCase job
// object shape used everywhere else in the app (providers, server.mjs, public/).

// The list view only needs an excerpt (enough for relevance ranking); the full
// description is sent for saved jobs and on demand via GET /api/jobs/:id.
export const LIST_DESCRIPTION_CHARS = 1500;

export function rowToJob(row, { fullDescription = false } = {}) {
  if (!row) return null;
  const description = row.description ?? null;
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    location: row.location,
    url: row.url,
    postedAt: row.posted_at,
    // Per-user triage status; rows that were not joined with user_job_status are "new".
    status: row.user_status ?? "new",
    firstSeenAt: row.first_seen_at,
    source: row.source,
    remoteType: row.remote_type,
    salaryMin: row.salary_min,
    salaryMax: row.salary_max,
    salaryCurrency: row.salary_currency,
    salaryRaw: row.salary_raw,
    employmentType: row.employment_type,
    hasDescription: Boolean(description),
    description: fullDescription || !description ? description : description.slice(0, LIST_DESCRIPTION_CHARS),
  };
}
