import { DEFAULT_HEADERS } from "../lib/http.mjs";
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
export async function fetchJobs(slug) {
  const url = `https://${slug}.teamtailor.com/jobs.json`;
  try {
    const res = await fetch(url, { headers: DEFAULT_HEADERS });
    if (res.status === 404) return null;
    if (!res.ok) {
      console.error(`[teamtailor:${slug}] HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    return mapJobs(data, slug);
  } catch (err) {
    console.error(`[teamtailor:${slug}] fetch failed: ${err.message}`);
    return [];
  }
}
