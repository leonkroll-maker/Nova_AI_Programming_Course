import { fetchBoard } from "../lib/http.mjs";
import { joinDescription } from "../lib/html-text.mjs";

// Lever splits the posting into an intro (`descriptionPlain`), titled lists
// (responsibilities / requirements, as HTML) and a closing section.
export function mapJobs(data, slug) {
  return data.map((job) => ({
    id: job.hostedUrl || job.id,
    title: job.text,
    company: slug,
    location: job.categories?.location || "",
    url: job.hostedUrl,
    postedAt: job.createdAt ? new Date(job.createdAt).toISOString() : null,
    source: "lever",
    description: joinDescription(
      job.descriptionPlain,
      ...(job.lists || []).map((list) => `${list.text || ""}\n${list.content || ""}`),
      job.additionalPlain
    ),
  }));
}

// Contract (null / [] / Job[]): see fetchBoard in lib/http.mjs.
export function fetchJobs(slug) {
  const url = `https://api.lever.co/v0/postings/${slug}?mode=json`;
  return fetchBoard({ source: "lever", slug, url, map: mapJobs, isValid: Array.isArray });
}
