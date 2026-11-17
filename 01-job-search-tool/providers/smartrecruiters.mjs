import { DEFAULT_HEADERS } from "../lib/http.mjs";

// SmartRecruiters' public postings API returns HTTP 200 with totalFound: 0
// for ANY slug, even nonexistent ones — it never 404s. So totalFound === 0
// is treated the same as "not found" (null) for auto-detection purposes.
const PAGE_LIMIT = 100;
const MAX_PAGES = 5;

export async function fetchJobs(slug) {
  const jobs = [];
  let totalFound = null;

  for (let page = 0; page < MAX_PAGES; page++) {
    const url = `https://api.smartrecruiters.com/v1/companies/${slug}/postings?limit=${PAGE_LIMIT}&offset=${page * PAGE_LIMIT}`;
    try {
      const res = await fetch(url, { headers: DEFAULT_HEADERS });
      if (res.status === 404) return page === 0 ? null : jobs;
      if (!res.ok) {
        console.error(`[smartrecruiters:${slug}] HTTP ${res.status} on page ${page}`);
        return page === 0 ? [] : jobs;
      }
      const data = await res.json();
      if (totalFound === null) totalFound = data.totalFound;
      if (!data.totalFound) return null;

      const batch = data.content || [];
      if (batch.length === 0) break;
      for (const job of batch) {
        jobs.push({
          id: `https://jobs.smartrecruiters.com/${job.company?.identifier || slug}/${job.id}`,
          title: job.name,
          company: job.company?.name || slug,
          location: job.location?.fullLocation || "",
          url: `https://jobs.smartrecruiters.com/${job.company?.identifier || slug}/${job.id}`,
          postedAt: job.releasedDate || null,
          source: "smartrecruiters",
        });
      }
      if (jobs.length >= totalFound) break;
    } catch (err) {
      console.error(`[smartrecruiters:${slug}] fetch failed on page ${page}: ${err.message}`);
      return page === 0 ? [] : jobs;
    }
  }
  return jobs;
}
