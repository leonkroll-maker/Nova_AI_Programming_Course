import { fetchBoard } from "../lib/http.mjs";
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

// Contract (null / [] / Job[]): see fetchBoard in lib/http.mjs.
export function fetchJobs(slug) {
  const url = `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`;
  return fetchBoard({ source: "greenhouse", slug, url, map: mapJobs });
}
