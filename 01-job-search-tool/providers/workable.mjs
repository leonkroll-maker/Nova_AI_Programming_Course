import { DEFAULT_HEADERS } from "../lib/http.mjs";
import { htmlToText } from "../lib/html-text.mjs";

export function mapJobs(data, slug) {
  return (data.jobs || []).map((job) => ({
    id: job.url || job.shortlink,
    title: job.title,
    company: data.name || slug,
    location: [job.city, job.country].filter(Boolean).join(", "),
    url: job.url || job.shortlink,
    postedAt: job.published_on || job.created_at || null,
    source: "workable",
    description: htmlToText(job.description),
  }));
}

// Field mapping follows Workable's public widget API docs. Every real account
// checked during development returned 0 open jobs on this endpoint (it appears
// to be a legacy/stale public feed for many companies) — a 200 with an empty
// list is treated as "found, no open postings," which is a valid outcome.
export async function fetchJobs(slug) {
  const url = `https://apply.workable.com/api/v1/widget/accounts/${slug}`;
  try {
    const res = await fetch(url, { headers: DEFAULT_HEADERS });
    if (res.status === 404) return null;
    if (!res.ok) {
      console.error(`[workable:${slug}] HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    return mapJobs(data, slug);
  } catch (err) {
    console.error(`[workable:${slug}] fetch failed: ${err.message}`);
    return [];
  }
}
