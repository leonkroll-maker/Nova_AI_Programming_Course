import { DEFAULT_HEADERS } from "../lib/http.mjs";
import { htmlToText } from "../lib/html-text.mjs";

export function mapJobs(data) {
  return data
    .filter((job) => job.id && job.position)
    .map((job) => ({
      id: job.url || `https://remoteok.com/remote-jobs/${job.id}`,
      title: job.position,
      company: job.company || "Unknown",
      location: job.location || "Remote",
      url: job.url || `https://remoteok.com/remote-jobs/${job.id}`,
      postedAt: job.date || null,
      source: "remoteok",
      remoteType: "remote",
      description: htmlToText(job.description),
    }));
}

// RemoteOK's /api endpoint is keyless and has no keyword search param — the
// caller's title_filter does the matching. It requires a real User-Agent or
// it can return an empty/blocked response. The first array element is a
// "legal" notice object, not a job, and is skipped.
export async function searchJobs() {
  try {
    const res = await fetch("https://remoteok.com/api", {
      headers: DEFAULT_HEADERS,
    });
    if (!res.ok) {
      console.error(`[remoteok] HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    return mapJobs(data);
  } catch (err) {
    console.error(`[remoteok] fetch failed: ${err.message}`);
    return [];
  }
}
