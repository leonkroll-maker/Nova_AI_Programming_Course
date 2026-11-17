import { DEFAULT_HEADERS } from "../lib/http.mjs";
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

// Returns null when the slug doesn't exist on this provider (used for auto-detection),
// [] on other failures or a valid-but-empty board, and Job[] on success.
export async function fetchJobs(slug) {
  const url = `https://api.lever.co/v0/postings/${slug}?mode=json`;
  try {
    const res = await fetch(url, { headers: DEFAULT_HEADERS });
    if (res.status === 404) return null;
    if (!res.ok) {
      console.error(`[lever:${slug}] HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    if (!Array.isArray(data)) {
      console.error(`[lever:${slug}] unexpected response shape`);
      return [];
    }
    return mapJobs(data, slug);
  } catch (err) {
    console.error(`[lever:${slug}] fetch failed: ${err.message}`);
    return [];
  }
}
