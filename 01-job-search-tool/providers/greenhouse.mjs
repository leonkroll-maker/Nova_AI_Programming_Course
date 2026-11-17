import { DEFAULT_HEADERS } from "../lib/http.mjs";
import { htmlToText } from "../lib/html-text.mjs";

// Greenhouse returns `content` as entity-escaped HTML; htmlToText handles that.
export function mapJobs(data, slug) {
  return (data.jobs || []).map((job) => ({
    id: job.absolute_url,
    title: job.title,
    company: job.company_name || slug,
    location: job.location?.name || "",
    url: job.absolute_url,
    postedAt: job.first_published || null,
    source: "greenhouse",
    description: htmlToText(job.content),
  }));
}

// Returns null when the slug doesn't exist on this provider (used for auto-detection),
// [] on other failures or a valid-but-empty board, and Job[] on success.
export async function fetchJobs(slug) {
  const url = `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`;
  try {
    const res = await fetch(url, { headers: DEFAULT_HEADERS });
    if (res.status === 404) return null;
    if (!res.ok) {
      console.error(`[greenhouse:${slug}] HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    return mapJobs(data, slug);
  } catch (err) {
    console.error(`[greenhouse:${slug}] fetch failed: ${err.message}`);
    return [];
  }
}
