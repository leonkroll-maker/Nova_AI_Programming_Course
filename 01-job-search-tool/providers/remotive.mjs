import { DEFAULT_HEADERS } from "../lib/http.mjs";
import { htmlToText } from "../lib/html-text.mjs";

export function mapJobs(data) {
  return (data.jobs || []).map((job) => ({
    id: job.url,
    title: job.title,
    company: job.company_name || "Unknown",
    location: job.candidate_required_location || "Remote",
    url: job.url,
    postedAt: job.publication_date || null,
    source: "remotive",
    description: htmlToText(job.description),
  }));
}

// Remotive is a keyless remote-jobs API that supports a free-text `search` param.
export async function searchJobs({ keywords } = {}) {
  const url = new URL("https://remotive.com/api/remote-jobs");
  if (keywords) url.searchParams.set("search", keywords);

  try {
    const res = await fetch(url, { headers: DEFAULT_HEADERS });
    if (!res.ok) {
      console.error(`[remotive] HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    return mapJobs(data);
  } catch (err) {
    console.error(`[remotive] fetch failed: ${err.message}`);
    return [];
  }
}
