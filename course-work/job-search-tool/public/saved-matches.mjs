import { match } from './cv-match.mjs';
export function rankSavedJobs(cv, jobs) {
  return jobs.map(job => {
    const description = typeof job.description === 'string' ? job.description.trim() : '';
    const result = description ? match(cv, description) : null;
    return { job, result, state: !description ? 'needs-description' : result.score === null ? 'no-skills' : 'scored' };
  }).sort((a, b) => (b.result?.score ?? -1) - (a.result?.score ?? -1));
}
