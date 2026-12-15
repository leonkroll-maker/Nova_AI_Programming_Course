import { fetchBoard } from "../lib/http.mjs";
import { htmlToText } from "../lib/html-text.mjs";

export function mapJobs(data, slug) {
  return (data.items || []).map((item) => {
    const posting = item._jobposting || {};
    const place = posting.jobLocation?.[0]?.address;
    const location = place
      ? [place.addressLocality, place.addressCountry].filter(Boolean).join(", ")
      : "";
    return {
      id: item.url,
      title: item.title,
      company: posting.hiringOrganization?.name || slug,
      location,
      url: item.url,
      postedAt: item.date_published || null,
      source: "teamtailor",
      description: htmlToText(item.content_html || item.content_text),
    };
  });
}

// Confirmed live against storytel.teamtailor.com/jobs.json (JSON Feed format).
export function fetchJobs(slug) {
  const url = `https://${slug}.teamtailor.com/jobs.json`;
  return fetchBoard({ source: "teamtailor", slug, url, map: mapJobs });
}
