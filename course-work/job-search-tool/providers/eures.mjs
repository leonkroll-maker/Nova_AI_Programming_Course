// EURES is the EU's official job portal — keyless, public search API backing
// eures.europa.eu itself (undocumented officially, but stable and verified
// against the live endpoint). Job detail pages live at
// europa.eu/eures/portal/jv-se/jv-details/{id}.
import { DEFAULT_HEADERS } from "../lib/http.mjs";

const RESULTS_PER_PAGE = 50;
const MAX_PAGES = 5;

export async function searchJobs({ keywords, country } = {}) {
  const jobs = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const body = {
      resultsPerPage: RESULTS_PER_PAGE,
      page,
      sortSearch: "MOST_RECENT",
      keywords: keywords ? [{ keyword: keywords, specificSearchCode: "EVERYWHERE" }] : [],
      publicationPeriod: null,
      occupationUris: [],
      skillUris: [],
      requiredExperienceCodes: [],
      positionScheduleCodes: [],
      sectorCodes: [],
      educationAndQualificationLevelCodes: [],
      positionOfferingCodes: [],
      locationCodes: country ? [country.toUpperCase()] : [],
      euresFlagCodes: [],
      otherBenefitsCodes: [],
      requiredLanguages: [],
      minNumberPost: null,
      sessionId: "nova-job-search-tool",
      requestLanguage: "en",
    };

    try {
      const res = await fetch("https://europa.eu/eures/api/jv-searchengine/public/jv-search/search", {
        method: "POST",
        headers: { ...DEFAULT_HEADERS, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        console.error(`[eures] HTTP ${res.status} on page ${page}`);
        break;
      }
      const data = await res.json();
      const batch = data.jvs || [];
      if (batch.length === 0) break;
      for (const job of batch) {
        const countries = Object.keys(job.locationMap || {});
        const url = `https://europa.eu/eures/portal/jv-se/jv-details/${job.id}?lang=en`;
        jobs.push({
          id: url,
          title: job.title,
          company: job.employer?.name || "Unknown",
          location: countries.join(", "),
          url,
          postedAt: job.creationDate ? new Date(job.creationDate).toISOString() : null,
          source: "eures",
        });
      }
      if (batch.length < RESULTS_PER_PAGE) break;
    } catch (err) {
      console.error(`[eures] fetch failed on page ${page}: ${err.message}`);
      break;
    }
  }
  return jobs;
}
