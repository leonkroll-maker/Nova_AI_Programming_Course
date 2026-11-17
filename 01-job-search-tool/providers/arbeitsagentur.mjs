import { DEFAULT_HEADERS } from "../lib/http.mjs";

// Bundesagentur für Arbeit's official "Jobsuche" API — free, no per-developer
// registration needed. The X-API-Key below is the publicly documented,
// non-secret client key used by the official jobsuche portal itself (see
// bundesAPI/jobsuche-api on GitHub for the community-maintained reference).
//
// STATUS: not working at the moment. On 2026-11-17 every request from the development
// machine (home connection) got a bare HTTP 403 with no body, both with and without the
// key below, so the API appears to block this client. The provider is therefore disabled
// in config.yml; no workaround is attempted (we do not bypass access controls). If it works
// from your network, test manually and re-enable it in config.yml:
//   curl -s "https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v4/jobs?was=Softwareentwickler&umkreis=25" -H "X-API-Key: jobboerse-jobsuche"
// If that also fails, a real key must be requested via the Bundesagentur's
// developer portal instead.
const API_KEY = "jobboerse-jobsuche";
const RESULTS_PER_PAGE = 50;
const MAX_PAGES = 5;

export async function searchJobs({ keywords, location } = {}) {
  const jobs = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const url = new URL("https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v4/jobs");
    if (keywords) url.searchParams.set("was", keywords);
    if (location) url.searchParams.set("wo", location);
    url.searchParams.set("page", String(page));
    url.searchParams.set("size", String(RESULTS_PER_PAGE));

    try {
      const res = await fetch(url, { headers: { ...DEFAULT_HEADERS, "X-API-Key": API_KEY } });
      if (!res.ok) {
        console.error(`[arbeitsagentur] HTTP ${res.status} on page ${page}`);
        break;
      }
      const data = await res.json();
      const batch = data.stellenangebote || [];
      if (batch.length === 0) break;
      for (const job of batch) {
        const detailUrl = `https://www.arbeitsagentur.de/jobsuche/jobdetail/${job.hashId}`;
        jobs.push({
          id: detailUrl,
          title: job.titel,
          company: job.arbeitgeber || "Unknown",
          location: [job.arbeitsort?.ort, job.arbeitsort?.region].filter(Boolean).join(", "),
          url: detailUrl,
          postedAt: job.aktuelleVeroeffentlichungsdatum || null,
          source: "arbeitsagentur",
        });
      }
      if (batch.length < RESULTS_PER_PAGE) break;
    } catch (err) {
      console.error(`[arbeitsagentur] fetch failed on page ${page}: ${err.message}`);
      break;
    }
  }
  return jobs;
}
