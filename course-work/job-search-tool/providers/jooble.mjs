import { DEFAULT_HEADERS } from "../lib/http.mjs";
import { htmlToText } from "../lib/html-text.mjs";

// Jooble requires a free API key (jooble.org/api/about) tied to a specific
// country's Jooble domain (e.g. de.jooble.org for Germany), but the key is
// used the same way regardless: POST to jooble.org/api/{key}.
export async function searchJobs({ keywords, location } = {}) {
  const key = process.env.JOOBLE_API_KEY;
  if (!key) {
    console.error("[jooble] JOOBLE_API_KEY not set — skipping");
    return [];
  }

  try {
    const res = await fetch(`https://jooble.org/api/${key}`, {
      method: "POST",
      headers: { ...DEFAULT_HEADERS, "Content-Type": "application/json" },
      body: JSON.stringify({ keywords: keywords || "", location: location || "" }),
    });
    if (!res.ok) {
      console.error(`[jooble] HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    return (data.jobs || []).map((job) => ({
      id: job.link,
      title: job.title,
      company: job.company || "Unknown",
      location: job.location || "",
      url: job.link,
      postedAt: job.updated || null,
      source: "jooble",
      salaryRaw: job.salary || null,
      description: htmlToText(job.snippet), // Jooble only returns a short excerpt
    }));
  } catch (err) {
    console.error(`[jooble] fetch failed: ${err.message}`);
    return [];
  }
}
