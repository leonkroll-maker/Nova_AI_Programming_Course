import { fetchBoard } from "../lib/http.mjs";
import { joinDescription } from "../lib/html-text.mjs";

export function mapJobs(data, slug) {
  return (data.offers || []).map((offer) => ({
    id: offer.careers_url,
    title: offer.title,
    company: offer.company_name || slug,
    location: [offer.city, offer.country].filter(Boolean).join(", "),
    url: offer.careers_url,
    postedAt: offer.published_at || offer.created_at || null,
    source: "recruitee",
    description: joinDescription(offer.description, offer.requirements),
  }));
}

// Field mapping follows Recruitee's public offers API docs. Every real
// subdomain checked during development returned 0 open offers on this
// endpoint — a 200 with an empty list is treated as "found, no open
// postings," which is a valid outcome.
export function fetchJobs(slug) {
  const url = `https://${slug}.recruitee.com/api/offers/`;
  return fetchBoard({ source: "recruitee", slug, url, map: mapJobs });
}
