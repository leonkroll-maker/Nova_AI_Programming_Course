import { DEFAULT_HEADERS } from "../lib/http.mjs";
import { htmlToText } from "../lib/html-text.mjs";

export function mapJobs(data, slug) {
  return (data.jobs || []).map((job) => ({
    id: job.jobUrl || job.id,
    title: job.title,
    company: slug,
    location: job.location || "",
    url: job.jobUrl,
    postedAt: job.publishedAt || null,
    source: "ashby",
    description: job.descriptionPlain ? htmlToText(job.descriptionPlain) : htmlToText(job.descriptionHtml),
  }));
}

// Returns null when the slug doesn't exist on this provider (used for auto-detection),
// [] on other failures or a valid-but-empty board, and Job[] on success.
export async function fetchJobs(slug) {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${slug}`;
  try {
    const res = await fetch(url, { headers: DEFAULT_HEADERS });
    if (res.status === 404) return null;
    if (!res.ok) {
      console.error(`[ashby:${slug}] HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    return mapJobs(data, slug);
  } catch (err) {
    console.error(`[ashby:${slug}] fetch failed: ${err.message}`);
    return [];
  }
}
