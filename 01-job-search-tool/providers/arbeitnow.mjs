import { DEFAULT_HEADERS } from "../lib/http.mjs";
import { htmlToText } from "../lib/html-text.mjs";

// Arbeitnow is a keyless European/remote job board aggregator. Its API has no
// keyword search param, so we pull a bounded number of pages and let the
// caller's title_filter do the matching (same as every other provider here).
const MAX_PAGES = 5;

const EMPLOYMENT_TYPES = {
  "full-time": "full_time",
  "full time": "full_time",
  "part-time": "part_time",
  "part time": "part_time",
  "internship": "internship",
  "contract": "contract",
};

function mapEmploymentType(jobTypes) {
  const first = (jobTypes || [])[0];
  if (!first) return null;
  return EMPLOYMENT_TYPES[first.toLowerCase()] || null;
}

export function mapJob(job) {
  return {
    id: job.url,
    title: job.title,
    company: job.company_name || "Unknown",
    location: job.location || (job.remote ? "Remote" : ""),
    url: job.url,
    postedAt: job.created_at ? new Date(job.created_at * 1000).toISOString() : null,
    source: "arbeitnow",
    remoteType: job.remote ? "remote" : "onsite",
    employmentType: mapEmploymentType(job.job_types),
    description: htmlToText(job.description),
  };
}

export async function searchJobs() {
  const jobs = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const url = `https://www.arbeitnow.com/api/job-board-api?page=${page}`;
    try {
      const res = await fetch(url, { headers: DEFAULT_HEADERS });
      if (!res.ok) {
        console.error(`[arbeitnow] HTTP ${res.status} on page ${page}`);
        break;
      }
      const data = await res.json();
      const batch = data.data || [];
      if (batch.length === 0) break;
      for (const job of batch) jobs.push(mapJob(job));
      if (!data.links?.next) break;
    } catch (err) {
      console.error(`[arbeitnow] fetch failed on page ${page}: ${err.message}`);
      break;
    }
  }
  return jobs;
}
