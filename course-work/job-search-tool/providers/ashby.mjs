import { fetchBoard } from "../lib/http.mjs";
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

// Contract (null / [] / Job[]): see fetchBoard in lib/http.mjs.
export function fetchJobs(slug) {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${slug}`;
  return fetchBoard({ source: "ashby", slug, url, map: mapJobs });
}
